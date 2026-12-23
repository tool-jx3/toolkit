/**
 * WebGL2 的上色器：把 Scene 的圖層畫成一張透明的圖。先用兩倍大小畫，再縮小，邊緣才平滑。
 * 整頁共用一個（瀏覽器同時能開的 WebGL 不多）；畫好的畫布要馬上用 drawImage 拿走。
 */
import { FLAME_FRAG } from './flameShader';
import type { Layer } from './scene';
import {
  BLOB_VERT,
  BLUR_FRAG,
  FULL_VERT,
  INK_FRAG,
  INK_VERT,
  LIQUID_FRAG,
  LIQUID_SHADE,
  LUMP_FRAG,
  LUMP_SHADE,
  POST_FRAG,
  WIPE_FRAG,
} from './shaders';
import type { Rgb } from './types';

export interface Picture {
  layers: readonly Layer[];
  tones: readonly Rgb[];
  /** 進度，給紋路的流動用 */
  time: number;
  seed: number;
  rough: number;
  line: number;
  glow: number;
  impact: 0 | 1 | 2;
  shake: readonly [number, number];
  /** 兩色：圖形只有白（畫）與黑（不畫），最後才換成真的顏色 */
  twoTone: { front: Rgb; back: Rgb; fill: boolean } | null;
}
type Uniform = number | readonly number[] | Float32Array;
interface Program {
  id: WebGLProgram;
  at: Map<string, WebGLUniformLocation>;
}
interface Target {
  frame: WebGLFramebuffer;
  texture: WebGLTexture;
  depth: WebGLRenderbuffer | null;
  width: number;
  height: number;
}
interface Targets {
  lump: Target;
  liquid: Target;
  scene: Target;
  glowA: Target;
  glowB: Target;
}
const STYLES = { fire: 0, energy: 1, water: 2 } as const;
/** 超過這個寬或高就不放大兩倍（省顯示卡的記憶體） */
const NO_SUPERSAMPLE = 2600;
const KEEP_SIZES = 3;

export class SakugaRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly #gl: WebGL2RenderingContext;
  readonly #float: boolean;
  readonly #programs: Record<
    'lump' | 'liquid' | 'lumpShade' | 'liquidShade' | 'ink' | 'wipe' | 'flame' | 'blur' | 'post',
    Program
  >;
  readonly #full: WebGLVertexArrayObject;
  readonly #blobs: { array: WebGLVertexArrayObject; buffer: WebGLBuffer };
  readonly #inks: { array: WebGLVertexArrayObject; buffer: WebGLBuffer };
  readonly #sizes = new Map<string, Targets>();

  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error('這個瀏覽器不能用 WebGL2。');
    this.#gl = gl;
    this.#float = Boolean(
      gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'),
    );
    this.#programs = {
      lump: this.#program(BLOB_VERT, LUMP_FRAG),
      liquid: this.#program(BLOB_VERT, LIQUID_FRAG),
      lumpShade: this.#program(FULL_VERT, LUMP_SHADE),
      liquidShade: this.#program(FULL_VERT, LIQUID_SHADE),
      ink: this.#program(INK_VERT, INK_FRAG),
      wipe: this.#program(FULL_VERT, WIPE_FRAG),
      flame: this.#program(FULL_VERT, FLAME_FRAG),
      blur: this.#program(FULL_VERT, BLUR_FRAG),
      post: this.#program(FULL_VERT, POST_FRAG),
    };
    const corners = gl.createBuffer();
    const attribute = (at: number, size: number, stride = 0, offset = 0, each = 0) => {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(at, each);
    };
    const bindCorners = () => {
      gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      attribute(0, 2);
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.#full = gl.createVertexArray();
    gl.bindVertexArray(this.#full);
    bindCorners();
    this.#blobs = { array: gl.createVertexArray(), buffer: gl.createBuffer() };
    gl.bindVertexArray(this.#blobs.array);
    bindCorners();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#blobs.buffer);
    attribute(1, 4, 9, 0, 1);
    attribute(2, 4, 9, 4, 1);
    attribute(3, 1, 9, 8, 1);
    this.#inks = { array: gl.createVertexArray(), buffer: gl.createBuffer() };
    gl.bindVertexArray(this.#inks.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#inks.buffer);
    attribute(0, 4, 10, 0);
    attribute(1, 4, 10, 4);
    attribute(2, 2, 10, 8);
  }
  get lost(): boolean {
    return this.#gl.isContextLost();
  }

  #program(vertex: string, fragment: string): Program {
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
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(`特效的著色程式有錯：${gl.getShaderInfoLog(shader)}`);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(`特效的著色程式接不起來：${gl.getProgramInfoLog(id)}`);
    const at = new Map<string, WebGLUniformLocation>();
    const count = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) ?? 0;
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(id, i)!.name;
      at.set(name.replace('[0]', ''), gl.getUniformLocation(id, name)!);
    }
    return { id, at };
  }
  #target(width: number, height: number, opts: { float?: boolean; depth?: boolean } = {}): Target {
    const gl = this.#gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (opts.float && this.#float)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    let depth: WebGLRenderbuffer | null = null;
    if (opts.depth) {
      depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    }
    return { frame, texture, depth, width, height };
  }
  /** 最近用過的幾種大小留著，切換預覽與縮圖時不用重建 */
  #targets(width: number, height: number): Targets {
    const key = `${width}x${height}`;
    let found = this.#sizes.get(key);
    if (found) this.#sizes.delete(key);
    else {
      const oldest = this.#sizes.keys().next().value;
      if (this.#sizes.size >= KEEP_SIZES && oldest !== undefined) {
        this.#free(this.#sizes.get(oldest)!);
        this.#sizes.delete(oldest);
      }
      const small = (n: number) => Math.max(8, n >> 3);
      found = {
        lump: this.#target(width, height, { depth: true }),
        liquid: this.#target(Math.max(1, width >> 1), Math.max(1, height >> 1), { float: true }),
        scene: this.#target(width, height),
        glowA: this.#target(small(width), small(height)),
        glowB: this.#target(small(width), small(height)),
      };
    }
    this.#sizes.set(key, found);
    return found;
  }
  #free(t: Targets): void {
    for (const { frame, texture, depth } of Object.values(t) as Target[]) {
      this.#gl.deleteFramebuffer(frame);
      this.#gl.deleteTexture(texture);
      if (depth) this.#gl.deleteRenderbuffer(depth);
    }
  }
  #into(t: Target | null, clear?: readonly [number, number, number, number]): void {
    const gl = this.#gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t?.frame ?? null);
    gl.viewport(0, 0, t?.width ?? this.canvas.width, t?.height ?? this.canvas.height);
    if (!clear) return;
    gl.clearColor(...clear);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  #use(p: Program, uniforms: Record<string, Uniform>, textures: Record<string, Target> = {}): void {
    const gl = this.#gl;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL 的函式，不是 React 的 hook
    gl.useProgram(p.id);
    for (const [name, v] of Object.entries(uniforms)) {
      const at = p.at.get(name);
      if (!at) continue;
      if (typeof v === 'number') gl.uniform1f(at, v);
      else if (v.length === 2) gl.uniform2f(at, v[0]!, v[1]!);
      else gl.uniform3fv(at, v);
    }
    Object.entries(textures).forEach(([name, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.uniform1i(p.at.get(name) ?? null, i);
    });
  }
  #fill(): void {
    this.#gl.bindVertexArray(this.#full);
    this.#gl.drawArrays(this.#gl.TRIANGLE_STRIP, 0, 4);
  }
  #upload(buffer: WebGLBuffer, data: readonly number[]): void {
    const gl = this.#gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
  }
  /** 蓋在已經畫好的東西上面 */
  #over(draw: () => void): void {
    const gl = this.#gl;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw();
    gl.disable(gl.BLEND);
  }
  #layer(layer: Layer, t: Targets, common: Record<string, Uniform>): void {
    const gl = this.#gl;
    const P = this.#programs;
    if (layer.kind === 'wipe' || layer.kind === 'flame') {
      this.#into(t.scene);
      this.#over(() => {
        this.#use(P[layer.kind], { ...common, ...layer.uniforms });
        this.#fill();
      });
      return;
    }
    if (!layer.data.length) return;
    if (layer.kind === 'ink') {
      this.#into(t.scene);
      this.#over(() => {
        this.#use(P.ink, common);
        gl.bindVertexArray(this.#inks.array);
        this.#upload(this.#inks.buffer, layer.data);
        gl.drawArrays(gl.TRIANGLES, 0, layer.data.length / 10);
      });
      return;
    }
    const lump = layer.kind === 'lump';
    const source = lump ? t.lump : t.liquid;
    /* 團塊用前後遮住，流體把份量加起來 */
    this.#into(source, lump ? [0.5, 0.5, 0, 1] : [0, 0, 0, 0]);
    if (lump) gl.enable(gl.DEPTH_TEST);
    else {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
    }
    this.#use(lump ? P.lump : P.liquid, common);
    gl.bindVertexArray(this.#blobs.array);
    this.#upload(this.#blobs.buffer, layer.data);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, layer.data.length / 9);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.#into(t.scene);
    this.#over(() => {
      if (layer.kind === 'lump')
        this.#use(
          P.lumpShade,
          { ...common, uBurning: layer.burning ? 1 : 0, uLight: layer.light },
          { uSource: source },
        );
      else
        this.#use(
          P.liquidShade,
          {
            ...common,
            uTime: layer.time,
            uStyle: STYLES[layer.style],
            uPeriod: layer.period,
            uBreakup: layer.breakup,
          },
          { uSource: source },
        );
      this.#fill();
    });
  }

  /** 畫一格；回傳的畫布下一次 render 就會被蓋掉 */
  render(picture: Picture, width: number, height: number): HTMLCanvasElement {
    const { canvas } = this;
    const gl = this.#gl;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const k = Math.max(width, height) > NO_SUPERSAMPLE ? 1 : 2;
    const t = this.#targets(width * k, height * k);
    const { twoTone, impact } = picture;
    const tones = new Float32Array(picture.tones.flat());
    const common = {
      uSeed: picture.seed % 65536,
      uAspect: width / height,
      uTime: picture.time,
      uRough: picture.rough,
      uLine: picture.line,
      uTones: tones,
      uFlat: twoTone ? 1 : 0,
    };
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.#into(t.scene, [0, 0, 0, 0]);
    for (const layer of picture.layers) {
      /* 兩色的煙一定要有輪廓線，不然會變成一整塊 */
      const outlined = twoTone && layer.kind === 'lump';
      if (outlined) tones.fill(1, 12, 15);
      this.#layer(layer, t, outlined ? { ...common, uLine: Math.max(0.4, picture.line) } : common);
      if (outlined) tones.set(picture.tones[4]!, 12);
    }
    const glow = twoTone || impact ? 0 : picture.glow;
    if (glow > 0) {
      this.#into(t.glowA);
      this.#use(
        this.#programs.blur,
        { uStep: [1.1 / t.glowA.width, 0], uBrightOnly: 1 },
        { uSource: t.scene },
      );
      this.#fill();
      this.#into(t.glowB);
      this.#use(
        this.#programs.blur,
        { uStep: [0, 1.1 / t.glowA.height], uBrightOnly: 0 },
        { uSource: t.glowA },
      );
      this.#fill();
    } else this.#into(t.glowB, [0, 0, 0, 0]);
    this.#into(null, [0, 0, 0, 0]);
    this.#use(
      this.#programs.post,
      {
        uPixel: [1 / t.scene.width, 1 / t.scene.height],
        uShake: picture.shake,
        uGlow: glow * 1.3,
        uImpact: impact,
        uInk: picture.tones[4]!.map((v) => v * 0.4),
        uTwoTone: twoTone ? 1 : 0,
        uFill: twoTone?.fill ? 1 : 0,
        uFront: twoTone?.front ?? [1, 1, 1],
        uBack: twoTone?.back ?? [0, 0, 0],
      },
      { uSource: t.scene, uGlowMap: t.glowB },
    );
    this.#fill();
    return canvas;
  }
}

let shared: SakugaRenderer | null = null;
let failed = false;
/** 整頁共用的上色器；不能用 WebGL2 時是 null。顯示卡重設過就重建一個 */
export function sakugaRenderer(): SakugaRenderer | null {
  if (shared?.lost) shared = null;
  if (!shared && !failed)
    try {
      shared = new SakugaRenderer();
    } catch (e) {
      console.warn(e);
      failed = true;
    }
  return shared;
}
