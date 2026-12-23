/**
 * 後製的 WebGL2 上色器。整頁共用一個；`run` 的結果是同一張畫布，要馬上畫走。
 * 光暈、光線、耀光在縮小的圖上算，最後才在原尺寸合成。
 */
import type { Polish } from './settings';
import { BLUR, BRIGHT, COPY, FINAL, LENS, MEASURE, RAYS, STREAK, VERT } from './shaders';

type Uniform = number | readonly number[];
interface Program {
  id: WebGLProgram;
  at: Map<string, WebGLUniformLocation>;
}
interface Target {
  frame: WebGLFramebuffer;
  texture: WebGLTexture;
  width: number;
  height: number;
}
interface Targets {
  image: WebGLTexture;
  lens: Target;
  half: [Target, Target];
  bright: Target;
  measure: Target;
  near: [Target, Target];
  wide: [Target, Target];
  rays: [Target, Target];
  streak: [Target, Target];
}
export interface PolishMoment {
  /** 秒 */
  time: number;
  /** 一輪幾秒：飄動剛好繞整數圈，頭尾接得起來 */
  duration: number;
}

const KEEP_SIZES = 2;
/** 飄動一圈大約幾秒 */
const TURN_SECONDS = 8;
const GRAIN_FPS = 12;
const rgb = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export class PolishRenderer {
  readonly canvas = document.createElement('canvas');
  readonly #gl: WebGL2RenderingContext;
  readonly #float: boolean;
  readonly #programs = new Map<string, Program>();
  readonly #sizes = new Map<string, Targets>();
  readonly maxSide: number;

  constructor() {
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
    this.maxSide = Math.min(
      gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number,
    );
    const corners = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  get lost(): boolean {
    return this.#gl.isContextLost();
  }

  #program(source: string): Program {
    const known = this.#programs.get(source);
    if (known) return known;
    const gl = this.#gl;
    const id = gl.createProgram();
    for (const [type, text] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, source],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(id, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(`後製的著色程式有錯：${gl.getShaderInfoLog(shader)}`);
    }
    gl.bindAttribLocation(id, 0, 'at');
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(`後製的著色程式接不起來：${gl.getProgramInfoLog(id)}`);
    const at = new Map<string, WebGLUniformLocation>();
    const count = (gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) as number | null) ?? 0;
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(id, i)!.name;
      at.set(name, gl.getUniformLocation(id, name)!);
    }
    const made = { id, at };
    this.#programs.set(source, made);
    return made;
  }
  #texture(width: number, height: number, float: boolean): WebGLTexture {
    const gl = this.#gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (float && this.#float)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return texture;
  }
  #target(width: number, height: number, float = true): Target {
    const gl = this.#gl;
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    const texture = this.#texture(w, h, float);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { frame, texture, width: w, height: h };
  }
  /** 縮小的圖用固定的大小（短邊），預覽與放大匯出的光才會一樣寬 */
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
      const at = (short: number, float = true): Target => {
        const k = short / Math.min(width, height);
        return this.#target(width * k, height * k, float);
      };
      found = {
        image: this.#texture(width, height, false),
        lens: this.#target(width, height, false),
        half: [at(270, false), at(270, false)],
        bright: at(270),
        measure: this.#target(1, 1),
        near: [at(180), at(180)],
        wide: [at(60), at(60)],
        rays: [at(180), at(180)],
        streak: [at(135), at(135)],
      };
    }
    this.#sizes.set(key, found);
    return found;
  }
  #free(t: Targets): void {
    const gl = this.#gl;
    gl.deleteTexture(t.image);
    for (const x of [
      t.lens,
      ...t.half,
      t.bright,
      t.measure,
      ...t.near,
      ...t.wide,
      ...t.rays,
      ...t.streak,
    ]) {
      gl.deleteTexture(x.texture);
      gl.deleteFramebuffer(x.frame);
    }
  }
  #pass(
    source: string,
    to: Target | null,
    textures: Record<string, WebGLTexture>,
    values: Record<string, Uniform> = {},
  ): void {
    const gl = this.#gl;
    const p = this.#program(source);
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL 的函式，不是 React 的 hook
    gl.useProgram(p.id);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, to?.width ?? this.canvas.width, to?.height ?? this.canvas.height);
    let unit = 0;
    for (const [name, texture] of Object.entries(textures)) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const at = p.at.get(name);
      if (at) gl.uniform1i(at, unit);
      unit++;
    }
    for (const [name, v] of Object.entries(values)) {
      const at = p.at.get(name);
      if (!at) continue;
      if (typeof v === 'number') gl.uniform1f(at, v);
      else if (v.length === 2) gl.uniform2f(at, v[0]!, v[1]!);
      else gl.uniform3f(at, v[0]!, v[1]!, v[2]!);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** 來回模糊 times 次（每次半徑加大），結果留在 pair[0] */
  #blur(pair: [Target, Target], times: number, spread: number): void {
    for (let i = 0; i < times; i++) {
      const k = spread * (i + 1);
      const [a, b] = pair;
      this.#pass(BLUR, b, { uImage: a.texture }, { uStep: [k / a.width, 0] });
      this.#pass(BLUR, a, { uImage: b.texture }, { uStep: [0, k / a.height] });
    }
  }

  run(source: TexImageSource, width: number, height: number, p: Polish, now: PolishMoment): void {
    const gl = this.#gl;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    gl.disable(gl.BLEND);
    const t = this.#targets(width, height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t.image);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);

    const k = p.amount / 100;
    const of = (v: number) => (v / 100) * k;
    const aspect = width / height;
    const lamp = [p.x / 100, 1 - p.y / 100];
    const turns = Math.max(1, Math.round(now.duration / TURN_SECONDS));
    const angle = (now.time / Math.max(0.001, now.duration)) * Math.PI * 2 * turns;
    const turn = [Math.cos(angle), Math.sin(angle)];

    let picture = t.image;
    if (p.ripple || p.shift || p.focus) {
      if (p.focus) {
        this.#pass(COPY, t.half[0], { uImage: t.image });
        this.#blur(t.half, 2, 1);
      }
      this.#pass(
        LENS,
        t.lens,
        { uImage: t.image, uSoft: t.half[0].texture },
        {
          uLamp: lamp,
          uTurn: turn,
          uAspect: aspect,
          uRipple: of(p.ripple),
          uShift: of(p.shift),
          uFocus: Math.min(1, of(p.focus)),
        },
      );
      picture = t.lens.texture;
    }
    const shines = p.glow || p.rays || p.streak;
    if (shines || p.dark) {
      this.#pass(
        BRIGHT,
        t.bright,
        { uImage: picture },
        {
          uLamp: lamp,
          uAspect: aspect,
          uCutoff: p.cutoff / 100,
          uLampPower: p.lamp / 100,
          uLight: rgb(p.light),
        },
      );
      const bright = { uImage: t.bright.texture };
      this.#pass(MEASURE, t.measure, { uImage: picture, uBright: t.bright.texture });
      if (p.glow) {
        const size = 0.5 + p.glowSize / 60;
        this.#pass(COPY, t.near[0], bright);
        this.#blur(t.near, 2, size * 0.8);
        this.#pass(COPY, t.wide[0], { uImage: t.near[0].texture });
        this.#blur(t.wide, 3, size * 0.75);
      }
      if (p.rays) {
        this.#pass(RAYS, t.rays[1], bright, { uLamp: lamp, uReach: 0.62 });
        this.#pass(RAYS, t.rays[0], { uImage: t.rays[1].texture }, { uLamp: lamp, uReach: 0.4 });
      }
      if (p.streak) {
        this.#pass(STREAK, t.streak[1], bright, { uStep: 0.006 });
        this.#pass(STREAK, t.streak[0], { uImage: t.streak[1].texture }, { uStep: 0.034 });
      }
    }
    const grain = 720 / Math.min(width, height);
    this.#pass(
      FINAL,
      null,
      {
        uImage: picture,
        uNear: t.near[0].texture,
        uWide: t.wide[0].texture,
        uRays: t.rays[0].texture,
        uStreaks: t.streak[0].texture,
        uMeasure: t.measure.texture,
      },
      {
        uLamp: lamp,
        uTurn: turn,
        uSize: [width * grain, height * grain],
        uShade: rgb(p.shade),
        uLight: rgb(p.light),
        uHazeA: rgb(p.hazeA),
        uHazeB: rgb(p.hazeB),
        uAspect: aspect,
        uDark: Math.min(1, of(p.dark)),
        uTone: Math.min(1, of(p.tone)),
        uContrast: (p.contrast / 100) * k,
        uSaturation: (p.saturation / 100) * k,
        uGlow: p.glow ? of(p.glow) : 0,
        uRay: p.rays ? of(p.rays) : 0,
        uStreak: p.streak ? of(p.streak) : 0,
        uLampPower: of(p.lamp),
        uHaze: of(p.haze),
        uLeak: of(p.leak),
        uDust: of(p.dust),
        uRipple: of(p.ripple),
        uVignette: Math.min(1, of(p.vignette)),
        uGrain: of(p.grain),
        uFrame: Math.floor(now.time * GRAIN_FPS + 0.001) % 97,
        uSeed: 4,
      },
    );
  }
}
