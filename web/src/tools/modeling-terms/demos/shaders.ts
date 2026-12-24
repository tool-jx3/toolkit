/** 示範：著色器 */
import {
  BackSide,
  Color,
  DoubleSide,
  type IUniform,
  MeshPhysicalMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusKnotGeometry,
  Vector3,
} from 'three';
import { brick, checker, INK, type Kit, WHITE } from '../kit';
import {
  box,
  cylinder,
  join,
  lathe,
  lerp,
  map,
  move,
  quadSphere,
  rnd,
  smooth,
  TAU,
  type V3,
} from '../poly';
import { BOTTLE, pawn } from './basics';
import { list } from './generating';
import { CORNER, card } from './surface';
import type { Demos } from './types';

const u = <T>(value: T): IUniform<T> => ({ value });
const rgb = (c: string) => u(new Color(c));
const VERT = `varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vL; varying vec2 vU;
void main(){ vU = uv; vO = position; vL = normal; vec4 w = modelMatrix * vec4(position,1.); vP = w.xyz;
 vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const VARY =
  'varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vL; varying vec2 vU;\n';
const NOISE = `
float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.5+noise(p*2.03)*.25+noise(p*4.1)*.125+noise(p*8.2)*.0625+.03; }
`;
const LIT =
  'float lit(vec3 n){ return .28 + .72*max(0., dot(normalize(n), normalize(vec3(-.5,.75,.6)))); }\n';
const OUT = '\n#include <colorspace_fragment>\n';
const frag = (head: string, body: string) => `${VARY}${head}\nvoid main(){ ${body} ${OUT} }`;
const knot = () => new TorusKnotGeometry(0.62, 0.23, 160, 24);

/** 站在台座上的主角：平滑的兵 */
function hero(k: Kit, mat: Parameters<Kit['mesh']>[1], n = 48) {
  const p = k.poly({ smooth: 45, bare: true });
  p.set(pawn(n));
  const m = k.mesh(p.obj.geometry.clone(), mat);
  p.visible = false;
  return m;
}

export const SHADERS: Demos = {
  'vertex-shader': {
    steps: ['一塊平的布', '每個頂點各自移動', '變成飄動的旗子'],
    secs: [1.4, 2.6, 3],
    look: [18, 14, 6.4],
    aim: [0.2, 1.2, 0],
    wire: true,
    build(k) {
      k.floor();
      k.still(move(cylinder(0.05, 2.5, 12), [-1.35, 0, 0]), {
        colors: { 0: '#a9794b' },
        bare: true,
      });
      const uni = { t: u(0), amp: u(0), c: rgb('#d5564b'), d: rgb('#f3e3c0'), solid: u(0) };
      const src = `uniform float t; uniform float amp; varying float h; varying vec2 vU;
        void main(){ vU = uv; vec3 p = position; float w = uv.x; h = sin(p.x*3.4 - t*4.) * w;
        p.z += h * amp; p.y += cos(p.x*2.6 - t*3.) * w * amp * .3; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }`;
      const mat = k.shader(
        uni,
        src,
        `uniform vec3 c; uniform vec3 d; varying float h; varying vec2 vU;
         void main(){ float s = step(abs(length((vU-.5)*vec2(1.6,1.))-.24),.05); vec3 k = mix(c,d,s); gl_FragColor = vec4(k*(.72+.34*h),1.); ${OUT} }`,
        { side: DoubleSide },
      );
      const line = k.shader(
        uni,
        src,
        `void main(){ gl_FragColor = vec4(.09,.11,.15,1.); ${OUT} }`,
        { side: DoubleSide },
      );
      line.wireframe = true;
      const g = new PlaneGeometry(2.4, 1.5, 24, 12);
      const flag = k.mesh(g, mat);
      flag.position.set(-0.1, 1.65, 0);
      const net = k.mesh(g, line);
      net.position.set(-0.1, 1.65, 0.004);
      return (s) => {
        uni.t.value = s.t;
        uni.amp.value = (k.v.amp / 100) * s(1) * 1.2;
        net.visible = s.at < 2;
      };
    },
  },
  'fragment-shader': {
    steps: ['放大來看：畫面是一格一格的', '每一格各自算一次顏色', '格子變細，就是平順的漸層'],
    look: [0, 0, 5.4],
    aim: [0, 1, 0],
    wire: false,
    build(k) {
      const uni = { n: u(12), go: u(0) };
      const m = k.mesh(
        new PlaneGeometry(2.6, 2),
        k.shader(
          uni,
          VERT,
          frag(
            'uniform float n; uniform float go;',
            `vec2 g = vec2(n*1.3,n); vec2 id = floor(vU*g); vec2 c = (id+.5)/g; vec2 f = fract(vU*g);
             vec2 p = (c-.5)*vec2(1.3,1.); float d = length(p);
             vec3 col = mix(vec3(.97,.75,.28), vec3(.78,.22,.36), smoothstep(.05,.42,d)); col = mix(col, vec3(.1,.13,.3), smoothstep(.36,.66,d));
             float k = id.x + (g.y-1.-id.y)*floor(g.x); float on = step(k, go*g.x*g.y);
             col = mix(vec3(.13,.16,.22), col, on);
             float e = n < 60. ? step(.05,f.x)*step(.05,f.y) : 1.; gl_FragColor = vec4(mix(vec3(.06,.08,.11),col,e),1.);`,
          ),
        ),
      );
      m.position.y = 1;
      const say = k.label('', [0, 2.3, 0]);
      return (s) => {
        uni.go.value = s.at === 0 ? 0 : s.lin(1);
        uni.n.value = s.at < 2 ? 12 : Math.round(lerp(12, 200, s(2) ** 3));
        say.text(
          s.at === 0
            ? '每一格都還沒有顏色'
            : s.at === 1
              ? '輸入這一格的位置，輸出顏色'
              : `${Math.round(uni.n.value * 1.3)} × ${uni.n.value} 格`,
        );
      };
    },
  },
  'procedural-noise': {
    steps: ['一層：大塊的明暗', '疊上越來越細的層', '換上顏色，就是大理石'],
    secs: [2, 3, 2.4],
    look: [20, 12, 5],
    aim: [0, 1, 0],
    wire: false,
    build(k) {
      k.floor();
      const uni = { z: u(k.v.size), o: u(0), c: u(0) };
      const m = k.mesh(
        new SphereGeometry(1, 64, 44),
        k.shader(
          uni,
          VERT,
          frag(
            `uniform float z; uniform float o; uniform float c;${NOISE}${LIT}`,
            `vec3 p = vO*z + 3.; float n = noise(p); float s = 1.;
             n += (noise(p*2.03)-.5)*clamp(o*3.,0.,1.)*.5; n += (noise(p*4.1)-.5)*clamp(o*3.-1.,0.,1.)*.28; n += (noise(p*8.2)-.5)*clamp(o*3.-2.,0.,1.)*.16;
             float v = 1.-abs(sin((vO.y*1.4+vO.x*.8+n*2.6)*3.)); vec3 a = vec3(n);
             vec3 b = mix(vec3(.93,.91,.87), vec3(.2,.25,.3), pow(v,3.)*.9); gl_FragColor = vec4(mix(a,b,c)*lit(vN),1.);`,
          ),
        ),
      );
      m.position.y = 1;
      return (s) => {
        uni.o.value = s.lin(1);
        uni.c.value = s(2);
      };
    },
  },
  'uv-scroll': {
    steps: ['模型不動', '只移動貼圖座標', '兩層不同速度，像真的岩漿'],
    secs: [1.4, 2.8, 3.2],
    look: [26, 24, 6.4],
    aim: [0, 0.8, 0],
    wire: false,
    build(k) {
      k.floor();
      const uni = { t: u(0), two: u(0) };
      const mat = k.shader(
        uni,
        VERT,
        frag(
          `uniform float t; uniform float two;${NOISE}`,
          `vec2 q = vec2(vU.x*3., vU.y*5.); float a = fbm(vec3(q.x, q.y + t, 0.)); float b = fbm(vec3(q.x*1.9+4., q.y*1.6 + t*1.8, 3.));
           float n = mix(a, a*.55+b*.55, two); float hot = smoothstep(.34,.62,n);
           vec3 c = mix(vec3(.16,.05,.05), vec3(.86,.2,.05), hot); c = mix(c, vec3(1.,.83,.32), smoothstep(.55,.72,n)); gl_FragColor = vec4(c,1.);`,
        ),
        { side: DoubleSide },
      );
      const rows = 26;
      const path = list(rows + 1).map((i): V3 => {
        const t = i / rows;
        if (t < 0.25) return [0, 1.75, -1.3 + (t / 0.25) * 0.9];
        if (t < 0.72) {
          const a = (t - 0.25) / 0.47;
          return [0, 1.75 - a ** 1.4 * 1.68, -0.4 + a ** 0.6 * 0.55];
        }
        return [0, 0.07, 0.15 + ((t - 0.72) / 0.28) * 1.5];
      });
      const m = k.poly({ material: mat, bare: false });
      m.set(
        {
          p: path.flatMap((p): V3[] => [
            [-0.7, p[1], p[2]],
            [0.7, p[1], p[2]],
          ]),
          f: list(rows).map((i) => ({
            v: [i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1],
            tag: 0 as const,
          })),
        },
        {
          uv: (f, i) =>
            [
              [0, 1 - f / rows],
              [0, 1 - (f + 1) / rows],
              [1, 1 - (f + 1) / rows],
              [1, 1 - f / rows],
            ][i] as [number, number],
        },
      );
      const stone = join(
        move(box(2.3, 1.62, 1.1, 1, 1, 1), [0, 0, -0.9]),
        move(box(0.42, 1.95, 1.1), [-0.95, 0, -0.9]),
        move(box(0.42, 1.95, 1.1), [0.95, 0, -0.9]),
        move(box(0.3, 0.26, 1.9), [-0.88, 0, 0.7]),
        move(box(0.3, 0.26, 1.9), [0.88, 0, 0.7]),
      );
      k.still(stone, { colors: { 0: '#4b4f5c' } });
      return (s) => {
        const run = s.at === 0 ? 0 : s.t - 1.4;
        uni.t.value = run * (k.v.speed / 50);
        uni.two.value = s(2);
      };
    },
  },
  fresnel: {
    steps: ['正面看：透明', '斜著看：越邊緣越亮', '調整邊緣的寬度'],
    look: [20, 10, 5.4],
    aim: [0, 1, 0],
    wire: false,
    build(k) {
      k.floor();
      k.still(
        map(pawn(24), ([x, y, z]) => [x * 0.75, y * 0.75 + 0.2, z * 0.75]),
        { bare: true, smooth: 40, colors: { 0: '#c9b28a' } },
      );
      const uni = { p: u(3), a: u(0), t: u(0) };
      const m = k.mesh(
        new SphereGeometry(1.02, 64, 44),
        k.shader(
          uni,
          VERT,
          frag(
            'uniform float p; uniform float a; uniform float t;',
            `vec3 v = normalize(cameraPosition - vP); float f = pow(1. - abs(dot(normalize(vN), v)), p); float b = .5+.5*sin(vP.y*26. - t*4.);
             gl_FragColor = vec4(vec3(.42,.82,1.)*(.7+.6*f), a*(f + b*.07*a) + .04);`,
          ),
          { transparent: true, depthWrite: false },
        ),
      );
      m.position.y = 1;
      return (s) => {
        uni.a.value = s(1);
        uni.t.value = s.t;
        uni.p.value = s.at < 2 ? k.v.power : lerp(k.v.power, 1, Math.sin(s.lin(2) * Math.PI));
      };
    },
  },
  'toon-shading': {
    steps: ['一般：明暗慢慢變化', '壓成幾個色階', '加上亮點'],
    look: [24, 10, 5.6],
    aim: [0, 0.95, 0],
    wire: false,
    build(k) {
      k.floor();
      const uni = { n: u(k.v.steps), m: u(0), h: u(0) };
      hero(
        k,
        k.shader(
          uni,
          VERT,
          frag(
            'uniform float n; uniform float m; uniform float h;',
            `vec3 l = normalize(vec3(-.55,.7,.6)); vec3 N = normalize(vN); float d = dot(N,l)*.5+.5; float q = (floor(d*n*.999)+.5)/n;
             float s = mix(d,q,m); vec3 c = mix(vec3(.2,.16,.42), vec3(.98,.78,.55), smoothstep(.05,.95,s));
             vec3 v = normalize(cameraPosition-vP); float sp = step(.965, dot(N, normalize(l+v))); gl_FragColor = vec4(mix(c, vec3(1.), sp*h),1.);`,
          ),
        ),
      );
      return (s) => {
        uni.m.value = s(1);
        uni.h.value = s(2) > 0.4 ? 1 : 0;
      };
    },
  },
  outline: {
    steps: ['原本的模型', '複製一份，沿法線放大', '只畫背面，邊緣就露出一圈'],
    look: [24, 12, 5.8],
    aim: [0, 0.95, 0],
    wire: false,
    legend: [[1, '放大的那一份']],
    build(k) {
      k.floor();
      const src = pawn(40);
      k.still(src, { bare: true, smooth: 45, colors: { 0: '#e9d9b8' }, rough: 0.9 });
      const uni = { w: u(0), c: rgb(INK[1]) };
      const v =
        'uniform float w; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal*w,1.); }';
      const f = `uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.); ${OUT} }`;
      const p = k.poly({ smooth: true, bare: true });
      p.set(src);
      p.visible = false;
      const g = p.obj.geometry.clone();
      const back = k.mesh(g, k.shader(uni, v, f, { side: BackSide }));
      const ghost = k.mesh(
        g,
        k.shader(
          { w: uni.w, c: uni.c, a: u(0.35) },
          v,
          `uniform vec3 c; uniform float a; void main(){ gl_FragColor = vec4(c,a); ${OUT} }`,
          { transparent: true, depthWrite: false },
        ),
      );
      return (s) => {
        uni.w.value = (k.v.width / 50) * s(1);
        ghost.visible = s.at === 1;
        back.visible = s.at === 2;
        uni.c.value.set(s.at === 2 ? '#0b0e14' : INK[1]);
      };
    },
  },
  matcap: {
    steps: ['一張畫好光影的球', '照朝向去查顏色', '轉動模型，光影還是跟著鏡頭'],
    look: [0, 8, 6],
    aim: [0, 1, 0],
    wire: false,
    build(k) {
      const tex = k.canvas(
        256,
        256,
        (c) => {
          const g = c.createRadialGradient(92, 78, 6, 128, 128, 132);
          g.addColorStop(0, '#fff7e4');
          g.addColorStop(0.18, '#f3b06a');
          g.addColorStop(0.55, '#a8443a');
          g.addColorStop(0.86, '#3b1a35');
          g.addColorStop(1, '#6f5aa8');
          c.fillStyle = g;
          c.fillRect(0, 0, 256, 256);
        },
        { repeat: false },
      );
      const uni = { map: u(tex), a: u(0) };
      const m = k.mesh(
        knot(),
        k.shader(
          uni,
          'varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          `uniform sampler2D map; uniform float a; varying vec3 n; void main(){ vec3 k = normalize(n); vec4 t = texture2D(map, k.xy*.485+.5); gl_FragColor = vec4(mix(vec3(.55+.2*k.y), t.rgb, a),1.); ${OUT} }`,
        ),
      );
      m.position.set(0.55, 1, 0);
      const ball = k.mesh(
        new PlaneGeometry(1, 1),
        k.shader(
          { map: u(tex) },
          VERT,
          frag(
            'uniform sampler2D map;',
            'if(length(vU-.5)>.48) discard; gl_FragColor = texture2D(map,vU);',
          ),
        ),
      );
      ball.position.set(-1.45, 1.35, 0);
      k.label('光影球', [-1.45, 0.65, 0]);
      return (s) => {
        ball.scale.setScalar(Math.max(0.001, s(0)));
        uni.a.value = s(1);
        m.rotation.y = s.at === 2 ? s.lin(2) * TAU : 0;
        m.rotation.x = s(2) * 0.5;
      };
    },
  },
  triplanar: {
    steps: ['沒有展開 UV：貼圖拉成長條', '從三個方向各投一次', '照朝向混合，沒有拉長'],
    look: [30, 24, 6.4],
    aim: [0, 0.85, 0],
    wire: false,
    legend: [
      [3, '從左右投影'],
      [5, '從上下投影'],
      [2, '從前後投影'],
    ],
    build(k) {
      k.floor();
      const tex = k.canvas(256, 256, (c) => {
        checker(c, 2, '#c3b69c', '#a4967c', false);
        for (let i = 0; i < 240; i++) {
          c.fillStyle = rnd(i) > 0.5 ? 'rgba(60,48,36,.4)' : 'rgba(255,250,235,.4)';
          c.beginPath();
          c.arc(rnd(i * 1.3) * 256, rnd(i * 2.1) * 256, 2 + rnd(i * 3.1) * 6, 0, TAU);
          c.fill();
        }
      });
      const uni = {
        map: u(tex),
        a: u(0),
        b: u(0),
        z: u(k.v.size),
        x: rgb(INK[3]),
        y: rgb(INK[5]),
        w: rgb(INK[2]),
      };
      const src = smooth(quadSphere(1, 7), 1);
      const rock = map(src, ([x, y, z]) => {
        const n = Math.sin(x * 4 + 1) * Math.cos(z * 3.4) * 0.12 + Math.sin(y * 5 + z * 3) * 0.1;
        return [x * (1.25 + n), Math.max(-0.75, y * (0.95 + n)) + 0.75, z * (1.05 + n)];
      });
      const p = k.poly({ smooth: true, bare: true });
      p.set(rock);
      p.visible = false;
      k.mesh(
        p.obj.geometry.clone(),
        k.shader(
          uni,
          VERT,
          frag(
            `uniform sampler2D map; uniform float a; uniform float b; uniform float z; uniform vec3 x; uniform vec3 y; uniform vec3 w;${LIT}`,
            `vec3 k = pow(abs(normalize(vN)), vec3(6.)); k /= k.x+k.y+k.z; vec3 q = vP*z;
             vec3 one = texture2D(map,q.xz).rgb; vec3 tri = texture2D(map,q.zy).rgb*k.x + one*k.y + texture2D(map,q.xy).rgb*k.z;
             vec3 tint = x*k.x+y*k.y+w*k.z; vec3 c = mix(one, tint, a); c = mix(c, tri, b); gl_FragColor = vec4(c*lit(vN),1.);`,
          ),
        ),
      );
      return (s) => {
        uni.a.value = s(1);
        uni.b.value = s(2);
      };
    },
  },
  'dissolve-effect': {
    steps: ['完整的模型', '照雜訊一塊一塊消失', '邊緣燒起來'],
    secs: [1, 2.6, 3],
    shot: 5.1,
    look: [22, 10, 5.6],
    aim: [0, 0.95, 0],
    wire: false,
    build(k) {
      k.floor();
      const uni = { c: u(0), e: u(0), w: u(k.v.edge / 100) };
      hero(
        k,
        k.shader(
          uni,
          VERT,
          frag(
            `uniform float c; uniform float e; uniform float w;${NOISE}${LIT}`,
            `float n = fbm(vO*3.2)*1.15 - .04 + vO.y*.12; if(n < c) discard; float r = 1.-smoothstep(0., w, n-c);
             vec3 col = vec3(.62,.66,.74)*lit(vN); if(!gl_FrontFacing) col = vec3(.16,.14,.18);
             col = mix(col, mix(vec3(1.,.35,.05), vec3(1.,.9,.5), r), step(.001,c)*step(.001,r)*e); gl_FragColor = vec4(col,1.);`,
          ),
          { side: DoubleSide },
        ),
      );
      return (s) => {
        uni.c.value = s.at < 2 ? s.lin(1) * 0.42 : lerp(0.0, 0.95, s.lin(2));
        uni.e.value = s.at === 2 ? 1 : 0;
      };
    },
  },
  'dither-fade': {
    steps: ['柱子擋住了主角', '一點一點抽掉像素', '看得到後面，又不用半透明'],
    look: [4, 10, 6.2],
    aim: [0, 1, 0],
    wire: false,
    build(k) {
      k.floor();
      k.still(pawn(28), { bare: true, smooth: 40, colors: { 0: INK[1] } }).obj.position.z = -0.9;
      const uni = { a: u(1), z: u(3) };
      const p = k.poly({ smooth: 30, bare: true });
      p.set(
        join(
          box(1.5, 0.22, 1.5),
          move(cylinder(0.58, 1.9, 28), [0, 0.22, 0]),
          move(box(1.5, 0.22, 1.5), [0, 2.12, 0]),
        ),
      );
      p.visible = false;
      const m = k.mesh(
        p.obj.geometry.clone(),
        k.shader(
          uni,
          VERT,
          frag(
            `uniform float a; uniform float z;${LIT}
             float bayer(vec2 p){ vec2 q = mod(floor(p),4.); float x=q.x, y=q.y; float v = 0.;
              vec4 r0=vec4(0.,8.,2.,10.), r1=vec4(12.,4.,14.,6.), r2=vec4(3.,11.,1.,9.), r3=vec4(15.,7.,13.,5.);
              vec4 r = y<.5?r0:(y<1.5?r1:(y<2.5?r2:r3)); v = x<.5?r.x:(x<1.5?r.y:(x<2.5?r.z:r.w)); return (v+.5)/16.; }`,
            'if(bayer(gl_FragCoord.xy/z) > a) discard; gl_FragColor = vec4(vec3(.68,.72,.8)*lit(vN),1.);',
          ),
        ),
      );
      m.position.z = 0.6;
      const say = k.label('', [0, 2.75, 0]);
      return (s) => {
        const goal = k.v.keep / 100;
        uni.a.value = lerp(1, goal, s(1));
        say.text(`留下 ${Math.round(uni.a.value * 100)}% 的像素`);
      };
    },
  },
  parallax: {
    steps: ['只有法線貼圖：斜看還是平的', '沿視線往下找深度', '磚縫有了前後遮擋'],
    look: [52, 16, 5.2],
    aim: [0, 1, 0],
    wire: false,
    build(k) {
      const H = brick(6);
      const tex = k.canvas(
        256,
        256,
        (c) => {
          const img = c.createImageData(256, 256);
          for (let i = 0; i < 65536; i++) {
            const v = H((i % 256) / 256, Math.floor(i / 256) / 256) * 255;
            img.data.set([v, v, v, 255], i * 4);
          }
          c.putImageData(img, 0, 0);
        },
        { data: true },
      );
      tex.flipY = false;
      const uni = { map: u(tex), d: u(0) };
      const mat = k.shader(
        uni,
        `varying vec2 vU; varying vec3 vV; void main(){ vU = uv; vec4 w = modelMatrix*vec4(position,1.); vV = transpose(mat3(modelMatrix))*(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
        `uniform sampler2D map; uniform float d; varying vec2 vU; varying vec3 vV;
         float H(vec2 p){ return textureLod(map,p,0.).r; }
         void main(){ vec3 v = normalize(vV); vec2 q = vU; float h = 1.; vec2 st = -v.xy/max(v.z,.2)*d/28.*vec2(1./2.6,1./2.);
          for(int i=0;i<28;i++){ if(H(q) >= h) break; q += st; h -= 1./28.; }
          float e = 1.5/256.; float c = H(q); vec3 n = normalize(vec3(H(q-vec2(e,0.))-H(q+vec2(e,0.)), H(q-vec2(0.,e))-H(q+vec2(0.,e)), .22));
          float l = .25+.85*max(0.,dot(n, normalize(vec3(-.5,.6,.65)))); vec3 col = mix(vec3(.24,.22,.22), vec3(.72,.4,.3), smoothstep(.1,.75,c));
          gl_FragColor = vec4(col*l*mix(1.,.55+.45*c, step(.001,d)),1.); ${OUT} }`,
      );
      const p = k.poly({ material: mat, wire: WHITE, wireWidth: 2 });
      p.set(card(2.6, 2), { uv: (_, i) => CORNER[i] });
      const say = k.label('', [0, 2.25, 0]);
      return (s) => {
        uni.d.value = (k.v.depth / 100) * s(1);
        p.obj.rotation.y = s.at === 2 ? Math.sin(s.lin(2) * TAU) * 0.5 : 0;
        say.text(s(1) > 0.5 ? '視差貼圖' : '法線貼圖');
      };
    },
  },
  refraction: {
    steps: ['不透明', '光可以穿過去', '穿過時轉彎：後面的東西歪了'],
    look: [16, 8, 6],
    aim: [0, 0.95, 0],
    wire: false,
    build(k) {
      k.scene.environment = k.env('#e6eefb', '#5a5f6e', [
        { at: [-6, 7, 5], r: 2, color: '#ffffff', power: 12 },
        { at: [7, 3, -4], r: 1.6, color: '#9cc4ff', power: 6 },
      ]);
      const back = k.still(card(4.4, 2.6, -0.2), {
        bare: true,
        prop: true,
        material: k.mat('#ffffff', {
          map: k.canvas(440, 260, (c) => {
            c.fillStyle = '#efe6d2';
            c.fillRect(0, 0, 440, 260);
            for (let i = 0; i < 15; i++) {
              c.fillStyle = i % 2 ? '#3d6f8e' : '#e2a13d';
              c.fillRect(i * 30, 0, 11, 260);
            }
          }),
          roughness: 1,
        }),
      });
      back.set(card(4.4, 2.6, -0.2), { uv: (_, i) => CORNER[i] });
      back.obj.position.z = -1.5;
      const mat = new MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.02,
        transmission: 0,
        ior: 1.0,
        thickness: 1.2,
        attenuationColor: new Color('#3fbf9a'),
        attenuationDistance: 1.4,
      });
      const p = k.poly({ smooth: 50, bare: true });
      p.set(lathe(BOTTLE, 56));
      p.visible = false;
      k.mesh(p.obj.geometry.clone(), mat);
      k.still(move(cylinder(0.27, 0.3, 24), [0, 1.62, 0]), {
        bare: true,
        smooth: 40,
        colors: { 0: '#a9794b' },
      });
      const say = k.label('', [0, 2.35, 0]);
      return (s) => {
        mat.transmission = s(1);
        mat.ior = lerp(1.0, k.v.ior, s(2));
        mat.thickness = 1.2 * s(2);
        say.text(s.at === 0 ? '不透明' : `折射率 ${mat.ior.toFixed(2)}`);
      };
    },
  },
  'subsurface-scattering': {
    steps: ['光只打在表面：像石膏', '光鑽進去再散出來', '薄的地方透出顏色'],
    look: [-24, 8, 5.6],
    aim: [0, 0.95, 0],
    wire: false,
    build(k) {
      k.floor();
      const uni = { s: u(0), l: u(new Vector3(1.5, 1.7, -1.6)), c: rgb('#f0653a') };
      const prof: [number, number][] = [
        [0, 0],
        [0.62, 0],
        [0.64, 0.1],
        [0.58, 0.18],
        [0.55, 1.2],
        [0.5, 1.32],
        [0.42, 1.36],
        [0.36, 1.26],
        [0, 1.2],
      ];
      const p = k.poly({ smooth: 60, bare: true });
      p.set(
        map(lathe(prof, 60), ([x, y, z]) => [
          x * (1 + 0.05 * Math.sin(y * 7 + x * 5)),
          y,
          z * (1 + 0.05 * Math.cos(y * 6 + z * 4)),
        ]),
      );
      p.visible = false;
      k.mesh(
        p.obj.geometry.clone(),
        k.shader(
          uni,
          VERT,
          frag(
            'uniform float s; uniform vec3 l; uniform vec3 c;',
            `vec3 N = normalize(vN); vec3 L = normalize(l - vP); vec3 V = normalize(cameraPosition - vP); vec3 K = normalize(vec3(-.5,.8,.7));
             float d = max(0.,dot(N,K)); float wrap = max(0.,(dot(N,K)+.6)/1.6); vec3 base = vec3(.93,.86,.76);
             float thin = smoothstep(.55,1.32,vO.y)*.85+.25; float back = pow(max(0.,dot(V,-normalize(L+N*.35))),2.2)*thin*2.2; float glow = exp(-length(vP-vec3(0.,1.45,0.))*2.6)*1.7;
             vec3 a = base*(.16+.75*d); vec3 b = base*(.2+.55*wrap) + c*(back+glow); gl_FragColor = vec4(mix(a,b,s),1.);`,
          ),
        ),
      );
      const wick = k.still(move(cylinder(0.02, 0.2, 6), [0, 1.2, 0]), {
        bare: true,
        colors: { 0: '#2b2320' },
      });
      wick.visible = true;
      const f = k.shader(
        { t: u(0) },
        'uniform float t; varying float h; void main(){ vec3 p = position; h = p.y; p.x += sin(t*7.+p.y*5.)*.02*max(0.,p.y+.2); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
        `varying float h; void main(){ gl_FragColor = vec4(mix(vec3(1.,.93,.6), vec3(1.,.5,.12), smoothstep(-.05,.3,h)),1.); ${OUT} }`,
      );
      const flame = k.mesh(new SphereGeometry(0.085, 20, 16), f);
      flame.position.y = 1.54;
      flame.scale.set(1, 2.3, 1);
      return (s) => {
        uni.s.value =
          s(1) * (k.v.strong / 100) * (s.at === 2 ? 1 + 0.25 * Math.sin(s.t * 5) * s(2) : 1);
        (f.uniforms.t as IUniform<number>).value = s.t;
      };
    },
  },
};
