/**
 * 玻璃光影的引擎（WebGL2）：一次每個像素追一條光線，一直累加，越停越乾淨。
 *
 * 桌上的光（陽光、光紋、四周的光）和鏡頭無關，另外存在兩張圖裡累加，所以轉鏡頭時光紋不用重算。
 * 同一份 Scene、同一個 Cam 會畫出同樣的圖。
 */
import type { Cam, Prop, Scene, V3, V4 } from './scene';
import * as G from './shaders';

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface ShootOptions {
  /** 每個像素幾條光線 */
  samples: number;
  /** 0 不透明；1 透明背景；2 透明背景、留住影子和光紋 */
  alpha?: 0 | 1 | 2;
  signal?: AbortSignal;
  onProgress?: (k: number) => void;
}
export interface GlassEngine {
  readonly canvas: HTMLCanvasElement;
  /** 沒有顯示卡，用處理器畫 */
  readonly soft: boolean;
  /** 已經累加幾次 */
  readonly samples: number;
  setScene(scene: Scene): void;
  /** 標籤；null 拿掉 */
  setDecal(layer: number, image: TexImageSource | null): void;
  setBackdrop(image: TexImageSource, key: string): void;
  setGobo(image: TexImageSource | null, key: string): void;
  resize(width: number, height: number): void;
  /** 畫大約 budget 毫秒的份；整張又多累加一次時回傳 true（畫布已經更新） */
  work(cam: Cam, budget: number): boolean;
  /** 顯示卡準備好了沒（第一次要編譯，慢的電腦要幾秒） */
  ready(): boolean;
  /** 照量到的速度，一次畫完要幾毫秒 */
  cost(width: number, height: number): number;
  /** 鏡頭變了：畫面重新累加，桌上的光留著 */
  restart(): void;
  shoot(ctx: Ctx2D, w: number, h: number, cam: Cam, o: ShootOptions): Promise<void>;
  /** 指到哪一個（−1 沒有）與桌面上的位置 */
  touch(x: number, y: number, cam: Cam): { prop: number; floor: V3 | null };
  dispose(): void;
}

const LAYERS = 8;
const COLS = 36;
const PROFILE = { w: 192, h: 640 };
const DECAL = { w: 1024, h: 1024 };
const RAD = Math.PI / 180;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => scale(a, 1 / (Math.hypot(...a) || 1));
export const rotate = (q: V4, v: V3): V3 => {
  const u: V3 = [q[0], q[1], q[2]];
  return add(v, scale(cross(u, add(cross(u, v), scale(v, q[3]))), 2));
};
const inverse = (q: V4): V4 => [-q[0], -q[1], -q[2], q[3]];

export function eyeOf(cam: Cam, aspect: number) {
  const y = cam.yaw * RAD;
  const p = cam.pitch * RAD;
  const back: V3 = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const pos = add(cam.target, scale(back, cam.dist));
  const fwd = scale(back, -1);
  const right: V3 = [Math.cos(y), 0, -Math.sin(y)];
  const up = cross(right, fwd);
  const t = Math.tan((cam.fov * RAD) / 2);
  /* fov 是短邊，直的畫面才不會裁到東西 */
  const tan: [number, number] = aspect >= 1 ? [t * aspect, t] : [t, t / aspect];
  return { pos, fwd, right, up, tan };
}
const corners = (p: Prop): V3[] => {
  const out: V3[] = [];
  for (let i = 0; i < 8; i++) {
    const v: V3 = [
      i & 1 ? p.half[0] : -p.half[0],
      p.middle + (i & 2 ? p.half[1] : -p.half[1]),
      i & 4 ? p.half[2] : -p.half[2],
    ];
    out.push(add(p.pos, rotate(p.rot, v)));
  }
  return out;
};

/** fine：桌上的光算多細（1 是平常；縮圖用小一點的就夠） */
export function glassEngine(canvas: HTMLCanvasElement, fine = 1): GlassEngine {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  }) as WebGL2RenderingContext;
  if (!gl?.getExtension('EXT_color_buffer_float')) throw new Error('webgl2');
  gl.getExtension('OES_texture_float_linear');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const soft = /swiftshader|llvmpipe|basic render|software/i.test(
    String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''),
  );
  const activate = gl.useProgram.bind(gl);

  interface Prog {
    p: WebGLProgram;
    at(name: string): WebGLUniformLocation | null;
  }
  /* 先交給顯示卡一起編譯，用到才檢查：編好以前頁面不會卡住 */
  const later = gl.getExtension('KHR_parallel_shader_compile');
  const started = new Map<string, { p: WebGLProgram; shaders: WebGLShader[] }>();
  const start = (key: string, fs: string, vs = G.VERT) => {
    const had = started.get(key);
    if (had) return had;
    const p = gl.createProgram() as WebGLProgram;
    const shaders = (
      [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ] as const
    ).map(([type, src]) => {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    gl.linkProgram(p);
    const out = { p, shaders };
    started.set(key, out);
    return out;
  };
  const made = new Map<string, Prog>();
  const prog = (key: string, fs: string, vs = G.VERT): Prog => {
    const had = made.get(key);
    if (had) return had;
    const { p, shaders } = start(key, fs, vs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(
        `${key}: ${gl.getProgramInfoLog(p)} ${shaders.map((v) => gl.getShaderInfoLog(v)).join(' ')}`,
      );
    for (const v of shaders) gl.deleteShader(v);
    const seen = new Map<string, WebGLUniformLocation | null>();
    const out: Prog = {
      p,
      at: (name) => {
        let l = seen.get(name);
        if (l === undefined) {
          l = gl.getUniformLocation(p, name);
          seen.set(name, l);
        }
        return l;
      },
    };
    made.set(key, out);
    return out;
  };
  start('camera', G.CAMERA);
  start('photon', G.PHOTON);
  start('ambient', G.AMBIENT);
  start('direct', G.DIRECT);

  /* ---------- 貼圖與畫到哪裡 ---------- */
  interface Target {
    tex: WebGLTexture;
    fb: WebGLFramebuffer;
    w: number;
    h: number;
  }
  const texture = (
    w: number,
    h: number,
    format: number,
    o: { filter?: number; mips?: boolean; wrap?: number; wrapT?: number; layers?: number } = {},
  ): WebGLTexture => {
    const kind = o.layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
    const t = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(kind, t);
    const levels = o.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    if (o.layers) gl.texStorage3D(kind, levels, format, w, h, o.layers);
    else gl.texStorage2D(kind, levels, format, w, h);
    const f = o.filter ?? gl.NEAREST;
    gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : f);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, o.wrap ?? gl.CLAMP_TO_EDGE);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_T, o.wrapT ?? o.wrap ?? gl.CLAMP_TO_EDGE);
    return t;
  };
  const target = (
    w: number,
    h: number,
    format: number = gl.RGBA32F,
    o: Parameters<typeof texture>[3] = {},
  ): Target => {
    const tex = texture(w, h, format, o);
    const fb = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const free = (...list: (Target | null | undefined)[]) => {
    for (const t of list) {
      if (!t) continue;
      gl.deleteTexture(t.tex);
      gl.deleteFramebuffer(t.fb);
    }
  };
  const into = (t: Target | null, w = t?.w ?? canvas.width, h = t?.h ?? canvas.height) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t?.fb ?? null);
    gl.viewport(0, 0, w, h);
  };
  const mipmap = (tex: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.disable(gl.DEPTH_TEST);
  const full = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const bind = (
    P: Prog,
    name: string,
    unitNo: number,
    tex: WebGLTexture,
    kind: number = gl.TEXTURE_2D,
  ) => {
    gl.activeTexture(gl.TEXTURE0 + unitNo);
    gl.bindTexture(kind, tex);
    gl.uniform1i(P.at(name), unitNo);
  };

  const data = texture(COLS, 64, gl.RGBA32F);
  const profiles = texture(PROFILE.w, PROFILE.h, gl.RGBA16F, { filter: gl.LINEAR, layers: LAYERS });
  const profileFb = gl.createFramebuffer() as WebGLFramebuffer;
  const paths = texture(512, 4, gl.RGBA32F);
  const decals = texture(DECAL.w, DECAL.h, gl.RGBA8, {
    filter: gl.LINEAR,
    layers: LAYERS,
    mips: true,
  });
  const env = target(soft ? 1024 : 2048, soft ? 512 : 1024, gl.RGBA16F, {
    filter: gl.LINEAR,
    mips: true,
    wrap: gl.REPEAT,
    wrapT: gl.CLAMP_TO_EDGE,
  });
  const tableSide = soft ? 1024 : 2048;
  const table = target(tableSide, tableSide, gl.RGBA8, {
    filter: gl.LINEAR,
    mips: true,
    wrap: gl.MIRRORED_REPEAT,
  });
  let art: WebGLTexture = texture(4, 4, gl.RGBA8, { filter: gl.LINEAR });
  let goboTex: WebGLTexture = texture(4, 4, gl.RGBA8, { filter: gl.LINEAR });
  const picture = (old: WebGLTexture, image: TexImageSource): WebGLTexture => {
    gl.deleteTexture(old);
    const t = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const [k, v] of [
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };

  /* 桌上的光 */
  const MAP = Math.round((soft ? 384 : 1024) * fine);
  const LOW = Math.round((soft ? 72 : 224) * fine);
  const RAYS = Math.round((soft ? 288 : 512) * fine);
  interface Lights {
    now: Target;
    sum: [Target, Target];
    show: Target;
    amb: [Target, Target];
    ambShow: Target;
    rays: { fb: WebGLFramebuffer; pos: WebGLTexture; col: WebGLTexture };
  }
  const rays = () => {
    const pos = texture(RAYS, RAYS, gl.RGBA32F);
    const col = texture(RAYS, RAYS, gl.RGBA32F);
    const fb = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pos, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, col, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    return { fb, pos, col };
  };
  const L: Lights = {
    now: target(MAP, MAP, gl.RGBA16F),
    sum: [target(MAP, MAP), target(MAP, MAP)],
    show: target(MAP, MAP, gl.RGBA16F, { filter: gl.LINEAR }),
    amb: [target(LOW, LOW), target(LOW, LOW)],
    ambShow: target(LOW, LOW, gl.RGBA16F, { filter: gl.LINEAR }),
    rays: rays(),
  };

  /* ---------- 場景 ---------- */
  let scene: Scene | null = null;
  let lightKey = '';
  let studioKey = '';
  let tableKey = '';
  let artKey = '';
  let goboKey = '';
  const profileKeys: string[] = [];
  let lightCount = 0;
  let floorAvg: V3 = [0.5, 0.5, 0.5];
  let tableAvg: V3 = [0.5, 0.5, 0.5];
  let topLight: V3 = [0.5, 0.5, 0.5];
  let box: V4 = [-40, -40, 80, 80];
  let casts: V4[] = [];
  let castDepth: number[] = [];
  let sun = { dir: [0, 1, 0] as V3, u: [1, 0, 0] as V3, v: [0, 0, 1] as V3 };

  const bakeProfile = (i: number, p: Prop) => {
    const key = JSON.stringify([p.paths, p.depths, p.dom]);
    if (profileKeys[i] === key) return;
    profileKeys[i] = key;
    const rows = new Float32Array(512 * 4 * 4);
    p.paths.forEach((path, r) => {
      path.slice(0, 512).forEach((q, k) => {
        rows[(r * 512 + k) * 4] = q[0];
        rows[(r * 512 + k) * 4 + 1] = q[1];
      });
    });
    p.depths.forEach((q, k) => {
      rows[(3 * 512 + k) * 4] = q[0];
      rows[(3 * 512 + k) * 4 + 1] = q[1];
    });
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, paths);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 512, 4, gl.RGBA, gl.FLOAT, rows);
    const P = prog('profile', G.PROFILE);
    activate(P.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, profileFb);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, profiles, 0, i);
    gl.viewport(0, 0, PROFILE.w, PROFILE.h);
    bind(P, 'uPath', 0, paths);
    gl.uniform2f(P.at('uRes'), PROFILE.w, PROFILE.h);
    gl.uniform4f(P.at('uDom'), p.dom[0], p.dom[1], p.dom[2], 0);
    const n = p.paths.map((x) => Math.min(512, x.length));
    gl.uniform4i(P.at('uCount'), n[0], n[1], n[2], 0);
    gl.uniform2i(P.at('uDepth'), p.depths.length, 0);
    full();
  };
  const readBack = (t: WebGLTexture, level: number, half: boolean): V3 => {
    /* 用一個像素的小圖讀平均值 */
    const P = prog(
      'mean',
      `#version 300 es
precision highp float; uniform sampler2D uT; uniform float uL,uTop; out vec4 O;
void main(){ vec4 a=vec4(0.); float w=0.; for(int y=0;y<8;y++) for(int x=0;x<8;x++){ vec2 u=(vec2(x,y)+.5)/8.; if(uTop>.5){ u.y*=.5; float k=sin(u.y*3.14159)*cos(u.y*3.14159); a+=k*textureLod(uT,u,uL); w+=k; } else { vec4 c=textureLod(uT,u,uL); a+=vec4(pow(c.rgb,vec3(2.2)),1.); w+=1.; } } O=a/w; }`,
    );
    const one = target(1, 1);
    activate(P.p);
    into(one);
    bind(P, 'uT', 0, t);
    gl.uniform1f(P.at('uL'), level);
    gl.uniform1f(P.at('uTop'), half ? 1 : 0);
    full();
    const px = new Float32Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);
    free(one);
    return [px[0], px[1], px[2]];
  };
  const bakeStudio = (s: Scene) => {
    const key = JSON.stringify([artKey, s.studio.panels, s.studio.artPower, s.studio.photo]);
    if (key === studioKey) return;
    studioKey = key;
    const P = prog('studio', G.STUDIO);
    activate(P.p);
    into(env);
    bind(P, 'uArt', 0, art);
    gl.uniform2f(P.at('uRes'), env.w, env.h);
    gl.uniform1f(P.at('uArtPow'), s.studio.artPower);
    gl.uniform4f(P.at('uPhoto'), ...s.studio.photo);
    const list = s.studio.panels.slice(0, 12);
    gl.uniform1i(P.at('uPanels'), list.length);
    list.forEach((p, i) => {
      gl.uniform4f(P.at(`uP0[${i}]`), p.az * RAD, p.alt * RAD, p.w * RAD, p.h * RAD);
      gl.uniform4f(P.at(`uP1[${i}]`), p.color[0], p.color[1], p.color[2], p.soft);
      gl.uniform4f(P.at(`uP2[${i}]`), p.cols, p.rows, p.turn * RAD, p.round ? 1 : 0);
    });
    full();
    mipmap(env.tex);
    topLight = readBack(env.tex, soft ? 5 : 6, true);
    lightCount = 0;
  };
  const bakeTable = (s: Scene) => {
    const t = s.table;
    const key = JSON.stringify([t.kind, t.a, t.b, t.size]);
    if (key === tableKey) return;
    tableKey = key;
    const P = prog('table', G.TABLE);
    activate(P.p);
    into(table);
    gl.uniform2f(P.at('uRes'), table.w, table.h);
    gl.uniform1f(P.at('uSize'), t.size);
    gl.uniform1i(P.at('uKind'), t.kind);
    gl.uniform3f(P.at('uA'), ...t.a);
    gl.uniform3f(P.at('uB'), ...t.b);
    full();
    mipmap(table.tex);
    tableAvg = readBack(table.tex, 4, false);
  };
  const pack = (s: Scene) => {
    const px = new Float32Array(COLS * 64 * 4);
    const put = (row: number, col: number, v: readonly number[]) => {
      for (let i = 0; i < 4; i++) px[(row * COLS + col) * 4 + i] = v[i] ?? 0;
    };
    s.props.forEach((p, i) => {
      p.rows.forEach((v, c) => {
        put(i, c, v);
      });
    });
    s.items.forEach((it, i) => {
      put(i, 32, [...it.pos, it.size]);
      put(i, 33, inverse(it.rot));
      put(i, 34, [...it.color, it.kind]);
      put(i, 35, [...it.color2, 0]);
    });
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, data);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, 64, gl.RGBA, gl.FLOAT, px);
  };
  /** 光源的方向、每個東西擋到的範圍、影子會落到哪裡 */
  const aimLight = (s: Scene) => {
    const az = s.sun.az * RAD;
    const alt = s.sun.alt * RAD;
    const dir: V3 = [Math.sin(az) * Math.cos(alt), Math.sin(alt), Math.cos(az) * Math.cos(alt)];
    const u = unit(cross([0, 1, 0.0001], dir));
    const v = cross(dir, u);
    sun = { dir, u, v };
    casts = [];
    castDepth = [];
    let x0 = 1e9;
    let x1 = -1e9;
    let z0 = 1e9;
    let z1 = -1e9;
    const grow = (x: number, z: number) => {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    };
    const lamp = scale(dir, s.sun.dist);
    for (const p of s.props) {
      const c: V4 = [1e9, -1e9, 1e9, -1e9];
      let deep = 0;
      for (const q of corners(p)) {
        /* 從光源看過去，投到通過中心的平面上 */
        const ray = sub(q, lamp);
        const k = -dot(lamp, dir) / Math.min(-1e-3, dot(ray, dir));
        const at = add(lamp, scale(ray, k));
        c[0] = Math.min(c[0], dot(at, u));
        c[1] = Math.max(c[1], dot(at, u));
        c[2] = Math.min(c[2], dot(at, v));
        c[3] = Math.max(c[3], dot(at, v));
        deep = Math.max(deep, dot(q, dir));
        grow(q[0], q[2]);
        /* 影子 */
        if (ray[1] < -1e-3) {
          const g = add(lamp, scale(ray, Math.max(1, -lamp[1] / ray[1])));
          if (s.wall.on && g[2] < -s.wall.z) {
            const w = add(lamp, scale(ray, (-s.wall.z - lamp[2]) / ray[2]));
            grow(w[0], -s.wall.z - Math.max(0, w[1]));
          } else grow(g[0], g[2]);
        }
      }
      casts.push(c);
      castDepth.push(Math.min(s.sun.dist * 0.95, deep + 4));
    }
    if (!s.props.length) grow(0, 0);
    const pad = 9;
    const far = 95;
    x0 = Math.max(-far, x0 - pad);
    x1 = Math.min(far, x1 + pad);
    z0 = Math.max(-far, z0 - pad);
    z1 = Math.min(far, z1 + pad);
    box = [x0, z0, Math.max(4, x1 - x0), Math.max(4, z1 - z0)];
  };

  const sceneUniforms = (P: Prog, frame: number) => {
    const s = scene as Scene;
    activate(P.p);
    bind(P, 'uData', 0, data);
    bind(P, 'uProf', 1, profiles, gl.TEXTURE_2D_ARRAY);
    bind(P, 'uDecal', 2, decals, gl.TEXTURE_2D_ARRAY);
    bind(P, 'uEnv', 3, env.tex);
    bind(P, 'uTable', 4, table.tex);
    bind(P, 'uLight', 5, L.show.tex);
    bind(P, 'uAmb', 6, L.ambShow.tex);
    bind(P, 'uGobo', 7, goboTex);
    const f = (n: string, v: number) => gl.uniform1f(P.at(n), v);
    const v3 = (n: string, v: V3) => gl.uniform3f(P.at(n), v[0], v[1], v[2]);
    gl.uniform1i(P.at('uObjs'), Math.min(LAYERS, s.props.length));
    gl.uniform1i(P.at('uSteps'), soft ? 170 : 260);
    gl.uniform1i(P.at('uBounces'), s.bounces);
    f('uFrame', frame);
    f('uClock', s.clock);
    f('uEnvPow', s.studio.power);
    f('uEnvLod', s.studio.blur);
    f('uEdge', s.wall.on ? s.wall.z : s.table.edge);
    f('uWall', s.wall.z);
    f('uWallOn', s.wall.on ? 1 : 0);
    v3('uWallColor', s.wall.color);
    f('uTableOn', s.table.on ? 1 : 0);
    f('uGloss', s.table.gloss);
    f('uTableRough', s.table.rough);
    f('uBump', s.table.bump);
    f('uTableSize', s.table.size);
    v3('uSunDir', sun.dir);
    v3('uSunU', sun.u);
    v3('uSunV', sun.v);
    v3('uSunE', s.sun.color);
    f('uSunDist', s.sun.dist);
    f('uSunSize', Math.tan(s.sun.size * RAD));
    f('uGoboOn', goboKey ? 1 : 0);
    f('uGoboSize', s.sun.goboSize);
    v3('uFloorAvg', floorAvg);
    gl.uniform4f(P.at('uMapBox'), ...box);
  };

  /** 桌上的光再累加一次 */
  const moreLight = () => {
    const s = scene as Scene;
    if (!s.table.on && !s.wall.on) return;
    const n = lightCount++;
    const mix = 1 / (n + 1);
    const lit = Math.max(...s.sun.color) > 0;
    /* 沒被擋住的光 */
    into(L.now);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (lit) {
      let P = prog('direct', G.DIRECT);
      sceneUniforms(P, n);
      gl.uniform2f(P.at('uRes'), MAP, MAP);
      full();
      if (s.props.length) {
        P = prog('photon', G.PHOTON);
        sceneUniforms(P, n);
        gl.bindFramebuffer(gl.FRAMEBUFFER, L.rays.fb);
        gl.viewport(0, 0, RAYS, RAYS);
        gl.uniform2f(P.at('uRes'), RAYS, RAYS);
        casts.slice(0, LAYERS).forEach((c, i) => {
          gl.uniform4f(P.at(`uCast[${i}]`), ...c);
          gl.uniform4f(P.at(`uCastU[${i}]`), castDepth[i], 0, 0, 0);
        });
        full();
        P = prog('splat', G.SPLAT_FRAG, G.SPLAT_VERT);
        activate(P.p);
        into(L.now);
        bind(P, 'uPos', 0, L.rays.pos);
        bind(P, 'uCol', 1, L.rays.col);
        gl.uniform1f(P.at('uDot'), soft ? 2 : 2.4);
        gl.uniform1f(P.at('uTexel'), ((box[2] / MAP) * box[3]) / MAP);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArrays(gl.POINTS, 0, RAYS * RAYS);
        gl.disable(gl.BLEND);
      }
    }
    let P = prog('blend', G.BLEND);
    activate(P.p);
    into(L.sum[1]);
    bind(P, 'uPrev', 0, L.sum[0].tex);
    bind(P, 'uNow', 1, L.now.tex);
    gl.uniform1f(P.at('uMix'), mix);
    full();
    L.sum.reverse();
    P = prog('ambient', G.AMBIENT);
    sceneUniforms(P, n);
    into(L.amb[1]);
    bind(P, 'uPrev', 8, L.amb[0].tex);
    gl.uniform2f(P.at('uRes'), LOW, LOW);
    gl.uniform1f(P.at('uMix'), mix);
    full();
    L.amb.reverse();
    P = prog('smooth', G.SMOOTH);
    activate(P.p);
    into(L.show);
    bind(P, 'uNow', 0, L.sum[0].tex);
    gl.uniform1f(P.at('uWide'), Math.max(soft ? 0.7 : 0.55, 2.4 / Math.sqrt(n + 1)));
    full();
    into(L.ambShow);
    bind(P, 'uNow', 0, L.amb[0].tex);
    gl.uniform1f(P.at('uWide'), Math.max(1.5, 6 / Math.sqrt(n + 1)));
    full();
  };

  /* ---------- 鏡頭 ---------- */
  interface Film {
    w: number;
    h: number;
    sum: [Target, Target];
    show: Target;
    n: number;
  }
  const film = (w: number, h: number): Film => ({
    w,
    h,
    sum: [target(w, h), target(w, h)],
    show: target(w, h, gl.RGBA16F, { filter: gl.LINEAR, mips: true }),
    n: 0,
  });
  const drop = (f: Film | null) => {
    if (f) free(f.sum[0], f.sum[1], f.show);
  };
  let main: Film | null = null;
  let size: [number, number] = [2, 2];
  const halton = (i: number, b: number) => {
    let f = 1;
    let r = 0;
    for (let k = i; k > 0; k = Math.floor(k / b)) {
      f /= b;
      r += f * (k % b);
    }
    return r;
  };
  const expose = (f: Film, cam: Cam, alpha: number, rows?: [number, number]) => {
    const P = prog('camera', G.CAMERA);
    sceneUniforms(P, f.n);
    into(f.sum[1]);
    bind(P, 'uPrev', 8, f.sum[0].tex);
    const e = eyeOf(cam, f.w / f.h);
    const v3 = (n: string, v: V3) => gl.uniform3f(P.at(n), v[0], v[1], v[2]);
    v3('uEye', e.pos);
    v3('uFwd', e.fwd);
    v3('uRight', e.right);
    v3('uUp', e.up);
    gl.uniform2f(P.at('uTan'), ...e.tan);
    gl.uniform2f(P.at('uRes'), f.w, f.h);
    gl.uniform2f(P.at('uJit'), halton(f.n + 1, 2) - 0.5, halton(f.n + 1, 3) - 0.5);
    gl.uniform1f(P.at('uLens'), cam.lens);
    gl.uniform1f(P.at('uFocus'), cam.focus || cam.dist);
    /* 後面的比較重：一開始桌上的光還有雜點 */
    gl.uniform1f(P.at('uMix'), 2 / (f.n + 2));
    gl.uniform1f(P.at('uAlphaMode'), alpha);
    gl.uniform1f(P.at('uPix'), (2 * e.tan[1]) / f.h);
    if (rows) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, rows[0], f.w, rows[1] - rows[0]);
    }
    full();
    gl.disable(gl.SCISSOR_TEST);
    if (!rows || rows[1] >= f.h) {
      f.sum.reverse();
      f.n++;
    }
  };
  const develop = (f: Film, w: number, h: number, alpha: number) => {
    const s = scene as Scene;
    let P = prog('blend', G.BLEND);
    activate(P.p);
    into(f.show);
    bind(P, 'uPrev', 0, f.sum[0].tex);
    bind(P, 'uNow', 1, f.sum[0].tex);
    gl.uniform1f(P.at('uMix'), 1);
    full();
    mipmap(f.show.tex);
    P = prog('finish', G.FINISH);
    activate(P.p);
    into(null, w, h);
    bind(P, 'uImg', 0, f.show.tex);
    gl.uniform2f(P.at('uRes'), w, h);
    gl.uniform1f(P.at('uExpo'), s.lens.exposure);
    gl.uniform1f(P.at('uBloom'), s.lens.bloom);
    gl.uniform1f(P.at('uVig'), s.lens.vignette);
    gl.uniform1f(P.at('uSat'), s.lens.saturation);
    gl.uniform1f(P.at('uCon'), s.lens.contrast);
    gl.uniform1f(P.at('uAlpha'), alpha ? 1 : 0);
    full();
  };
  /** 這一張畫到第幾列、每毫秒畫幾個像素 */
  let row = 0;
  let speed = soft ? 200 : 6000;
  let lightFor = -1;
  let lightMs = 0;
  const one = new Uint8Array(4);
  const again = () => {
    if (main) main.n = 0;
    row = 0;
    lightFor = -1;
  };
  const rest = () => new Promise<void>((ok) => setTimeout(ok, 0));

  return {
    canvas,
    soft,
    ready: () =>
      !later ||
      gl.isContextLost() ||
      [...started.values()].every((v) => gl.getProgramParameter(v.p, later.COMPLETION_STATUS_KHR)),
    get samples() {
      return main?.n ?? 0;
    },
    setBackdrop(image, key) {
      if (key === artKey) return;
      artKey = key;
      art = picture(art, image);
      if (scene) bakeStudio(scene);
    },
    setGobo(image, key) {
      if (key === goboKey) return;
      goboKey = image ? key : '';
      if (image) goboTex = picture(goboTex, image);
      lightCount = 0;
    },
    setDecal(layer, image) {
      gl.activeTexture(gl.TEXTURE15);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, decals);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const source = image ?? new ImageData(DECAL.w, DECAL.h);
      gl.texSubImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        0,
        0,
        layer,
        DECAL.w,
        DECAL.h,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source,
      );
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      lightCount = 0;
      again();
    },
    setScene(s) {
      scene = s;
      s.props.slice(0, LAYERS).forEach((p, i) => {
        bakeProfile(i, p);
      });
      pack(s);
      bakeStudio(s);
      bakeTable(s);
      aimLight(s);
      const key = JSON.stringify([
        s.props.map((p) => [p.pos, p.rot, p.rows, p.paths, p.depths]),
        s.items,
        s.sun,
        s.wall,
        s.table.on,
        s.table.edge,
        s.studio.power,
        s.clock,
        s.bounces,
        artKey,
        goboKey,
      ]);
      if (key !== lightKey) {
        lightKey = key;
        /* 會動的時候沿用上一格的光，雜點才不會一直跳 */
        lightCount = s.moving ? Math.min(lightCount, 5) : 0;
      }
      const e = s.studio.power;
      const k = Math.max(0, sun.dir[1]);
      floorAvg = tableAvg.map((c, i) => c * (topLight[i] * e + s.sun.color[i] * k * 0.8)) as V3;
      again();
    },
    resize(w, h) {
      const next: [number, number] = [Math.max(2, Math.round(w)), Math.max(2, Math.round(h))];
      if (next[0] === size[0] && next[1] === size[1] && main) return;
      size = next;
      canvas.width = next[0];
      canvas.height = next[1];
      drop(main);
      main = film(next[0], next[1]);
      again();
    },
    restart: again,
    cost: (w, h) => (w * h) / speed + lightMs,
    work(cam, budget) {
      if (!scene || !main || gl.isContextLost()) return false;
      const t0 = performance.now();
      const wait = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
        return performance.now();
      };
      if (lightCount < 400 && lightFor !== main.n) {
        lightFor = main.n;
        const a = performance.now();
        moreLight();
        lightMs = wait() - a;
        if (lightMs > budget) return false;
      }
      while (performance.now() - t0 < budget) {
        const rows = Math.max(4, Math.min(main.h - row, Math.floor((speed * budget) / main.w)));
        const a = performance.now();
        const n = main.n;
        expose(main, cam, 0, [row, Math.min(main.h, row + rows)]);
        const ms = Math.max(0.2, wait() - a);
        speed += ((rows * main.w) / ms - speed) * 0.5;
        row += rows;
        if (main.n !== n) {
          row = 0;
          lightFor = -1;
          develop(main, main.w, main.h, 0);
          return true;
        }
      }
      return false;
    },
    async shoot(ctx, w, h, cam, o) {
      if (!scene) return;
      const alpha = o.alpha ?? 0;
      const f = film(w, h);
      const before: [number, number] = [canvas.width, canvas.height];
      canvas.width = Math.max(canvas.width, w);
      canvas.height = Math.max(canvas.height, h);
      const budget = soft ? 120000 : 700000;
      const band = Math.max(8, Math.ceil(budget / w));
      const px = one;
      try {
        const warm = Math.min(o.samples, 96);
        /* 先把桌上的光算乾淨，再拍 */
        for (let i = lightCount; i < warm; i++) {
          o.signal?.throwIfAborted();
          moreLight();
          if (i % 4 === 3) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            o.onProgress?.((0.35 * i) / warm);
            await rest();
          }
        }
        for (let i = 0; i < o.samples; i++) {
          for (let y = 0; y < h; y += band) {
            o.signal?.throwIfAborted();
            expose(f, cam, alpha, [y, Math.min(h, y + band)]);
            if (h > band) {
              gl.flush();
              await rest();
            }
          }
          if (lightCount < 400 && i % 2) moreLight();
          if (i % 6 === 5) {
            /* 等顯示卡畫完，才不會一次塞太多 */
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            o.onProgress?.(0.35 + (0.65 * i) / o.samples);
            await rest();
          }
        }
        develop(f, w, h, alpha);
        ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
      } finally {
        drop(f);
        canvas.width = before[0];
        canvas.height = before[1];
        again();
      }
    },
    touch(x, y, cam) {
      const s = scene;
      if (!s) return { prop: -1, floor: null };
      const e = eyeOf(cam, size[0] / size[1]);
      const d = unit(
        add(
          e.fwd,
          add(scale(e.right, (x * 2 - 1) * e.tan[0]), scale(e.up, (1 - y * 2) * e.tan[1])),
        ),
      );
      let best = 1e9;
      let prop = -1;
      s.props.forEach((p, i) => {
        const q = inverse(p.rot);
        const a = sub(rotate(q, sub(e.pos, p.pos)), [0, p.middle, 0]);
        const r = rotate(q, d);
        let near = -1e9;
        let far = 1e9;
        for (let k = 0; k < 3; k++) {
          const m = 1 / (r[k] || 1e-9);
          const t1 = (-a[k] - Math.sign(m) * p.half[k]) * m;
          const t2 = (-a[k] + Math.sign(m) * p.half[k]) * m;
          near = Math.max(near, t1);
          far = Math.min(far, t2);
        }
        if (far > Math.max(near, 0) && near < best) {
          best = near;
          prop = i;
        }
      });
      const t = d[1] < -1e-4 ? -e.pos[1] / d[1] : -1;
      return { prop, floor: t > 0 ? add(e.pos, scale(d, t)) : null };
    },
    dispose() {
      drop(main);
      main = null;
      free(env, table, L.now, ...L.sum, L.show, ...L.amb, L.ambShow);
      for (const t of [data, profiles, paths, decals, art, goboTex, L.rays.pos, L.rays.col])
        gl.deleteTexture(t);
      gl.deleteFramebuffer(L.rays.fb);
      gl.deleteFramebuffer(profileFb);
      for (const p of made.values()) gl.deleteProgram(p.p);
      made.clear();
      gl.deleteVertexArray(vao);
    },
  };
}
