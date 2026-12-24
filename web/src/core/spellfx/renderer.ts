/**
 * 用 WebGL2 把一個畫面畫成透明的圖。整頁共用一個（瀏覽器同時能開的不多），
 * 畫好的畫布要馬上用 drawImage 拿走。
 */
import type { View } from './camera';
import { buildFog, type Fog, lampOf, NOISE, noiseCube, sunOf } from './fog';
import { noise3, normal } from './math';
import { compilePattern } from './pattern';
import { STRIDE } from './quads';
import { diskSlope, type Rock, type Run, type Scene, type Sheet } from './scene';
import {
  FOG_FRAG,
  FULL_VERT,
  GROWTH_FRAG,
  MARK_FRAG,
  PIC_FRAG,
  POST_FRAG,
  QUAD_VERT,
  RIBBON_FRAG,
  ROCK_FRAG,
  ROCK_VERT,
  rockFrag,
  SHARD_FRAG,
  SHEET_VERT,
  SPARK_FRAG,
  sheetFrag,
  WAVE_FRAG,
} from './shaders';
import type { Look, Vec3 } from './types';

interface Program {
  id: WebGLProgram;
  at: Map<string, WebGLUniformLocation>;
}
interface Target {
  scene: WebGLTexture;
  depth: WebGLTexture;
  frame: WebGLFramebuffer;
  width: number;
  height: number;
}
type Uniforms = Record<string, number | boolean | readonly number[]>;
export interface Frame {
  scene: Scene;
  view: View;
  look: Look;
  time: number;
  seed: number;
  /** 煙的立體格子每邊幾格 */
  fog: number;
  /** 整體亮度（試放時的蓄力） */
  gain?: number;
  /** 畫面邊緣淡掉多寬（0～0.5） */
  fade?: number;
  pics?: readonly (TexImageSource & { width: number; height: number })[];
}
const MAX_PATTERNS = 96;
const MAX_ROCKS = 12;
const SECTORS = 96;
const RINGS = 24;
const INTS = new Set(['form', 'scene', 'plume', 'detail', 'solid', 'picture']);

export class SpellRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly #gl: WebGL2RenderingContext;
  readonly #float: boolean;
  readonly #programs = new Map<string, Program>();
  /** 光紋各自一個程式，太多就丟掉最久沒用的 */
  readonly #patterns = new Map<string, Program>();
  readonly #quads: { array: WebGLVertexArrayObject; buffer: WebGLBuffer; index: WebGLBuffer };
  #indexed = 0;
  readonly #sheet: { array: WebGLVertexArrayObject; disc: number; card: number };
  readonly #rocks = new Map<
    string,
    { array: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number }
  >();
  #rockIndex: { buffer: WebGLBuffer; count: number } | null = null;
  readonly #plume: WebGLTexture;
  readonly #detail: WebGLTexture;
  readonly #empty: WebGLVertexArrayObject;
  readonly #targets = new Map<string, Target>();
  readonly #pics = new WeakMap<object, WebGLTexture>();
  #fog: { fog: Fog | null; key: string } | null = null;

  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error('這個瀏覽器不能用 WebGL2。');
    this.#gl = gl;
    this.#float = Boolean(gl.getExtension('EXT_color_buffer_float'));
    this.#empty = gl.createVertexArray();
    this.#quads = this.#makeQuads();
    this.#sheet = this.#makeSheet();
    this.#plume = this.#volume(gl.CLAMP_TO_EDGE);
    this.#detail = this.#volume(gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(
      gl.TEXTURE_3D,
      0,
      gl.R8,
      NOISE,
      NOISE,
      NOISE,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      noiseCube(),
    );
  }
  get lost(): boolean {
    return this.#gl.isContextLost();
  }

  #volume(wrap: number): WebGLTexture {
    const gl = this.#gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, texture);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R])
      gl.texParameteri(gl.TEXTURE_3D, side, wrap);
    return texture;
  }
  #attribute(at: number, size: number, stride: number, offset: number) {
    const gl = this.#gl;
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
  }
  #makeQuads() {
    const gl = this.#gl;
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    const index = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    this.#attribute(0, 3, STRIDE, 0);
    this.#attribute(1, 2, STRIDE, 3);
    this.#attribute(2, 3, STRIDE, 5);
    this.#attribute(3, 3, STRIDE, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bindVertexArray(null);
    return { array, buffer, index };
  }
  /** 曲面的網：兩面各一張極座標的圓盤，加上一張正方形 */
  #makeSheet() {
    const gl = this.#gl;
    const array = gl.createVertexArray();
    const points: number[] = [];
    const push = (a: number, f: number, s: number) => points.push(a / SECTORS, f / RINGS, s);
    for (const side of [-1, 1])
      for (let a = 0; a < SECTORS; a++)
        for (let f = 0; f < RINGS; f++) {
          push(a, f, side);
          push(a + 1, f + 1, side);
          push(a, f + 1, side);
          if (f === 0) continue;
          push(a, f, side);
          push(a + 1, f, side);
          push(a + 1, f + 1, side);
        }
    const disc = points.length / 3;
    points.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0);
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    this.#attribute(0, 3, 3, 0);
    gl.bindVertexArray(null);
    return { array, disc, card: 6 };
  }
  /** 石頭：方塊的六面鼓成球，再用三種粗細的雜訊推凸推凹 */
  #rockMesh(seed: number, rough: number) {
    const gl = this.#gl;
    const key = `${seed}|${rough}`;
    const old = this.#rocks.get(key);
    if (old) return old;
    const n = 28;
    const row = n + 1;
    const bump = (d: Vec3): Vec3 => {
      const at = (k: number, s: number) =>
        noise3(d[0] * k + 40, d[1] * k + 40, d[2] * k + 40, seed + s) - 0.5;
      const k = 1 + rough * (0.82 * at(1.8, 0) + 0.28 * at(4.5, 1327) + 0.115 * at(10, 517));
      return [d[0] * 1.08 * k, d[1] * 0.94 * k, d[2] * k];
    };
    const data: number[] = [];
    const nudge = 0.03;
    for (let face = 0; face < 6; face++)
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const x = (2 * i) / n - 1;
          const y = (2 * j) / n - 1;
          const s = face % 2 ? -1 : 1;
          const cube: Vec3 = face < 2 ? [s, s * x, y] : face < 4 ? [-s * x, s, y] : [x, s * y, s];
          const d = normal(cube);
          const p = bump(d);
          /* 法線：沿著球面往兩個方向各走一點點 */
          const side = normal(Math.abs(d[2]) > 0.9 ? [0, d[2], -d[1]] : [-d[1], d[0], 0]);
          const up: Vec3 = [
            d[1] * side[2] - d[2] * side[1],
            d[2] * side[0] - d[0] * side[2],
            d[0] * side[1] - d[1] * side[0],
          ];
          const near = (a: Vec3) =>
            bump(normal([d[0] + a[0] * nudge, d[1] + a[1] * nudge, d[2] + a[2] * nudge]));
          const a = near(side);
          const b = near(up);
          const u: Vec3 = [a[0] - p[0], a[1] - p[1], a[2] - p[2]];
          const v: Vec3 = [b[0] - p[0], b[1] - p[1], b[2] - p[2]];
          const m = normal([
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0],
          ]);
          const grain = (k: number, o: number) =>
            noise3(d[0] * k + 40, d[1] * k + 40, d[2] * k + 40, seed + o);
          const fine = grain(10, 517) - 0.5;
          data.push(
            ...p,
            ...m,
            grain(2.75, 87) + 0.15 * fine,
            grain(3.8, 267) + 0.14 * (grain(4.5, 1327) - 0.5),
          );
        }
    if (!this.#rockIndex) {
      const index: number[] = [];
      for (let face = 0; face < 6; face++)
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const k = face * row * row + j * row + i;
            index.push(k, k + 1, k + row + 1, k, k + row + 1, k + row);
          }
      const buffer = gl.createBuffer();
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
      this.#rockIndex = { buffer, count: index.length };
    }
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    this.#attribute(0, 3, 8, 0);
    this.#attribute(1, 3, 8, 3);
    this.#attribute(2, 2, 8, 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.#rockIndex.buffer);
    gl.bindVertexArray(null);
    const mesh = { array, buffer, count: this.#rockIndex.count };
    this.#rocks.set(key, mesh);
    if (this.#rocks.size > MAX_ROCKS) {
      const [first, gone] = this.#rocks.entries().next().value!;
      this.#rocks.delete(first);
      gl.deleteVertexArray(gone.array);
      gl.deleteBuffer(gone.buffer);
    }
    return mesh;
  }

  #compile(vertex: string, fragment: string): Program {
    const gl = this.#gl;
    const id = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(id, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = (gl.getAttachedShaders(id) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n');
      gl.deleteProgram(id);
      throw new Error(`著色程式編譯失敗：${logs}`);
    }
    const at = new Map<string, WebGLUniformLocation>();
    const count = (gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) as number) ?? 0;
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(id, i)!.name;
      at.set(name, gl.getUniformLocation(id, name)!);
    }
    return { id, at };
  }
  #fixed(name: string, vertex: string, fragment: string): Program {
    let p = this.#programs.get(name);
    if (!p) {
      p = this.#compile(vertex, fragment);
      this.#programs.set(name, p);
    }
    return p;
  }
  #pattern(code: string, use: 'surface' | 'rock'): Program {
    const { key, body } = compilePattern(code, use);
    let p = this.#patterns.get(key);
    if (p) this.#patterns.delete(key);
    else
      p =
        use === 'rock'
          ? this.#compile(ROCK_VERT, rockFrag(body))
          : this.#compile(SHEET_VERT, sheetFrag(body));
    this.#patterns.set(key, p);
    if (this.#patterns.size > MAX_PATTERNS) {
      const [first, gone] = this.#patterns.entries().next().value!;
      this.#patterns.delete(first);
      this.#gl.deleteProgram(gone.id);
    }
    return p;
  }
  #use(p: Program, values: Uniforms) {
    const gl = this.#gl;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL 的函式，不是 React 的 hook
    gl.useProgram(p.id);
    for (const [name, v] of Object.entries(values)) {
      const at = p.at.get(name);
      if (!at) continue;
      if (typeof v === 'boolean') gl.uniform1i(at, v ? 1 : 0);
      else if (typeof v === 'number') {
        if (INTS.has(name)) gl.uniform1i(at, v);
        else gl.uniform1f(at, v);
      } else if (v.length === 2) gl.uniform2fv(at, v);
      else if (v.length === 3) gl.uniform3fv(at, v);
      else if (v.length === 9) gl.uniformMatrix3fv(at, false, v);
      else gl.uniform4fv(at, v);
    }
  }
  #target(width: number, height: number): Target {
    const gl = this.#gl;
    const key = `${width}x${height}`;
    let t = this.#targets.get(key);
    if (t) {
      this.#targets.delete(key);
      this.#targets.set(key, t);
      return t;
    }
    const make = (min: number) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? min : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    };
    const depth = make(gl.NEAREST);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.DEPTH_COMPONENT24,
      width,
      height,
      0,
      gl.DEPTH_COMPONENT,
      gl.UNSIGNED_INT,
      null,
    );
    const scene = make(gl.LINEAR_MIPMAP_LINEAR);
    if (this.#float)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    t = { scene, depth, frame, width, height };
    this.#targets.set(key, t);
    if (this.#targets.size > 3) {
      const [first, gone] = this.#targets.entries().next().value!;
      this.#targets.delete(first);
      gl.deleteTexture(gone.scene);
      gl.deleteTexture(gone.depth);
      gl.deleteFramebuffer(gone.frame);
    }
    return t;
  }
  #texture(source: TexImageSource & { width: number; height: number }): WebGLTexture {
    const gl = this.#gl;
    let t = this.#pics.get(source);
    if (t) return t;
    t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    this.#pics.set(source, t);
    return t;
  }

  /** 畫一個畫面，尺寸是像素。結果在 canvas 裡，馬上拿走。 */
  draw(frame: Frame, width: number, height: number): HTMLCanvasElement {
    const gl = this.#gl;
    const { scene, view, look } = frame;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    const target = this.#target(width, height);
    const camera: Uniforms = {
      right: view.right,
      up: view.up,
      eye: view.eye,
      at: view.at,
      span: view.span,
      aspect: view.aspect,
      perspective: view.perspective,
      shift: view.shift,
    };
    const gain = frame.gain ?? 1;
    const lights: Uniforms = {
      sun: sunOf(look.rig),
      lampAt: [look.rig.x, look.rig.y, look.rig.z],
      power: [look.rig.key, look.rig.fill, look.rig.rim, lampOf(look.rig, frame.time)],
      reach: look.rig.reach,
    };
    const { data, count } = scene.quads;
    if (count) {
      gl.bindVertexArray(this.#quads.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.#quads.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * 4 * STRIDE), gl.STREAM_DRAW);
      if (count > this.#indexed) {
        this.#indexed = Math.max(count, this.#indexed * 2, 4096);
        const index = new Uint32Array(this.#indexed * 6);
        for (let i = 0; i < this.#indexed; i++)
          index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    for (const s of scene.solids) {
      if (s.type === 'rock') this.#drawRock(s, camera, lights, gain);
      else this.#drawRun(s, { ...camera, ...lights, gain });
    }
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const slope = diskSlope(view);
    const paint = (s: Run | Sheet) => {
      if (s.type === 'quads') this.#drawRun(s, { ...camera, gain, slope });
      else this.#drawSheet(s, camera, gain, frame.pics);
    };
    const fog = scene.puffs.count ? this.#fogOf(frame) : null;
    if (fog) {
      for (const s of scene.lights) if (s.type === 'quads' && s.under) paint(s);
      this.#drawFog(fog, frame, camera, target);
      for (const s of scene.lights) if (s.type !== 'quads' || !s.under) paint(s);
    } else for (const s of scene.lights) paint(s);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, target.scene);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindVertexArray(this.#empty);
    this.#use(this.#fixed('post', FULL_VERT, POST_FRAG), {
      scene: 0,
      pixels: [width, height],
      exposure: 2 ** look.exposure,
      bloom: look.bloom,
      contrast: look.contrast,
      keep: look.hold,
      deep: scene.deep,
      /* 光暈的大小跟著畫面，不跟著像素 */
      scale: Math.log2(height / 720),
      fade: frame.fade ?? 0,
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    return this.canvas;
  }
  #drawRun(s: Run, values: Uniforms) {
    const gl = this.#gl;
    const shader = {
      spark: SPARK_FRAG,
      ribbon: RIBBON_FRAG,
      growth: GROWTH_FRAG,
      mark: MARK_FRAG,
      shard: SHARD_FRAG,
    }[s.ink];
    this.#use(this.#fixed(s.ink, QUAD_VERT, shader), values);
    gl.bindVertexArray(this.#quads.array);
    gl.drawElements(gl.TRIANGLES, s.count * 6, gl.UNSIGNED_INT, s.from * 24);
  }
  #drawSheet(s: Sheet, camera: Uniforms, gain: number, pics: Frame['pics']) {
    const gl = this.#gl;
    let program: Program;
    const extra: Uniforms = {};
    if (typeof s.skin === 'string') program = this.#fixed('wave', SHEET_VERT, WAVE_FRAG);
    else if ('code' in s.skin) program = this.#pattern(s.skin.code, 'surface');
    else {
      const source = pics?.[s.skin.pic];
      if (!source) return;
      program = this.#fixed('pic', SHEET_VERT, PIC_FRAG);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.#texture(source));
      extra.picture = 0;
      extra.flow = s.flow ?? [1, 0, 0, 0];
      extra.ratio = source.width / source.height;
    }
    const wave = typeof s.skin === 'string';
    this.#use(program, {
      ...camera,
      ...extra,
      center: s.center,
      axisX: s.axes[0],
      axisY: s.axes[1],
      axisZ: s.axes[2],
      form: s.form === 'petals' ? 1 : s.form === 'plane' ? 2 : 0,
      wave,
      veil: s.skin === 'veil',
      depth: s.depth,
      phase: s.phase,
      spin: s.spin,
      tint: s.tint,
      energy: s.energy * gain,
      time: s.time,
      both: s.form !== 'plane',
    });
    gl.bindVertexArray(this.#sheet.array);
    if (s.form === 'plane') gl.drawArrays(gl.TRIANGLES, this.#sheet.disc, this.#sheet.card);
    else gl.drawArrays(gl.TRIANGLES, 0, this.#sheet.disc);
  }
  #drawRock(s: Rock, camera: Uniforms, lights: Uniforms, gain: number) {
    const gl = this.#gl;
    const mesh = this.#rockMesh(s.seed, s.rough);
    this.#use(s.code ? this.#pattern(s.code, 'rock') : this.#fixed('rock', ROCK_VERT, ROCK_FRAG), {
      ...camera,
      ...lights,
      turn: s.turn.flat(),
      center: s.center,
      size: s.size,
      tint: s.tint,
      energy: s.energy * gain,
      time: s.time,
    });
    gl.bindVertexArray(mesh.array);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }
  #fogOf(frame: Frame): Fog | null {
    const { scene, look, time, seed } = frame;
    /* 同一刻只是轉鏡頭時不用重算 */
    const { data, count } = scene.puffs;
    let sum = 0;
    for (let i = 0; i < count * 12; i += 5) sum = (sum * 1.0001 + data[i]!) % 1e6;
    const { light, shadow, turbulence, rig } = look;
    const key = [
      frame.fog,
      time,
      seed,
      scene.grain,
      count,
      sum,
      light,
      shadow,
      turbulence,
      ...Object.values(rig),
    ].join();
    if (this.#fog?.key === key) return this.#fog.fog;
    const fog = buildFog(scene.puffs, { size: frame.fog, time, seed, look, grain: scene.grain });
    this.#fog = { fog, key };
    if (fog) {
      const gl = this.#gl;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_3D, this.#plume);
      const n = fog.size;
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, fog.data);
      gl.activeTexture(gl.TEXTURE0);
    }
    return fog;
  }
  #drawFog(fog: Fog, frame: Frame, camera: Uniforms, target: Target) {
    const gl = this.#gl;
    gl.disable(gl.DEPTH_TEST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, null, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, this.#plume);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, this.#detail);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, target.depth);
    this.#use(this.#fixed('fog', FULL_VERT, FOG_FRAG), {
      ...camera,
      plume: 1,
      detail: 2,
      solid: 3,
      lower: fog.lower,
      cell: fog.cell,
      size: fog.size,
      scale: fog.detail,
      offset: (frame.seed % 413) * 0.034,
      time: frame.time,
      rough: frame.look.turbulence,
    });
    gl.bindVertexArray(this.#empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, target.depth, 0);
    gl.enable(gl.DEPTH_TEST);
  }
}
