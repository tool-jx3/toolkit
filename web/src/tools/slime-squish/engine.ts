/**
 * 畫史萊姆：原生 WebGL2。先畫裡面與後面的東西，再畫身體的背面（量厚度），最後畫正面，讓光穿過去。
 * `slimeEngine` 是自給自足的函式，匯出時用 `toString()` 放進玩家的 HTML；裡面不可以用到函式外面的東西（型別除外）。
 */
import type { FaceKit, Mood } from './face';
import type { V3 } from './jelly';
import type { Camera, LightKind, Shot, SlimeLook } from './look';
import type { Shaders } from './shaders';
import type { Body, Mesh, Part, ShapeKit } from './shapes';

export type PaintTarget = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface SlimeEngine {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  /** 換造型、顏色；造型一樣時不用重切三角形 */
  setLook(look: SlimeLook, body: Body, mesh: Mesh): void;
  /** 肚子裡放自己的圖 */
  setPicture(source: TexImageSource | null, width: number, height: number): void;
  resize(width: number, height: number): void;
  render(shot: Shot): void;
  /** 畫到 2D 畫布（先畫大一點再縮小，邊緣比較順） */
  shoot(ctx: PaintTarget, width: number, height: number, shot: Shot, sharp?: number): void;
  /** 畫面上的點（0～1，左上角是 0,0）射出去的線 */
  ray(x: number, y: number, cam: Camera, aspect: number): { from: V3; dir: V3 };
  /** 空間中的點在畫面上的哪裡（0～1）；z 是離鏡頭多遠 */
  project(p: V3, cam: Camera, aspect: number): V3;
  dispose(): void;
}

export function slimeEngine(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  shapes: ShapeKit,
  faces: FaceKit,
  code: Shaders,
): SlimeEngine {
  const found = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
  }) as WebGL2RenderingContext | null;
  if (!found) throw new Error('webgl2');
  const gl = found;
  /** 取個別的名字：檢查工具會把 use 開頭的當成 React 的 hook */
  const activate = gl.useProgram.bind(gl);
  const NEAR = 1;
  const FAR = 40;
  const FOV = Math.tan((14 * Math.PI) / 180);
  const TOP = 160;
  const { max, min, sin, cos, PI, hypot } = Math;

  /* ---------- 小工具 ---------- */
  const rgb = (hex: string): V3 => {
    const n = Number.parseInt(hex.slice(1, 7), 16) || 0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  const linear = (hex: string): V3 => rgb(hex).map((c) => c ** 2.2) as V3;
  const cross = (a: V3, b: V3): V3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const unit = (a: V3): V3 => {
    const l = hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const times = (a: number[], b: number[]) => {
    const r = new Array<number>(16).fill(0);
    for (let c = 0; c < 4; c++)
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 4; k++) r[c * 4 + i] += a[k * 4 + i] * b[c * 4 + k];
    return r;
  };

  interface Program {
    p: WebGLProgram;
    at: (name: string) => WebGLUniformLocation | null;
  }
  const programs = new Map<string, Program>();
  const compile = (name: string, vs: string, fs: string): Program => {
    const old = programs.get(name);
    if (old) return old;
    const p = gl.createProgram() as WebGLProgram;
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
    const seen = new Map<string, WebGLUniformLocation | null>();
    const made: Program = {
      p,
      at: (n) => {
        if (!seen.has(n)) seen.set(n, gl.getUniformLocation(p, n));
        return seen.get(n) ?? null;
      },
    };
    programs.set(name, made);
    return made;
  };

  interface Shape {
    vao: WebGLVertexArrayObject;
    count: number;
    buffers: WebGLBuffer[];
  }
  const upload = (m: Mesh): Shape => {
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    const buffers = [m.pos, m.nor].map((data, i) => {
      const b = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
      return b;
    });
    const e = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: m.idx.length, buffers: [...buffers, e] };
  };
  const drop = (s: Shape | null) => {
    if (!s) return;
    gl.deleteVertexArray(s.vao);
    for (const b of s.buffers) gl.deleteBuffer(b);
  };
  const texture = (w: number, h: number, kind: 'color' | 'depth' | 'lattice') => {
    const t = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, t);
    const f = kind === 'color' ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (kind === 'color') gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    else if (kind === 'depth') gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
    else gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h);
    return t;
  };
  interface Target {
    fbo: WebGLFramebuffer;
    color: WebGLTexture;
    depth: WebGLTexture;
  }
  const target = (w: number, h: number): Target => {
    const color = texture(w, h, 'color');
    const depth = texture(w, h, 'depth');
    const fbo = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, color, depth };
  };
  const dropTarget = (t: Target | null) => {
    if (!t) return;
    gl.deleteFramebuffer(t.fbo);
    gl.deleteTexture(t.color);
    gl.deleteTexture(t.depth);
  };

  /* ---------- 東西 ---------- */
  let look: SlimeLook | null = null;
  let body: Body | null = null;
  let coreKey = '';
  let hatKey = '';
  let faceKey = '';
  let skin: Mesh | null = null;
  let bodyShape: Shape | null = null;
  let wire: { vao: WebGLVertexArrayObject; count: number; buffer: WebGLBuffer } | null = null;
  type Drawn = { shape: Shape; part: Part };
  let coreParts: Drawn[] = [];
  let hatParts: Drawn[] = [];
  let lat: { tex: WebGLTexture; size: string } | null = null;
  let inner: Target | null = null;
  let back: Target | null = null;
  const top = target(TOP, TOP);
  let size = [0, 0];
  let picture: { tex: WebGLTexture; aspect: number } | null = null;
  const faceTex = new Map<Mood, WebGLTexture>();
  const quad = upload({
    pos: new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
    nor: new Float32Array([0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0]),
    idx: new Uint32Array([0, 1, 2, 0, 2, 3]),
  });
  const bubbleVao = gl.createVertexArray() as WebGLVertexArrayObject;
  const bubbleBuf = gl.createBuffer() as WebGLBuffer;
  gl.bindVertexArray(bubbleVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, bubbleBuf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const setWire = () => {
    if (wire || !skin || !bodyShape) return;
    const seen = new Set<number>();
    const lines: number[] = [];
    const n = skin.pos.length / 3;
    for (let i = 0; i < skin.idx.length; i += 3)
      for (let a = 0; a < 3; a++) {
        const p = skin.idx[i + a];
        const q = skin.idx[i + ((a + 1) % 3)];
        const key = min(p, q) * n + max(p, q);
        if (seen.has(key)) continue;
        seen.add(key);
        lines.push(p, q);
      }
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    for (let i = 0; i < 2; i++) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bodyShape.buffers[i]);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
    }
    const buffer = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint32Array.from(lines), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    wire = { vao, count: lines.length, buffer };
  };
  const dropWire = () => {
    if (!wire) return;
    gl.deleteVertexArray(wire.vao);
    gl.deleteBuffer(wire.buffer);
    wire = null;
  };
  const setLook = (next: SlimeLook, b: Body, m: Mesh) => {
    look = next;
    body = b;
    if (m !== skin) {
      skin = m;
      drop(bodyShape);
      dropWire();
      bodyShape = upload(skin);
    }
    if (next.core !== coreKey) {
      coreKey = next.core;
      for (const p of coreParts) drop(p.shape);
      coreParts = shapes.core(next.core).map((part) => ({ part, shape: upload(part) }));
    }
    if (next.hat !== hatKey) {
      hatKey = next.hat;
      for (const p of hatParts) drop(p.shape);
      hatParts = shapes.hat(next.hat).map((part) => ({ part, shape: upload(part) }));
    }
    const f = JSON.stringify(next.face);
    if (f !== faceKey) {
      faceKey = f;
      for (const t of faceTex.values()) gl.deleteTexture(t);
      faceTex.clear();
    }
  };
  const image = (source: TexImageSource) => {
    const t = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const faceOf = (mood: Mood): WebGLTexture | null => {
    if (!look) return null;
    const old = faceTex.get(mood);
    if (old) return old;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    faces.draw(ctx, 512, look.face, mood);
    /* 貼圖的 y 往上 */
    const flip = document.createElement('canvas');
    flip.width = 512;
    flip.height = 512;
    const f = flip.getContext('2d');
    f?.setTransform(1, 0, 0, -1, 0, 512);
    f?.drawImage(c, 0, 0);
    const t = image(flip);
    faceTex.set(mood, t);
    return t;
  };

  /* ---------- 鏡頭 ---------- */
  const eyeOf = (cam: Camera, aspect: number) => {
    const b = body as Body;
    const worn = look && look.hat !== 'none' ? b.hat.size * (look.hatSize / 100) * 0.62 : 0;
    const tall = max(b.hi[1], b.hat.at[1] + worn);
    const wide = max(b.hi[0], b.hi[2]) * 2;
    /* 上面留一點給頭上的東西與彈起來的空間 */
    const need = max(tall * 1.42, (wide * 1.34) / aspect, wide * 0.9);
    const dist = need / (2 * FOV) / cam.zoom + wide * 0.3;
    const a = (cam.yaw * PI) / 180;
    const p = (cam.pitch * PI) / 180;
    const move = cam.slide ?? 0;
    const to: V3 = [cos(a) * move, tall * 0.52 + (cam.lift ?? 0), -sin(a) * move];
    const out: V3 = [sin(a) * cos(p), sin(p), cos(a) * cos(p)];
    const eye = to.map((v, i) => v + out[i] * dist) as V3;
    const right = unit([cos(a), 0, -sin(a)]);
    return { eye, out, right, up: cross(out, right) };
  };
  const matrices = (cam: Camera, aspect: number) => {
    const { eye, out, right, up } = eyeOf(cam, aspect);
    const view = [
      right[0],
      up[0],
      out[0],
      0,
      right[1],
      up[1],
      out[1],
      0,
      right[2],
      up[2],
      out[2],
      0,
      -dot(right, eye),
      -dot(up, eye),
      -dot(out, eye),
      1,
    ];
    const f = 1 / FOV;
    const proj = [
      f / aspect,
      0,
      0,
      0,
      0,
      f,
      0,
      0,
      0,
      0,
      (FAR + NEAR) / (NEAR - FAR),
      -1,
      0,
      0,
      (2 * FAR * NEAR) / (NEAR - FAR),
      0,
    ];
    return { eye, view, cam: times(proj, view) };
  };
  const ray: SlimeEngine['ray'] = (x, y, cam, aspect) => {
    const { eye, out, right, up } = eyeOf(cam, aspect);
    const a = (x * 2 - 1) * FOV * aspect;
    const b = (1 - y * 2) * FOV;
    return { from: eye, dir: unit([0, 1, 2].map((i) => right[i] * a + up[i] * b - out[i]) as V3) };
  };
  const project: SlimeEngine['project'] = (p, cam, aspect) => {
    const { eye, out, right, up } = eyeOf(cam, aspect);
    const d = p.map((v, i) => v - eye[i]) as V3;
    const z = -dot(d, out);
    return [0.5 + dot(d, right) / (z * FOV * aspect) / 2, 0.5 - dot(d, up) / (z * FOV) / 2, z];
  };

  /** 主燈的顏色、方向，補光，天，地 */
  const LIGHTS: Record<LightKind, [V3, V3, V3, V3, V3]> = {
    studio: [
      [1, 0.98, 0.95],
      [-0.5, 0.78, 0.62],
      [0.9, 0.95, 1],
      [0.86, 0.9, 0.96],
      [0.5, 0.48, 0.5],
    ],
    warm: [
      [1.12, 0.92, 0.7],
      [0.55, 0.66, 0.62],
      [1, 0.8, 0.6],
      [0.92, 0.78, 0.62],
      [0.52, 0.38, 0.3],
    ],
    cool: [
      [0.8, 0.94, 1.12],
      [-0.55, 0.72, 0.58],
      [0.6, 0.8, 1.1],
      [0.62, 0.78, 1],
      [0.3, 0.38, 0.54],
    ],
    torch: [
      [1.35, 0.78, 0.38],
      [0.72, 0.36, 0.6],
      [0.5, 0.24, 0.12],
      [0.24, 0.17, 0.18],
      [0.3, 0.15, 0.08],
    ],
    moon: [
      [0.62, 0.76, 1.12],
      [-0.62, 0.8, 0.1],
      [0.24, 0.34, 0.62],
      [0.24, 0.32, 0.56],
      [0.1, 0.13, 0.26],
    ],
    magic: [
      [1, 0.64, 1.16],
      [-0.6, 0.6, 0.55],
      [0.3, 1, 1.1],
      [0.5, 0.42, 0.86],
      [0.2, 0.42, 0.56],
    ],
    sunset: [
      [1.24, 0.72, 0.44],
      [-0.82, 0.32, 0.46],
      [0.6, 0.4, 0.8],
      [0.74, 0.52, 0.62],
      [0.42, 0.26, 0.36],
    ],
  };
  const light = (p: Program, kind: LightKind) => {
    const [key, dir, fill, sky, ground] = LIGHTS[kind] ?? LIGHTS.studio;
    gl.uniform3fv(p.at('uKey'), key);
    gl.uniform3fv(p.at('uKeyDir'), unit(dir));
    gl.uniform3fv(p.at('uFill'), fill);
    gl.uniform3fv(p.at('uSky'), sky);
    gl.uniform3fv(p.at('uGround'), ground);
  };
  const bind = (p: Program, unitNo: number, name: string, tex: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unitNo);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(p.at(name), unitNo);
  };
  const lattice = (p: Program, s: Shot) => {
    const { size: n, origin, step } = s.lattice;
    bind(p, 5, 'uLat', lat?.tex ?? null);
    gl.uniform3i(p.at('uDim'), n[0], n[1], n[2]);
    gl.uniform3fv(p.at('uOrg'), origin);
    gl.uniform1f(p.at('uStep'), step);
  };
  const paint = (s: Shape) => {
    gl.bindVertexArray(s.vao);
    gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_INT, 0);
  };
  const model = (at: V3, turn: number[], k: number) => [
    turn[0] * k,
    turn[1] * k,
    turn[2] * k,
    0,
    turn[3] * k,
    turn[4] * k,
    turn[5] * k,
    0,
    turn[6] * k,
    turn[7] * k,
    turn[8] * k,
    0,
    at[0],
    at[1],
    at[2],
    1,
  ];

  const resize = (w: number, h: number) => {
    const a = max(1, Math.round(w));
    const b = max(1, Math.round(h));
    if (size[0] === a && size[1] === b) return;
    size = [a, b];
    canvas.width = a;
    canvas.height = b;
    dropTarget(inner);
    dropTarget(back);
    inner = target(a, b);
    back = target(a, b);
  };

  const render = (s: Shot) => {
    if (!look || !body || !bodyShape || !inner || !back) return;
    const l = look;
    const b = body;
    const [w, h] = size;
    const m = matrices(s.cam, w / h);
    const skinOn = s.view === 'skin';
    const tone = linear(l.colorA);
    const clear = skinOn ? l.clear / 100 : 0;
    /* 格點 */
    const dim = s.lattice.size;
    const key = dim.join();
    if (!lat || lat.size !== key) {
      if (lat) gl.deleteTexture(lat.tex);
      lat = { tex: texture(dim[0] * dim[1], dim[2], 'lattice'), size: key };
    }
    gl.bindTexture(gl.TEXTURE_2D, lat.tex);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      dim[0] * dim[1],
      dim[2],
      gl.RGBA,
      gl.FLOAT,
      s.lattice.data,
    );

    const deform = (p: Program, cam: number[]) => {
      activate(p.p);
      lattice(p, s);
      gl.uniformMatrix4fv(p.at('uCam'), false, cam);
    };
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);

    /* 影子：從正上方看 */
    const reach = max(b.hi[0], b.hi[2]) * 2 + 0.4;
    if (l.shadow > 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, top.fbo);
      gl.viewport(0, 0, TOP, TOP);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      const p = compile('top', code.BODY_VS, code.TOP_FS);
      const k = 1 / reach;
      deform(p, [k, 0, 0, 0, 0, 0, 0, 0, 0, k, 0, 0, 0, 0, 0, 1]);
      paint(bodyShape);
      gl.blendEquation(gl.FUNC_ADD);
      gl.disable(gl.BLEND);
    }
    gl.enable(gl.DEPTH_TEST);

    const scenery = () => {
      gl.depthMask(false);
      if (l.backdrop !== 'none') {
        const p = compile('backdrop', code.QUAD_VS, code.BACKDROP_FS);
        activate(p.p);
        gl.uniform3fv(p.at('uA'), rgb(l.backA));
        gl.uniform3fv(p.at('uB'), rgb(l.backdrop === 'fade' ? l.backB : l.backA));
        paint(quad);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (l.shadow > 0) {
        const p = compile('floor', code.FLOOR_VS, code.FLOOR_FS);
        activate(p.p);
        gl.uniformMatrix4fv(p.at('uCam'), false, m.cam);
        gl.uniform1f(p.at('uWide'), reach);
        gl.uniform1f(p.at('uK'), (l.shadow / 100) * 0.95);
        gl.uniform1f(p.at('uClear'), clear);
        gl.uniform3fv(p.at('uTint'), skinOn ? tone : [0.1, 0.1, 0.1]);
        bind(p, 0, 'uTop', top.color);
        paint(quad);
      }
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    };
    const things = (
      list: Drawn[],
      at: V3,
      turn: number[],
      k: number,
      color: string,
      flat: boolean,
    ) => {
      if (!list.length) return;
      const p = compile('item', code.ITEM_VS, code.ITEM_FS);
      activate(p.p);
      gl.uniformMatrix4fv(p.at('uCam'), false, m.cam);
      gl.uniformMatrix4fv(p.at('uModel'), false, model(at, turn, k));
      gl.uniform3fv(p.at('uEye'), m.eye);
      gl.uniform1f(p.at('uFlat'), flat ? 1 : 0);
      light(p, l.light);
      for (const { part, shape } of list) {
        gl.uniform3fv(p.at('uColor'), linear(part.tint ? color : part.color));
        gl.uniform1f(p.at('uMetal'), part.metal);
        gl.uniform1f(p.at('uGlow'), part.glow);
        paint(shape);
      }
    };
    const hat = () =>
      skinOn &&
      things(hatParts, s.hat.at, s.hat.turn, b.hat.size * (l.hatSize / 100), l.hatColor, false);

    /* 裡面與後面 */
    gl.bindFramebuffer(gl.FRAMEBUFFER, inner.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (clear > 0) {
      scenery();
      hat();
      const k = b.core.size * (l.coreSize / 100) * 0.62;
      things(
        coreParts,
        s.core.at,
        s.core.turn,
        k,
        l.coreColor,
        l.core === 'gem' || l.core === 'd20',
      );
      if (l.core === 'picture' && picture) {
        const p = compile('card', code.CARD_VS, code.CARD_FS);
        activate(p.p);
        const a = picture.aspect;
        const wide = a > 1 ? 1 : a;
        const tall = a > 1 ? 1 / a : 1;
        const t = s.core.turn;
        gl.uniformMatrix4fv(p.at('uCam'), false, m.cam);
        gl.uniformMatrix4fv(
          p.at('uModel'),
          false,
          model(
            s.core.at,
            [
              t[0] * wide,
              t[1] * wide,
              t[2] * wide,
              t[3] * tall,
              t[4] * tall,
              t[5] * tall,
              t[6],
              t[7],
              t[8],
            ],
            k * 1.25,
          ),
        );
        bind(p, 0, 'uTex', picture.tex);
        gl.enable(gl.BLEND);
        paint(quad);
        gl.disable(gl.BLEND);
      }
      {
        const list = s.bubbles;
        if (list?.length) {
          const p = compile('bubble', code.BUBBLE_VS, code.BUBBLE_FS);
          activate(p.p);
          gl.uniformMatrix4fv(p.at('uCam'), false, m.cam);
          gl.uniform1f(p.at('uScale'), h / FOV);
          gl.bindVertexArray(bubbleVao);
          gl.bindBuffer(gl.ARRAY_BUFFER, bubbleBuf);
          gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArrays(gl.POINTS, 0, list.length / 4);
          gl.disable(gl.BLEND);
        }
      }
    }

    /* 背面：最遠的那一層 */
    gl.bindFramebuffer(gl.FRAMEBUFFER, back.fbo);
    gl.clearDepth(0);
    gl.depthFunc(gl.GREATER);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    deform(compile('back', code.BODY_VS, code.BACK_FS), m.cam);
    paint(bodyShape);

    /* 正面 */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clearDepth(1);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    scenery();
    hat();
    const p = compile('body', code.BODY_VS, code.BODY_FS);
    deform(p, m.cam);
    light(p, l.light);
    gl.uniformMatrix4fv(p.at('uView'), false, m.view);
    gl.uniform3fv(p.at('uEye'), m.eye);
    gl.uniform2f(p.at('uSize'), w, h);
    gl.uniform2f(p.at('uZ'), NEAR, FAR);
    gl.uniform3fv(
      p.at('uA'),
      skinOn ? tone : s.view === 'mesh' ? [0.05, 0.07, 0.1] : [0.5, 0.5, 0.52],
    );
    gl.uniform3fv(p.at('uB'), linear(l.colorB));
    gl.uniform1i(
      p.at('uPattern'),
      skinOn
        ? ['plain', 'fade', 'drip', 'swirl', 'spots', 'stripes', 'core'].indexOf(l.pattern)
        : 0,
    );
    const shiny = skinOn ? l.gloss / 100 : 0.3;
    gl.uniform1f(p.at('uAmount'), l.amount / 100);
    gl.uniform1f(p.at('uTall'), b.hi[1]);
    gl.uniform1f(p.at('uClear'), clear);
    gl.uniform1f(p.at('uGloss'), shiny);
    gl.uniform1f(p.at('uMetal'), skinOn ? l.metal / 100 : 0);
    gl.uniform1f(p.at('uPearl'), skinOn ? l.pearl / 100 : 0);
    gl.uniform1f(p.at('uGlow'), skinOn ? l.glow / 100 : 0);
    gl.uniform1f(p.at('uSparkle'), skinOn ? l.sparkle / 100 : 0);
    gl.uniform1f(p.at('uClock'), s.twinkle);
    gl.uniform3fv(p.at('uGlowAt'), s.core.at);
    gl.uniform3fv(p.at('uGlowColor'), linear(l.coreColor));
    gl.uniform1f(p.at('uGlowK'), skinOn && l.core === 'glow' ? 1 : 0);
    const f = l.face;
    const faceSize = b.face.size * 0.76 * (0.4 + f.size / 83);
    const see = skinOn && b.face.size > 0;
    gl.uniform1f(p.at('uSeeFace'), see ? 1 : 0);
    gl.uniform4f(p.at('uFace'), 0, b.face.y + ((f.height - 50) / 100) * b.hi[1] * 0.7, faceSize, 0);
    gl.uniform2f(p.at('uGaze'), s.gaze[0], s.gaze[1]);
    bind(p, 0, 'uInner', inner.color);
    bind(p, 1, 'uInnerZ', inner.depth);
    bind(p, 2, 'uBackZ', back.depth);
    /* 先準備貼圖再綁：上傳會動到目前的那一格 */
    gl.activeTexture(gl.TEXTURE3);
    bind(p, 3, 'uFaceTex', see ? faceOf(s.mood) : null);
    gl.enable(gl.CULL_FACE);
    paint(bodyShape);
    gl.disable(gl.CULL_FACE);
    if (s.view === 'mesh') {
      setWire();
      if (wire) {
        const q = compile('wire', code.BODY_VS, code.WIRE_FS);
        deform(q, m.cam);
        gl.uniform3f(q.at('uColor'), 0.35, 0.95, 0.75);
        gl.depthFunc(gl.LEQUAL);
        gl.depthRange(0, 0.9995);
        gl.bindVertexArray(wire.vao);
        gl.drawElements(gl.LINES, wire.count, gl.UNSIGNED_INT, 0);
        gl.depthRange(0, 1);
      }
    }
    gl.bindVertexArray(null);
  };

  return {
    canvas,
    setLook,
    setPicture(source, w, h) {
      if (picture) gl.deleteTexture(picture.tex);
      picture = source ? { tex: image(source), aspect: w / max(1, h) } : null;
    },
    resize,
    render,
    shoot(ctx, w, h, shot, sharp = 2) {
      const k = min(sharp, 4096 / max(w, h));
      resize(w * k, h * k);
      render(shot);
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, 0, 0, w, h);
    },
    ray,
    project,
    dispose() {
      drop(bodyShape);
      dropWire();
      for (const p of [...coreParts, ...hatParts]) drop(p.shape);
      drop(quad);
      dropTarget(inner);
      dropTarget(back);
      dropTarget(top);
      if (lat) gl.deleteTexture(lat.tex);
      if (picture) gl.deleteTexture(picture.tex);
      for (const t of faceTex.values()) gl.deleteTexture(t);
      gl.deleteBuffer(bubbleBuf);
      gl.deleteVertexArray(bubbleVao);
      for (const p of programs.values()) gl.deleteProgram(p.p);
    },
  };
}
