/**
 * 畫恆星系的 WebGL2 引擎。工具的預覽、匯出與玩家的 HTML 用同一份。
 *
 * `skyEngine` 是自給自足的函式（匯出時用 toString() 放進 HTML），裡面不可以用到函式外面的東西；型別除外。
 * 「同一份設定、同一個 Shot 畫出同樣的圖」，匯出的動畫才接得起來。位置都先在這裡用雙精度減掉鏡頭，再交給顯示卡。
 */
import type { M3, OrbitKit, Placed, V3 } from './orbits';
import type { ShaderKit } from './shaders';
import type { Shot, SkyBody, SkySystem, WorldLook } from './sky';

export interface Mark {
  id: string;
  /** 地表的標記：第幾個；天體本身是 −1 */
  spot: number;
  name: string;
  /** 畫面上的位置與半徑，寬、高的比例 0～1（半徑以高度為準） */
  x: number;
  y: number;
  r: number;
  /** 離鏡頭多遠（畫面的單位） */
  far: number;
  type: SkyBody['type'];
  parent: string;
  color: string;
}
export interface SkyEngine {
  readonly canvas: HTMLCanvasElement;
  setSystem(sys: SkySystem): void;
  /** 自己的地圖（經緯度攤平的圖）；null 拿掉 */
  setMap(id: string, image: TexImageSource | null): void;
  resize(width: number, height: number): void;
  render(shot: Shot): void;
  /** 地表貼圖還沒畫好；畫面每次 render 會多畫一點 */
  readonly busy: boolean;
  /** 畫一張到 ctx，看得到的貼圖都先畫到夠細（畫完要自己 resize 回來） */
  shoot(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number,
    height: number,
    shot: Shot,
  ): void;
  /** 只畫一顆，四周透明（縮圖、星系圖卡） */
  portrait(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    size: number,
    id: string,
    view: { sun: number; pitch: number; turn: number; reach: number; clock: number },
  ): void;
  /** 名字要放哪裡 */
  marks(shot: Shot): Mark[];
  /** 點到地表的哪裡（畫面比例 0～1） */
  touch(x: number, y: number, shot: Shot): { id: string; lat: number; lon: number } | null;
  dispose(): void;
}

export function skyEngine(
  canvas: HTMLCanvasElement,
  orbits: OrbitKit,
  code: ShaderKit,
  options: { fine?: number } = {},
): SkyEngine {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  }) as WebGL2RenderingContext;
  if (!gl) throw new Error('webgl2');
  /** 取個別的名字：檢查工具會把 use 開頭的當成 React 的 hook */
  const activate = gl.useProgram.bind(gl);
  const RAD = Math.PI / 180;
  const FAMILIES = ['land', 'gas', 'crack', 'lava', 'city', 'gem', 'vein', 'eye'];

  /* ---------- 程式 ---------- */
  type Uni = (name: string) => WebGLUniformLocation | null;
  interface Prog {
    p: WebGLProgram;
    u: Uni;
  }
  const made = new Map<string, Prog>();
  const prog = (key: string, vs: string, fs: string): Prog => {
    const had = made.get(key);
    if (had) return had;
    const p = gl.createProgram() as WebGLProgram;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(`${key}: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(`${key}: ${gl.getProgramInfoLog(p)}`);
    const seen = new Map<string, WebGLUniformLocation | null>();
    const out: Prog = {
      p,
      u: (name) => {
        const v = seen.get(name);
        if (v !== undefined) return v;
        const l = gl.getUniformLocation(p, name);
        seen.set(name, l);
        return l;
      },
    };
    made.set(key, out);
    return out;
  };
  const empty = gl.createVertexArray();
  const v3 = (l: WebGLUniformLocation | null, v: ArrayLike<number>) =>
    gl.uniform3f(l, v[0], v[1], v[2]);
  const lin = (hex: string): V3 => {
    const n = Number.parseInt(hex.slice(1, 7), 16) || 0;
    return [n >> 16, (n >> 8) & 255, n & 255].map((c) => (c / 255) ** 2.2) as V3;
  };
  /** 黑體的顏色（線性） */
  const heat = (k: number): V3 => {
    const t = Math.max(1000, Math.min(40000, k)) / 100;
    const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332;
    const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755;
    const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
    return [r, g, b].map((c) => (Math.max(0, Math.min(255, c)) / 255) ** 2.2) as V3;
  };
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);

  /* ---------- 貼圖 ---------- */
  interface Skin {
    look: string;
    tex: WebGLTexture[];
    size: number;
    /** 正在畫更大的一份 */
    next: { tex: WebGLTexture[]; size: number; done: number } | null;
    map: WebGLTexture | null;
    used: number;
  }
  const skins = new Map<string, Skin>();
  const FACES: number[][] = [
    [0, 0, -1, 0, -1, 0, 1, 0, 0],
    [0, 0, 1, 0, -1, 0, -1, 0, 0],
    [1, 0, 0, 0, 0, 1, 0, 1, 0],
    [1, 0, 0, 0, 0, -1, 0, -1, 0],
    [1, 0, 0, 0, -1, 0, 0, 0, 1],
    [-1, 0, 0, 0, -1, 0, 0, 0, -1],
  ];
  const cube = (size: number): WebGLTexture => {
    const t = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.floor(Math.log2(size)) + 1, gl.RGBA8, size, size);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  };
  const fb = gl.createFramebuffer();
  const TILE = 256;
  /** 常態分布的分位數：海、雲佔多少 */
  const probit = (p: number) => {
    const q = Math.max(0.004, Math.min(0.996, p));
    const t = Math.sqrt(-2 * Math.log(q < 0.5 ? q : 1 - q));
    const v = t - (2.30753 + 0.27061 * t) / (1 + 0.99229 * t + 0.04481 * t * t);
    return q < 0.5 ? -v : v;
  };
  const seedOf = (n: number): V3 => [
    3 + ((n * 0.7548776662) % 1) * 40,
    3 + ((n * 0.5698402909) % 1) * 40,
    3 + ((n * 0.3819660113) % 1) * 40,
  ];
  const famOf = (look: WorldLook) => Math.max(0, FAMILIES.indexOf(look.family));
  const baker = (look: WorldLook): Prog => {
    const f = String(famOf(look));
    return prog(`bake${f}`, code.FULL, code.BAKE.replace('FAMILY', f));
  };
  /** 這一格還可以編譯幾種畫法：一次全部編譯，慢的電腦會停住好幾秒 */
  let compiles = 1;
  /** 畫一塊；回傳全部畫完了沒 */
  const bakeTile = (skin: Skin, look: WorldLook): boolean => {
    const n = skin.next;
    if (!n) return true;
    const side = Math.max(1, n.size / TILE);
    const face = Math.floor(n.done / (side * side));
    const cell = n.done % (side * side);
    const P = baker(look);
    activate(P.p);
    gl.bindVertexArray(empty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (let i = 0; i < 3; i++)
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0 + i,
        gl.TEXTURE_CUBE_MAP_POSITIVE_X + face,
        n.tex[i],
        0,
      );
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
    gl.viewport(0, 0, n.size, n.size);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    const w = Math.min(TILE, n.size);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor((cell % side) * w, Math.floor(cell / side) * w, w, w);
    gl.uniformMatrix3fv(P.u('uFace'), false, FACES[face]);
    gl.uniform1f(P.u('uStep'), 1.6 / n.size);
    v3(P.u('uS'), seedOf(look.seed));
    gl.uniform3fv(P.u('uK'), look.colors.slice(0, 5).flatMap(lin));
    const f = (name: string, v: number) => gl.uniform1f(P.u(name), v);
    f('uSea', look.sea / 100);
    f('uSeaT', look.sea >= 100 ? 9 : probit(look.sea / 100) * 0.158 - 0.004);
    f('uIce', look.ice / 100);
    f('uWet', look.wet / 100);
    f('uRel', look.relief / 50);
    f('uScl', 3.4 - (look.land / 100) * 2.5);
    f('uCra', look.craters / 100);
    f('uCld', look.clouds / 100);
    f('uLit', look.lights / 100);
    f('uGlo', look.glow / 100);
    f('uBan', look.bands / 100);
    f('uSto', look.storms / 100);
    gl.uniform1i(P.u('uMap'), skin.map ? 1 : 0);
    gl.uniform1i(P.u('uMapSea'), look.mapSea ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, skin.map ?? blank);
    gl.uniform1i(P.u('uImg'), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    n.done++;
    if (n.done < 6 * side * side) return false;
    for (const t of n.tex) {
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
      gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    }
    for (const t of skin.tex) gl.deleteTexture(t);
    skin.tex = n.tex;
    skin.size = n.size;
    skin.next = null;
    return true;
  };
  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

  /** 地面的起伏用的雜訊 */
  let grain: WebGLTexture | null = null;
  const grainOf = () => {
    if (grain) return grain;
    const r = random(71);
    const data = Float32Array.from({ length: 65536 }, r);
    grain = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, grain);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 256, 256, 0, gl.RED, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return grain;
  };

  const SMALL = 128;
  /** 第一次看到先畫很小一張，才不會一打開就停住；之後一格補一點 */
  const TINY = 32;
  const BIG = options.fine ?? 1024;
  const begin = (skin: Skin, size: number) => {
    if (skin.next) for (const t of skin.next.tex) gl.deleteTexture(t);
    skin.next = { tex: [cube(size), cube(size), cube(size)], size, done: 0 };
  };
  const drop = (skin: Skin) => {
    for (const t of [...skin.tex, ...(skin.next?.tex ?? [])]) gl.deleteTexture(t);
    skin.tex = [];
    skin.next = null;
    skin.size = 0;
  };
  /** 這張貼圖還要不要畫大一點；px 是畫面上的半徑 */
  const wish = (px: number) =>
    px < 40 ? SMALL : px < 130 ? Math.min(256, BIG) : px < 330 ? Math.min(512, BIG) : BIG;

  /* ---------- 恆星系 ---------- */
  let sys: SkySystem = {
    bodies: [],
    backdrop: { seed: 1, stars: 50, galaxy: 50, nebula: 0, colorA: '#000000', colorB: '#000000' },
  };
  let placed: Record<'show' | 'real', Placed[]> = { show: [], real: [] };
  let frame = 0;
  let pending = false;

  /* 星空 */
  let sky: WebGLTexture | null = null;
  let skyLook = '';
  let skyFor = 0;
  /** 還沒畫完的大張；done 是畫好幾面 */
  let skyNext: { tex: WebGLTexture | null; size: number; done: number } | null = null;
  const paintSky = (tex: WebGLTexture | null, size: number, from: number, to: number) => {
    const b = sys.backdrop;
    const P = prog('sky', code.FULL, code.SKY_BAKE);
    activate(P.p);
    gl.bindVertexArray(empty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, null, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT2, gl.TEXTURE_2D, null, 0);
    gl.viewport(0, 0, size, size);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    v3(P.u('uS'), seedOf(b.seed));
    v3(P.u('uCa'), lin(b.colorA));
    v3(P.u('uCb'), lin(b.colorB));
    gl.uniform4f(P.u('uM'), b.galaxy / 100, b.nebula / 100, b.stars / 100, 0);
    for (let i = from; i < to; i++) {
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_CUBE_MAP_POSITIVE_X + i,
        tex,
        0,
      );
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      gl.uniformMatrix3fv(P.u('uFace'), false, FACES[i]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (to < 6) return;
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex);
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
  };
  const random = (seed: number) => {
    let a = seed | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const buffer = (data: Float32Array, into: WebGLBuffer | null, how = gl.STATIC_DRAW) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, into);
    gl.bufferData(gl.ARRAY_BUFFER, data, how);
  };
  const dots = { vao: gl.createVertexArray(), buf: gl.createBuffer(), n: 0 };
  const makeDots = () => {
    const b = sys.backdrop;
    const r = random(b.seed * 97 + 5);
    dots.n = Math.round(b.stars * 90);
    const s = seedOf(b.seed);
    const ax: V3 = [
      0.42 + (s[0] - 10) * 0.013,
      0.78 + (s[1] - 10) * 0.013,
      0.46 + (s[2] - 10) * 0.013,
    ];
    const al = len(ax);
    const data = new Float32Array(dots.n * 7);
    for (let i = 0; i < dots.n; i++) {
      let d: V3 = [0, 1, 0];
      for (let k = 0; k < 4; k++) {
        const z = r() * 2 - 1;
        const a = r() * Math.PI * 2;
        const q = Math.sqrt(1 - z * z);
        d = [q * Math.cos(a), z, q * Math.sin(a)];
        /* 靠近銀河的地方比較多 */
        if (r() < 0.25 + 0.75 * Math.exp(-(((dot(d, ax) / al) * 3) ** 2)) * (b.galaxy / 100)) break;
      }
      const mag = r() ** 7;
      const c = heat(3000 + r() ** 2 * 17000);
      const m = Math.max(...c);
      data.set([...d, mag, c[0] / m, c[1] / m, c[2] / m], i * 7);
    }
    gl.bindVertexArray(dots.vao);
    buffer(data, dots.buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    gl.bindVertexArray(null);
  };
  /* 小行星 */
  interface Rocks {
    vao: WebGLVertexArrayObject | null;
    buf: WebGLBuffer | null;
    n: number;
    look: string;
  }
  const rocks = new Map<string, Rocks>();
  const rocksOf = (b: SkyBody): Rocks => {
    const look = JSON.stringify(b.belt);
    let k = rocks.get(b.id);
    if (k?.look === look) return k;
    if (!k) k = { vao: gl.createVertexArray(), buf: gl.createBuffer(), n: 0, look: '' };
    k.look = look;
    const r = random((b.belt?.seed ?? 1) * 31 + 7);
    k.n = Math.round(400 + (b.belt?.amount ?? 50) * 110);
    const data = new Float32Array(k.n * 4);
    const g = () => (r() + r() + r()) / 1.5 - 1;
    for (let i = 0; i < k.n; i++) data.set([g() * 0.5, r(), g(), r()], i * 4);
    gl.bindVertexArray(k.vao);
    buffer(data, k.buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    rocks.set(b.id, k);
    return k;
  };
  /* 軌道線 */
  const STEPS = 220;
  const line = { vao: gl.createVertexArray(), buf: gl.createBuffer() };
  gl.bindVertexArray(line.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, line.buf);
  gl.bufferData(gl.ARRAY_BUFFER, (STEPS + 1) * 16, gl.DYNAMIC_DRAW);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 16, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  const path = new Float32Array((STEPS + 1) * 4);

  /* ---------- 畫 ---------- */
  let W = canvas.width;
  let H = canvas.height;
  interface View {
    shot: Shot;
    /** 位置與大小照實際的 */
    real: boolean;
    at: V3[];
    put: Placed[];
    eye: ReturnType<OrbitKit['eye']>;
    tan: [number, number];
    turns: (M3 | null)[];
    suns: { i: number; color: V3; power: number }[];
  }
  const starColor = (b: SkyBody): V3 => {
    const s = b.star;
    const c = s?.tint ? lin(s.tint) : heat(s?.kind === 'hole' ? 7200 : (s?.temp ?? 5800));
    const m = Math.max(...c, 0.001);
    return [c[0] / m, c[1] / m, c[2] / m];
  };
  const look = (shot: Shot, w = W, h = H): View => {
    const ground = shot.cam.ground ? sys.bodies.findIndex((b) => b.id === shot.cam.at) : -1;
    const real = shot.scale === 'real' || ground >= 0;
    let put = placed[real ? 'real' : 'show'];
    const at = orbits.where(sys, put, shot.day);
    /* 站在地面時位置照實際的；「看得清楚」把小小的月亮和太陽放大一點 */
    if (ground >= 0 && shot.scale === 'show')
      put = put.map((p, i) => {
        if (i === ground) return p;
        const wide = (p.r / Math.max(p.r, len(sub(at[i], at[ground])))) * 115;
        return { ...p, r: p.r * (1 + 3 / (1 + wide * 0.6)) };
      });
    const eye = orbits.eye(sys, put, at, shot);
    const t = Math.tan((eye.fov * RAD) / 2);
    const suns = sys.bodies
      .map((b, i) => ({ i, b }))
      .filter(({ b }) => b.type === 'star' && (b.star?.power ?? 0) > 0)
      .sort((x, y) => (y.b.star?.power ?? 0) - (x.b.star?.power ?? 0))
      .slice(0, 3)
      .map(({ i, b }) => ({ i, color: starColor(b), power: b.star?.power ?? 1 }));
    return {
      shot,
      real,
      at,
      put,
      eye,
      tan: [(t * w) / h, t],
      turns: sys.bodies.map(() => null),
      suns,
    };
  };
  const faceOf = (v: View, i: number): M3 => {
    v.turns[i] ??= orbits.facing(sys, i, v.at, v.shot);
    return v.turns[i] as M3;
  };
  const camera = (P: Prog, v: View) => {
    v3(P.u('uR'), v.eye.right);
    v3(P.u('uU'), v.eye.up);
    v3(P.u('uF'), v.eye.fwd);
    gl.uniform2f(P.u('uTan'), v.tan[0], v.tan[1]);
  };
  /** 包住一顆球的方框（畫面座標 −1～1）；看不到時 null */
  const box = (v: View, c: V3, r: number): [number, number, number, number] | null => {
    const z = dot(c, v.eye.fwd);
    const d = len(c);
    if (d <= r * 1.02) return [0, 0, 1, 1];
    if (z < -r) return null;
    const x = dot(c, v.eye.right);
    const y = dot(c, v.eye.up);
    /* 球在每一個方向的切線 */
    const span = (a: number, t: number): [number, number] => {
      const q = Math.hypot(a, z);
      if (q <= r * 1.001) return [-1, 1];
      const mid = Math.atan2(a, z);
      const half = Math.asin(Math.min(1, r / q));
      const lo = mid - half;
      const hi = mid + half;
      return [
        lo <= -1.55 ? -1 : Math.max(-1, Math.min(1, Math.tan(lo) / t)),
        hi >= 1.55 ? 1 : Math.max(-1, Math.min(1, Math.tan(hi) / t)),
      ];
    };
    const [x0, x1] = span(x, v.tan[0]);
    const [y0, y1] = span(y, v.tan[1]);
    if (x1 <= x0 || y1 <= y0) return null;
    const pad = 3 / Math.min(W, H);
    return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + pad, (y1 - y0) / 2 + pad];
  };
  const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const pxOf = (v: View) => (2 * v.tan[1]) / H;

  /** 光從哪裡來：位置與顏色都換成那一顆的半徑單位 */
  const lights = (P: Prog, v: View, i: number, size: number) => {
    const pos: number[] = [];
    const col: number[] = [];
    const ang: number[] = [];
    const list = v.suns.filter((s) => s.i !== i);
    let sum = 0;
    const w = list.map((s) => {
      const d = Math.max(1e-6, len(sub(v.at[s.i], v.at[i])));
      const k = s.power / d ** 1.2;
      sum += k;
      return { k, d };
    });
    for (const [n, s] of list.entries()) {
      const to = mul(sub(v.at[s.i], v.at[i]), 1 / size);
      pos.push(...to);
      const k = (w[n].k / Math.max(1e-30, sum)) * 2.15;
      col.push(...mul(s.color, k));
      ang.push(Math.min(0.12, v.put[s.i].r / w[n].d));
    }
    while (pos.length < 9) {
      pos.push(0, 1, 0);
      col.push(0, 0, 0);
      ang.push(0);
    }
    gl.uniform3fv(P.u('uLp'), pos);
    gl.uniform3fv(P.u('uLc'), col);
    gl.uniform1fv(P.u('uLs'), ang);
    gl.uniform1i(P.u('uLn'), list.length);
    return { pos, col, n: list.length };
  };
  const skinOf = (b: SkyBody, px: number): Skin | null => {
    if (!b.look) return null;
    let s = skins.get(b.id);
    if (!s) {
      s = { look: '', tex: [], size: 0, next: null, map: null, used: 0 };
      skins.set(b.id, s);
    }
    s.used = frame;
    const key = JSON.stringify(b.look);
    if (s.look !== key) {
      if (!made.has(`bake${famOf(b.look)}`) && --compiles < 0) {
        pending = true;
        return null;
      }
      s.look = key;
      begin(s, s.tex.length ? SMALL : TINY);
      while (!bakeTile(s, b.look));
      /* 畫到一半才畫貼圖：把畫面的狀態還原 */
      gl.viewport(0, 0, W, H);
      gl.enable(gl.BLEND);
    }
    const want = wish(px);
    if (want > Math.max(s.size, s.next?.size ?? 0)) begin(s, want);
    if (s.next) pending = true;
    return s;
  };
  const drawWorld = (v: View, i: number, only = false) => {
    const b = sys.bodies[i];
    const L = b.look;
    if (!L) return;
    const r = v.put[i].r;
    const rel = sub(v.at[i], v.eye.pos);
    const c = mul(rel, 1 / r);
    const far = len(c);
    const px = 1 / far / pxOf(v);
    const g = v.shot.cam.ground && v.shot.cam.at === b.id;
    const ring = b.ring && b.ring.density > 0 ? b.ring : null;
    const bound = box(v, c, Math.max(1.06, ring ? ring.outer : 0));
    const sunny = v.suns.find((s) => s.i !== i);
    if (px < 3 && !only) {
      /* 太遠：畫成一個亮點 */
      const col = lin(L.colors[L.family === 'gas' ? 1 : L.sea > 50 ? 3 : 0]);
      const m = Math.max(...col, 0.05);
      const s = sunny ? sunny.color : [0.3, 0.3, 0.3];
      flare(
        v,
        rel,
        [
          (0.35 + (0.65 * col[0]) / m) * s[0],
          (0.35 + (0.65 * col[1]) / m) * s[1],
          (0.35 + (0.65 * col[2]) / m) * s[2],
        ],
        5 + Math.min(4, px * 3),
        Math.max(0, Math.min(1, (3 - px) * 1.2)) * (b.type === 'comet' ? 0.5 : 0.85),
        0,
      );
    }
    if (!bound || px < 0.35) return;
    const skin = skinOf(b, px);
    if (!skin?.tex.length) return;
    const P = prog('world', code.QUAD_V, code.WORLD);
    activate(P.p);
    gl.bindVertexArray(empty);
    camera(P, v);
    gl.uniform4f(P.u('uBox'), ...bound);
    v3(P.u('uC'), c);
    const m = faceOf(v, i);
    gl.uniformMatrix3fv(P.u('uRot'), false, m.flat());
    /* 雲比地面轉得快一點 */
    const w = v.shot.drift ?? v.shot.clock * 0.004 + v.shot.turn * 0.35;
    const cw = Math.cos(w);
    const sw = Math.sin(w);
    const mc = [
      [0, 1, 2].map((k) => m[0][k] * cw - m[2][k] * sw),
      m[1],
      [0, 1, 2].map((k) => m[0][k] * sw + m[2][k] * cw),
    ];
    gl.uniformMatrix3fv(P.u('uRotC'), false, mc.flat());
    v3(P.u('uAxis'), m[1]);
    const lit = lights(P, v, i, r);
    /* 會擋到光的：母星、姊妹、衛星裡面最近的四個 */
    const mom = sys.bodies.findIndex((o) => o.id === b.parent && o.type === 'world');
    const near = sys.bodies
      .map((o, k) => ({ o, k, d: len(sub(v.at[k], v.at[i])) }))
      .filter(
        ({ o, k }) =>
          k !== i &&
          o.type === 'world' &&
          (o.parent === b.id || k === mom || (mom >= 0 && o.parent === b.parent)),
      )
      .sort((x, y) => x.d - y.d)
      .slice(0, 4);
    const oc = new Float32Array(16);
    for (const [n, { k }] of near.entries())
      oc.set([...mul(sub(v.at[k], v.at[i]), 1 / r), v.put[k].r / r], n * 4);
    gl.uniform4fv(P.u('uOc'), oc);
    gl.uniform1i(P.u('uOn'), only ? 0 : near.length);
    /* 母星反射的光 */
    const shine: V3 =
      mom >= 0 ? mul(lin(sys.bodies[mom].look?.colors[1] ?? '#888888'), 0.9) : [0, 0, 0];
    v3(P.u('uShine'), shine);
    for (let k = 0; k < 3; k++) {
      gl.activeTexture(gl.TEXTURE0 + k);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, skin.tex[k]);
      gl.uniform1i(P.u(`uT${k}`), k);
    }
    const gas = L.family === 'gas';
    gl.uniform1f(P.u('uPx'), pxOf(v));
    gl.uniform1f(P.u('uFill'), v.shot.fill * 0.0022 + 0.0025);
    gl.uniform1f(P.u('uBump'), gas ? 0 : 0.42);
    gl.uniform1f(P.u('uClock'), v.shot.clock);
    gl.uniform1f(P.u('uFine'), L.family === 'eye' ? 0.3 : 1);
    gl.uniform1i(P.u('uGasy'), gas ? 1 : 0);
    gl.uniform1i(P.u('uGround'), g ? 1 : 0);
    airOf(P, L);
    v3(P.u('uCloudC'), lin(L.cloudColor));
    v3(P.u('uLitC'), lin(L.lightColor));
    v3(P.u('uGloC'), mul(lin(L.glowColor), L.glow / 60));
    gl.uniform2f(P.u('uPow'), L.clouds > 0 ? 1 : 0, L.lights > 0 ? 1 : 0);
    if (ring) {
      gl.uniform4f(P.u('uRing'), ring.inner, ring.outer, ring.density / 100, 1 + (ring.seed % 97));
      v3(P.u('uRingA'), lin(ring.color));
      v3(P.u('uRingB'), lin(ring.color2));
    } else gl.uniform4f(P.u('uRing'), 0, 1, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    quad();
    if (g) land(v, i, lit);
  };
  const airOf = (P: Prog, L: WorldLook) => {
    const a = lin(L.airColor);
    const m = Math.max(...a, 0.02);
    const k = L.air / 100;
    gl.uniform4f(P.u('uAir'), a[0] / m, a[1] / m, a[2] / m, k <= 0 ? 0 : 0.05 + k * k * 0.95);
    gl.uniform1f(P.u('uHaze'), k <= 0 ? 0 : 0.012 + Math.max(0, k - 0.45) ** 2 * 1.3);
  };
  const land = (v: View, i: number, lit: { pos: number[]; col: number[]; n: number }) => {
    const b = sys.bodies[i];
    const g = v.shot.cam.ground;
    const L = b.look;
    if (!g || !L) return;
    const m = faceOf(v, i);
    const up = orbits.turnBy(m, orbits.spot(g.lat, g.lon));
    const pole = m[1];
    let n = sub(pole, mul(up, dot(pole, up)));
    if (len(n) < 1e-3) n = m[0];
    n = mul(n, 1 / len(n));
    const e: V3 = [
      n[1] * up[2] - n[2] * up[1],
      n[2] * up[0] - n[0] * up[2],
      n[0] * up[1] - n[1] * up[0],
    ];
    const P = prog('land', code.FULL, code.LAND);
    activate(P.p);
    camera(P, v);
    v3(P.u('uE'), e);
    v3(P.u('uN'), n);
    v3(P.u('uUp'), up);
    const s = seedOf(L.seed);
    gl.uniform3f(
      P.u('uW'),
      (s[0] + g.lon * 0.37) % 50,
      (s[1] + g.lat * 0.53) % 50,
      (Math.abs(g.lat) / 90) * 0.75 - 0.05,
    );
    gl.uniform3fv(P.u('uK'), L.colors.slice(0, 5).flatMap(lin));
    const dirs: number[] = [];
    for (let k = 0; k < 3; k++) {
      const p: V3 = [lit.pos[k * 3], lit.pos[k * 3 + 1], lit.pos[k * 3 + 2]];
      const q = sub(p, up);
      const l = Math.max(1e-9, len(q));
      dirs.push(dot(q, e) / l, dot(q, up) / l, dot(q, n) / l);
    }
    gl.uniform3fv(P.u('uLd'), dirs);
    gl.uniform3fv(P.u('uLc'), lit.col);
    gl.uniform1i(P.u('uLn'), lit.n);
    gl.uniform1f(P.u('uSea'), L.sea / 100);
    gl.uniform1f(P.u('uRel'), L.relief / 50);
    gl.uniform1f(P.u('uIce'), L.ice / 100);
    gl.uniform1f(P.u('uWet'), L.wet / 100);
    gl.uniform1f(P.u('uFill'), v.shot.fill * 0.0022 + 0.0025);
    gl.uniform1f(P.u('uGlo'), L.glow / 100);
    gl.uniform1f(P.u('uLit'), L.family === 'city' ? 1 : L.lights / 100);
    gl.uniform1f(P.u('uClock'), v.shot.clock);
    gl.uniform1f(P.u('uPx'), pxOf(v));
    gl.uniform1i(P.u('uFam'), Math.max(0, FAMILIES.indexOf(L.family)));
    v3(P.u('uGloC'), lin(L.glowColor));
    v3(P.u('uLitC'), lin(L.lightColor));
    v3(P.u('uCloudC'), lin(L.cloudColor));
    airOf(P, L);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, grainOf());
    gl.uniform1i(P.u('uNoise'), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const flare = (
    v: View,
    rel: V3,
    color: ArrayLike<number>,
    sizePx: number,
    bright: number,
    spikes: number,
  ) => {
    if (bright <= 0.002) return;
    const d = len(rel);
    const P = prog('flare', code.FLARE_V, code.FLARE);
    activate(P.p);
    gl.bindVertexArray(empty);
    camera(P, v);
    v3(P.u('uTo'), mul(rel, 1 / d));
    v3(P.u('uCol'), color);
    gl.uniform4f(P.u('uP'), sizePx * pxOf(v), bright, spikes, 0);
    gl.blendFunc(gl.ONE, gl.ONE);
    quad();
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  /** 恆星被別的天體擋住多少 */
  const open = (v: View, i: number): number => {
    const me = sub(v.at[i], v.eye.pos);
    const d = len(me);
    const a = Math.asin(Math.min(1, v.put[i].r / d));
    let see = 1;
    for (const [k, b] of sys.bodies.entries()) {
      if (k === i || b.type === 'belt' || b.type === 'comet') continue;
      const o = sub(v.at[k], v.eye.pos);
      const f = len(o);
      const ground = v.shot.cam.ground && v.shot.cam.at === b.id;
      if (f > d && !ground) continue;
      const s = Math.asin(Math.min(1, v.put[k].r / f));
      const g = Math.acos(Math.max(-1, Math.min(1, dot(me, o) / d / f)));
      const need = Math.max(a, 0.0015);
      see *= Math.max(0, Math.min(1, (g - s + need) / (2 * need)));
    }
    return see;
  };
  const drawStar = (v: View, i: number, only = false) => {
    const b = sys.bodies[i];
    const r = v.put[i].r;
    const rel = sub(v.at[i], v.eye.pos);
    const c = mul(rel, 1 / r);
    const color = starColor(b);
    const px = 1 / len(c) / pxOf(v);
    const kind = b.star?.kind ?? 'star';
    const see = only ? 1 : open(v, i);
    const day = v.shot.cam.ground ? 1 : 0;
    if (kind === 'hole') {
      const bound = box(v, c, 15);
      if (px < 1.2) flare(v, rel, color, 60, 0.7 * see, 0.6);
      if (!bound || px < 0.4 || !sky) return;
      const behind = skyFull();
      const P = prog('hole', code.QUAD_V, code.HOLE);
      activate(P.p);
      gl.bindVertexArray(empty);
      camera(P, v);
      gl.uniform4f(P.u('uBox'), ...bound);
      v3(P.u('uC'), c);
      v3(P.u('uCol'), color);
      v3(P.u('uAxis'), faceOf(v, i)[1]);
      gl.uniform1f(P.u('uClock'), v.shot.clock);
      gl.uniform1f(P.u('uSeed'), i + 2.5);
      gl.uniform1f(P.u('uPx'), pxOf(v));
      gl.uniform1f(P.u('uAct'), 0.35 + (b.star?.activity ?? 50) / 77);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, behind);
      gl.uniform1i(P.u('uSky'), 0);
      quad();
      return;
    }
    const reach = kind === 'pulsar' ? 16 : 5;
    const bound = box(v, c, reach);
    if (bound && px > 0.6) {
      const P = prog('star', code.QUAD_V, code.STAR);
      activate(P.p);
      gl.bindVertexArray(empty);
      camera(P, v);
      gl.uniform4f(P.u('uBox'), ...bound);
      v3(P.u('uC'), c);
      v3(P.u('uCol'), color);
      gl.uniformMatrix3fv(P.u('uRot'), false, faceOf(v, i).flat());
      gl.uniform1f(P.u('uPx'), pxOf(v));
      gl.uniform1f(P.u('uClock'), v.shot.clock);
      gl.uniform1f(P.u('uAct'), (b.star?.activity ?? 40) / 100);
      gl.uniform1f(P.u('uSeed'), i * 3.7 + 1);
      gl.uniform1f(P.u('uReach'), reach);
      gl.uniform1f(P.u('uSee'), 1);
      gl.uniform1i(P.u('uBeam'), kind === 'pulsar' ? 1 : 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      quad();
    }
    if (!only) {
      const k = Math.min(1, H / 700);
      flare(
        v,
        rel,
        color,
        (90 + Math.min(px * 5, 520) + day * 120) * k,
        see * (px > 60 ? 0.35 : 0.8),
        px < 40 ? 0.8 : 0.35,
      );
    }
  };
  const drawTail = (v: View, i: number) => {
    const b = sys.bodies[i];
    const sun = v.suns[0];
    if (!b.tail || !sun) return;
    const from = sub(v.at[i], v.at[sun.i]);
    const d = len(from);
    const q = v.put[i].a * (1 - v.put[i].e);
    /* 離太陽越近越長 */
    const power = Math.min(1, (q / d) ** 1.1 * 1.15) * (b.tail / 100);
    if (power < 0.02) return;
    const long = !v.real ? 3.2 * power + 0.4 : v.put[i].a * 0.12 * power;
    const rel = sub(v.at[i], v.eye.pos);
    const wide = long * 0.42;
    if (long / len(rel) / pxOf(v) < 6) return;
    const P = prog('tail', code.TAIL_V, code.TAIL);
    activate(P.p);
    gl.bindVertexArray(empty);
    camera(P, v);
    v3(P.u('uHead'), rel);
    v3(P.u('uAway'), mul(from, 1 / d));
    gl.uniform2f(P.u('uLen'), long, wide);
    gl.uniform1f(P.u('uAspect'), long / wide);
    v3(P.u('uCol'), mul(lin(b.look?.colors[4] ?? '#ffffff'), 0.9));
    v3(P.u('uColB'), lin(b.look?.airColor ?? '#66aaff'));
    gl.uniform1f(P.u('uClock'), v.shot.clock);
    gl.uniform1f(P.u('uPower'), 0.25 + power * 0.95);
    gl.blendFunc(gl.ONE, gl.ONE);
    quad();
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  const drawLines = (v: View) => {
    const P = prog('line', code.LINE_V, code.LINE);
    activate(P.p);
    camera(P, v);
    gl.uniform2f(P.u('uSize'), W, H);
    const wide = Math.max(1, H / 620);
    gl.uniform1f(P.u('uWide'), wide);
    gl.bindVertexArray(line.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, line.buf);
    for (const [i, b] of sys.bodies.entries()) {
      const p = v.put[i];
      if (!(p.a > 0) || b.type === 'belt') continue;
      const mom = sys.bodies.findIndex((o) => o.id === b.parent);
      const base: V3 = mom >= 0 ? v.at[mom] : [0, 0, 0];
      const moon = mom >= 0 && sys.bodies[mom].type === 'world';
      const rel = sub(base, v.eye.pos);
      const seen = p.a / Math.max(1e-9, len(rel)) / pxOf(v);
      /* 衛星的軌道靠近了才畫；近到看不出是圈時淡掉 */
      if (moon && seen < 26) continue;
      const own = len(sub(v.at[i], v.eye.pos)) / p.r;
      const near = Math.max(0, Math.min(1, (own - 5) / 14));
      if (near <= 0) continue;
      const e0 = orbits.anomaly(b, p, v.shot.day);
      for (let k = 0; k <= STEPS; k++) {
        const s = (k / STEPS) * 2 - 1;
        /* 靠近它自己的地方點密一點，線才會穿過它 */
        const w = Math.sign(s) * (0.35 * Math.abs(s) + 0.65 * Math.abs(s) ** 4);
        const q = orbits.onOrbit(b, p, e0 + w * Math.PI);
        /* 走過的那一邊比較亮 */
        const done = s <= 0 ? 1 - Math.abs(w) * 0.5 : 0.5 - 0.5 * w + 0.0;
        path[k * 4] = q[0] + rel[0];
        path[k * 4 + 1] = q[1] + rel[1];
        path[k * 4 + 2] = q[2] + rel[2];
        path[k * 4 + 3] = 0.25 + 0.75 * done;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, path);
      const c = lin(b.color).map((x) => x ** 0.4545);
      gl.uniform4f(P.u('uCol'), c[0], c[1], c[2], (moon ? 0.45 : 0.62) * near);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, STEPS);
    }
    gl.bindVertexArray(null);
  };
  const drawRocks = (v: View, i: number) => {
    const b = sys.bodies[i];
    const p = v.put[i];
    const k = rocksOf(b);
    const mom = sys.bodies.findIndex((o) => o.id === b.parent);
    const base: V3 = mom >= 0 ? v.at[mom] : [0, 0, 0];
    const P = prog('rock', code.ROCK_V, code.ROCK);
    activate(P.p);
    camera(P, v);
    const rel = sub(base, v.eye.pos);
    /* 單位換成軌道的大小，數字才不會太大 */
    v3(P.u('uO'), mul(rel, 1 / p.a));
    gl.uniform1f(P.u('uUnit'), p.a);
    const x: V3 = [Math.cos(b.node * RAD), 0, -Math.sin(b.node * RAD)];
    const ci = Math.cos(b.inc * RAD);
    const si = Math.sin(b.inc * RAD);
    const y: V3 = [-ci * Math.sin(b.node * RAD), si, -ci * Math.cos(b.node * RAD)];
    v3(P.u('uX'), x);
    v3(P.u('uY'), y);
    v3(P.u('uZ'), [
      x[1] * y[2] - x[2] * y[1],
      x[2] * y[0] - x[0] * y[2],
      x[0] * y[1] - x[1] * y[0],
    ]);
    gl.uniform4f(P.u('uB'), 1, (b.belt?.width ?? 20) / 100, 0, 0);
    gl.uniform1f(P.u('uH'), H);
    gl.uniform1f(P.u('uBig'), v.real ? 0.00002 : 0.0026);
    gl.uniform1f(P.u('uDay'), b.period ? (v.shot.day / b.period) % 1000 : 0);
    const sun = v.suns[0];
    v3(P.u('uSun'), sun ? mul(sub(v.at[sun.i], v.eye.pos), 1 / p.a) : [0, 0, 0]);
    v3(P.u('uCol'), lin(b.color));
    gl.uniform1f(P.u('uFill'), v.shot.fill * 0.004 + 0.02);
    gl.bindVertexArray(k.vao);
    gl.drawArrays(gl.POINTS, 0, k.n);
    gl.bindVertexArray(null);
  };
  const depthOf = (v: View, i: number) => {
    const r = v.put[i].r * (sys.bodies[i].star?.kind === 'hole' ? 2.4 : 1);
    const rel = sub(v.at[i], v.eye.pos);
    const c = mul(rel, 1 / r);
    const b = box(v, c, 1);
    if (!b || len(c) <= 1) return;
    const P = prog('depth', code.QUAD_V, code.DEPTH);
    activate(P.p);
    gl.bindVertexArray(empty);
    camera(P, v);
    gl.uniform4f(P.u('uBox'), ...b);
    v3(P.u('uC'), c);
    gl.uniform1f(P.u('uScale'), r);
    quad();
  };
  /** 黑洞看出去的星空要連小星星都在貼圖裡 */
  let skyDots: WebGLTexture | null = null;
  const skyFull = () => {
    if (skyDots) return skyDots;
    const size = Math.max(512, skyFor);
    skyDots = cube(size);
    const P = prog('skydots', code.FULL, code.SKY_STARS);
    activate(P.p);
    gl.bindVertexArray(empty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, null, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT2, gl.TEXTURE_2D, null, 0);
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, size, size);
    v3(P.u('uS'), seedOf(sys.backdrop.seed));
    gl.uniform4f(P.u('uM'), 0, 0, sys.backdrop.stars / 100, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky);
    gl.uniform1i(P.u('uSky'), 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
    for (let i = 0; i < 6; i++) {
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_CUBE_MAP_POSITIVE_X + i,
        skyDots,
        0,
      );
      gl.uniformMatrix3fv(P.u('uFace'), false, FACES[i]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, skyDots);
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.viewport(0, 0, W, H);
    gl.enable(gl.BLEND);
    return skyDots;
  };
  /** 換成剛畫好的星空 */
  const swapSky = (tex: WebGLTexture | null, size: number) => {
    if (sky) gl.deleteTexture(sky);
    if (skyDots) gl.deleteTexture(skyDots);
    skyDots = null;
    sky = tex;
    skyFor = size;
  };
  /** 先有一張小的，大的一格畫一面；whole 是這一次就要畫完 */
  const checkSky = (whole = false) => {
    const key = JSON.stringify(sys.backdrop);
    if (key !== skyLook) {
      skyLook = key;
      if (skyNext) gl.deleteTexture(skyNext.tex);
      const size = Math.min(512, BIG);
      skyNext = { tex: cube(size), size, done: 0 };
      if (!whole) {
        const small = cube(SMALL);
        paintSky(small, SMALL, 0, 6);
        swapSky(small, SMALL);
      }
      makeDots();
    }
    if (whole && skyNext) moreSky(6);
  };
  const moreSky = (faces: number) => {
    if (!skyNext) return;
    const to = Math.min(6, skyNext.done + faces);
    paintSky(skyNext.tex, skyNext.size, skyNext.done, to);
    skyNext.done = to;
    if (to < 6) return;
    swapSky(skyNext.tex, skyNext.size);
    skyNext = null;
  };

  /** 站在有大氣的地方：白天看不到星星 */
  const nightOf = (v: View): number => {
    const g = v.shot.cam.ground;
    const i = g ? sys.bodies.findIndex((b) => b.id === v.shot.cam.at) : -1;
    const L = sys.bodies[i]?.look;
    if (!L || !(L.air > 0)) return 1;
    const up = sub(v.eye.pos, v.at[i]);
    let day = 0;
    for (const s of v.suns) {
      const to = sub(v.at[s.i], v.eye.pos);
      const high = dot(up, to) / len(up) / len(to);
      day = Math.max(day, Math.min(1, Math.max(0, (high + 0.2) / 0.24)));
    }
    return 1 - 0.985 * day * Math.min(1, L.air / 22);
  };
  const paint = (shot: Shot, whole = false) => {
    checkSky(whole);
    const v = look(shot);
    const holes = sys.bodies.some((b) => b.star?.kind === 'hole');
    if (holes) skyFull();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    /* 星空 */
    {
      const P = prog('back', code.FULL, code.BACK);
      activate(P.p);
      gl.bindVertexArray(empty);
      camera(P, v);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky);
      gl.uniform1i(P.u('uSky'), 0);
      const dim = nightOf(v);
      gl.uniform1f(P.u('uDim'), dim);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const D = prog('dot', code.DOT_V, code.DOT);
      activate(D.p);
      camera(D, v);
      gl.uniform1f(D.u('uPx'), Math.max(1, H / 800));
      gl.uniform1f(D.u('uDim'), dim);
      gl.bindVertexArray(dots.vao);
      gl.drawArrays(gl.POINTS, 0, dots.n);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    /* 由遠到近 */
    const order = sys.bodies
      .map((b, i) => ({ b, i, d: len(sub(v.at[i], v.eye.pos)) }))
      .sort((x, y) => y.d - x.d);
    const stand = shot.cam.ground ? order.find((o) => o.b.id === shot.cam.at) : undefined;
    for (const o of order) {
      if (o === stand) continue;
      if (o.b.type === 'star') drawStar(v, o.i);
      else if (o.b.type !== 'belt') {
        drawTail(v, o.i);
        drawWorld(v, o.i);
      }
    }
    if (stand) {
      drawWorld(v, stand.i);
      return;
    }
    /* 線與小行星：靠深度判斷有沒有被擋住 */
    const belts = order.filter((o) => o.b.type === 'belt');
    if (!shot.orbits && !belts.length) return;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.colorMask(false, false, false, false);
    for (const o of order) if (o.b.type !== 'belt') depthOf(v, o.i);
    gl.colorMask(true, true, true, true);
    for (const o of belts) drawRocks(v, o.i);
    gl.depthMask(false);
    if (shot.orbits) drawLines(v);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
  };
  /** 每一格多畫一點貼圖：看著的那一顆先畫 */
  const work = (first: string, budget: number): boolean => {
    const list = [...skins.entries()].filter(([, s]) => s.next && s.used === frame);
    list.sort(([a], [b]) => (a === first ? -1 : b === first ? 1 : 0));
    let left = budget;
    for (const [id, s] of list) {
      const b = sys.bodies.find((x) => x.id === id);
      if (!b?.look) continue;
      while (left > 0) {
        left--;
        if (bakeTile(s, b.look)) break;
      }
      if (left <= 0) break;
    }
    return list.length > 0;
  };
  /** 很久沒看到的大貼圖收掉 */
  const tidy = () => {
    if (frame % 120) return;
    for (const s of skins.values())
      if (s.size > 256 && frame - s.used > 240) {
        drop(s);
        s.look = '';
      }
  };

  const engine: SkyEngine = {
    canvas,
    setSystem(next) {
      sys = next;
      placed = { show: orbits.place(sys, 'show'), real: orbits.place(sys, 'real') };
      const ids = new Set(sys.bodies.map((b) => b.id));
      for (const [id, s] of skins)
        if (!ids.has(id)) {
          drop(s);
          if (s.map) gl.deleteTexture(s.map);
          skins.delete(id);
        }
      for (const [id, k] of rocks)
        if (!ids.has(id)) {
          gl.deleteVertexArray(k.vao);
          gl.deleteBuffer(k.buf);
          rocks.delete(id);
        }
    },
    setMap(id, image) {
      let s = skins.get(id);
      if (!s) {
        if (!image) return;
        s = { look: '', tex: [], size: 0, next: null, map: null, used: 0 };
        skins.set(id, s);
      }
      if (!image && !s.map) return;
      if (s.map) gl.deleteTexture(s.map);
      s.map = null;
      s.look = '';
      if (!image) return;
      s.map = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, s.map);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    resize(w, h) {
      W = Math.max(2, Math.round(w));
      H = Math.max(2, Math.round(h));
      if (canvas.width !== W) canvas.width = W;
      if (canvas.height !== H) canvas.height = H;
    },
    render(shot) {
      frame++;
      pending = false;
      compiles = 1;
      paint(shot);
      if (skyNext) moreSky(1);
      else work(shot.cam.at, 2);
      tidy();
    },
    get busy() {
      return pending || !!skyNext;
    },
    shoot(ctx, w, h, shot) {
      engine.resize(w, h);
      frame++;
      pending = false;
      compiles = 99;
      paint(shot, true);
      if (pending) {
        work(shot.cam.at, 1e9);
        paint(shot, true);
      }
      ctx.drawImage(canvas, 0, 0, W, H, 0, 0, ctx.canvas.width, ctx.canvas.height);
    },
    portrait(ctx, size, id, view) {
      const i = sys.bodies.findIndex((b) => b.id === id);
      const b = sys.bodies[i];
      if (!b) return;
      checkSky(true);
      engine.resize(size, size);
      /* 只有這一顆和一盞燈 */
      const fov = 12;
      const t = Math.tan((fov * RAD) / 2);
      const s = view.sun * RAD;
      const p = view.pitch * RAD;
      const far = view.reach / t;
      const back: V3 = [0, Math.sin(p), Math.cos(p)];
      const keep = { sys, placed };
      const lamp: SkyBody = {
        ...b,
        id: '__lamp',
        type: 'star',
        parent: '',
        a: 0,
        look: undefined,
        star: { kind: 'star', temp: 5800, tint: '', activity: 0, power: 1 },
      };
      const suns = sys.bodies.filter((x) => x.type === 'star');
      if (suns[0]?.star) lamp.star = { ...suns[0].star, kind: 'star' };
      const me: SkyBody = { ...b, parent: '', a: 0, spin: b.spin || 1, period: 0 };
      sys = { ...sys, bodies: b.type === 'star' ? [me] : [me, lamp] };
      const one = (r: number): Placed => ({ r, a: 0, e: 0, extent: r });
      placed = { show: [one(1), one(4)], real: [one(1), one(4)] };
      const v: View = {
        real: false,
        shot: {
          day: 0,
          turn: (view.turn / 360) * (me.spin || 1),
          cam: { at: b.id, yaw: 0, pitch: 0, dist: 1 },
          scale: 'show',
          orbits: false,
          fill: 6,
          clock: view.clock,
        },
        at: [
          [0, 0, 0],
          [Math.sin(s) * 200, Math.sin(0.35) * 120, Math.cos(s) * 200],
        ],
        put: placed.show,
        eye: {
          pos: mul(back, far),
          target: [0, 0, 0],
          right: [1, 0, 0],
          up: [0, Math.cos(p), -Math.sin(p)],
          fwd: mul(back, -1),
          fov,
        },
        tan: [t, t],
        turns: [null, null],
        suns: b.type === 'star' ? [] : [{ i: 1, color: starColor(lamp), power: 1 }],
      };
      const draw = () => {
        frame++;
        pending = false;
        compiles = 99;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, W, H);
        gl.disable(gl.DEPTH_TEST);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        if (b.type === 'star') drawStar(v, 0, true);
        else drawWorld(v, 0, true);
      };
      draw();
      if (pending) {
        work(b.id, 1e9);
        draw();
      }
      sys = keep.sys;
      placed = keep.placed;
      ctx.drawImage(canvas, 0, 0, W, H, 0, 0, ctx.canvas.width, ctx.canvas.height);
    },
    marks(shot) {
      const v = look(shot);
      const out: Mark[] = [];
      const px = pxOf(v);
      const put = (p: V3) => {
        const z = dot(p, v.eye.fwd);
        if (z <= 0) return null;
        return {
          x: (dot(p, v.eye.right) / z / v.tan[0]) * 0.5 + 0.5,
          y: 0.5 - (dot(p, v.eye.up) / z / v.tan[1]) * 0.5,
        };
      };
      const g = shot.cam.ground ? sys.bodies.findIndex((b) => b.id === shot.cam.at) : -1;
      const rels = sys.bodies.map((_, i) => sub(v.at[i], v.eye.pos));
      /** 這個點有沒有被別的天體擋住 */
      const covered = (p: V3, me: number) => {
        const d = len(p);
        return sys.bodies.some((b, k) => {
          if (k === me || k === g || b.type === 'belt' || b.type === 'comet') return false;
          const t = dot(rels[k], p) / d;
          if (t <= 0 || t >= d) return false;
          return len(sub(rels[k], mul(p, t / d))) < v.put[k].r * 0.98;
        });
      };
      for (const [i, b] of sys.bodies.entries()) {
        if (i === g) continue;
        const c = rels[i];
        const d = len(c);
        const s = put(c);
        const r = b.type === 'belt' ? 0 : v.put[i].r / d / px / H;
        const at = {
          id: b.id,
          name: b.name,
          r: r || 0.004,
          far: d,
          type: b.type,
          parent: b.parent,
          color: b.color,
        };
        /* 站在地上時，地平線以下的不標 */
        const low =
          g >= 0 && dot(c, sub(v.eye.pos, v.at[g])) / d / len(sub(v.eye.pos, v.at[g])) < 0.02;
        if (s && !low && !covered(c, i)) out.push({ ...at, ...s, spot: -1 });
        if (!b.spots?.length || r < 0.05 || b.type !== 'world') continue;
        const m = faceOf(v, i);
        for (const [n, q] of b.spots.entries()) {
          const dir = orbits.turnBy(m, orbits.spot(q.lat, q.lon));
          const p: V3 = [0, 1, 2].map((k) => c[k] + dir[k] * v.put[i].r) as V3;
          if (dot(dir, p) > -0.08 * len(p)) continue;
          const w = put(p);
          if (w && !covered(p, i))
            out.push({ ...at, ...w, spot: n, name: q.name, color: q.color, r: 0.004, far: len(p) });
        }
      }
      return out;
    },
    touch(x, y, shot) {
      const v = look(shot);
      const a = (x * 2 - 1) * v.tan[0];
      const b = (1 - y * 2) * v.tan[1];
      const dir = [0, 1, 2].map((k) => v.eye.fwd[k] + v.eye.right[k] * a + v.eye.up[k] * b) as V3;
      const rd = mul(dir, 1 / len(dir));
      let best: { id: string; lat: number; lon: number } | null = null;
      let near = Infinity;
      for (const [i, body] of sys.bodies.entries()) {
        if (body.type === 'belt') continue;
        const c = mul(sub(v.at[i], v.eye.pos), 1 / v.put[i].r);
        const t = dot(c, rd);
        const off = sub(c, mul(rd, t));
        const q = 1 - dot(off, off);
        if (t <= 0 || q < 0) continue;
        const hit = t - Math.sqrt(q);
        const real = hit * v.put[i].r;
        if (real >= near) continue;
        near = real;
        const n = orbits.turnBack(faceOf(v, i), sub(mul(rd, hit), c));
        best = {
          id: body.id,
          lat: Math.asin(Math.max(-1, Math.min(1, n[1]))) / RAD,
          lon: Math.atan2(-n[2], n[0]) / RAD,
        };
      }
      return best;
    },
    dispose() {
      for (const s of skins.values()) {
        drop(s);
        if (s.map) gl.deleteTexture(s.map);
      }
      skins.clear();
      for (const k of rocks.values()) {
        gl.deleteVertexArray(k.vao);
        gl.deleteBuffer(k.buf);
      }
      rocks.clear();
      for (const t of [sky, skyDots, skyNext?.tex, blank, grain]) if (t) gl.deleteTexture(t);
      for (const o of [dots, line]) {
        gl.deleteVertexArray(o.vao);
        gl.deleteBuffer(o.buf);
      }
      gl.deleteVertexArray(empty);
      gl.deleteFramebuffer(fb);
      for (const p of made.values()) gl.deleteProgram(p.p);
      made.clear();
    },
  };
  return engine;
}
