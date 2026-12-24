/**
 * 畫面：WebGL2，沒有用 three.js。一格的順序：
 * 影子與光斑 → 紙 → 每一顆寶石 → 亮點與光芒 → 收尾。停住時換一點點角度多畫幾次再平均，邊緣才乾淨。
 */
import { MAX_PLANES, type Solid } from './cuts';
import { type LightDef, MAX_LAMPS } from './lights';
import * as G from './shaders';
import type { StoneLook } from './stones';
import { cross, type Mat3, matOf, norm, type Pose, scale, type V3 } from './vec';

export interface GemShot extends Pose {
  solid: Solid;
  size: number;
  look: StoneLook;
}
export interface Shot {
  gems: GemShot[];
  /** 畫面的半寬、半高（寶石半長為 1）與往前看多斜（弧度） */
  half: [number, number];
  tilt: number;
  sun: { dir: V3; color: V3; soft: number; power: number };
  light: LightDef;
  caustic: number;
  shadow: number;
  grain: number;
  look: { sparkle: number; bloom: number; contrast: number; vivid: number; vignette: number };
  /** 字浮出來多少 0～1 */
  ink: number;
}
export type AlphaMode = 0 | 1 | 2;
export interface RollEngine {
  canvas: HTMLCanvasElement;
  /** 沒有顯示卡，用處理器算 */
  soft: boolean;
  setPaper(image: TexImageSource | null): void;
  setInk(image: TexImageSource | null): void;
  /** 畫一格到自己的畫布。passes：平均幾次 */
  draw(
    s: Shot,
    w: number,
    h: number,
    o?: { passes?: number; from?: number; alpha?: AlphaMode; fine?: boolean },
  ): void;
  dispose(): void;
}

export const hexLin = (h: string): V3 => {
  const n = Number.parseInt(h.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2) as V3;
};
/** 畫面上的方向（度）＋高度（度）→ 往光源的方向 */
export const aim = (deg: number, alt: number): V3 => {
  const [a, b] = [(deg * Math.PI) / 180, (alt * Math.PI) / 180];
  return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
};
/** 光斑那張圖比畫面大一圈，畫面外的也算得到 */
const MARGIN = 1.3;

interface Prog {
  p: WebGLProgram;
  at(name: string): WebGLUniformLocation | null;
}
interface Target {
  tex: WebGLTexture;
  fb: WebGLFramebuffer;
  w: number;
  h: number;
}
interface Mesh {
  vao: WebGLVertexArrayObject;
  buf: WebGLBuffer;
  count: number;
}

export function rollEngine(canvas: HTMLCanvasElement): RollEngine {
  const found = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  if (!found) throw new Error('這個瀏覽器不支援 WebGL2。');
  const gl = found;
  const activate = gl.useProgram.bind(gl);
  const float =
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  const soft = /swiftshader|llvmpipe|software|basic render/i.test(name);

  const progs = new Map<string, Prog>();
  const build = (key: string, vert: string, frag: string): Prog => {
    const old = progs.get(key);
    if (old) return old;
    const p = gl.createProgram();
    for (const [kind, src] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const s = gl.createShader(kind);
      if (!s) throw new Error('建立著色器失敗');
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(`${key}：${gl.getProgramInfoLog(p) || '著色器編譯失敗'}`);
    const spots = new Map<string, WebGLUniformLocation | null>();
    const made: Prog = {
      p,
      at: (n) => {
        if (!spots.has(n)) spots.set(n, gl.getUniformLocation(p, n));
        return spots.get(n) ?? null;
      },
    };
    progs.set(key, made);
    return made;
  };
  const target = (w: number, h: number, mips = false): Target => {
    const tex = gl.createTexture();
    const fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const levels = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    gl.texStorage2D(gl.TEXTURE_2D, levels, float ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const free = (t: Target | null) => {
    if (!t) return;
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fb);
  };
  const mipmap = (t: Target) => {
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  const bind = (P: Prog, n: string, unit: number, tex: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(P.at(n), unit);
  };
  const into = (t: Target | null, w = 0, h = 0) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : w, t ? t.h : h);
  };
  const empty = gl.createVertexArray();
  const full = () => {
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /* 紙與字 */
  const picture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  };
  const paper = picture();
  const ink = picture();
  const upload = (tex: WebGLTexture, image: TexImageSource | null) => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    else
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(4),
      );
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  const meshes = new Map<Solid, Mesh>();
  const meshOf = (s: Solid): Mesh => {
    const old = meshes.get(s);
    if (old) return old;
    const vao = gl.createVertexArray();
    const buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, s.mesh, gl.STATIC_DRAW);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
    }
    const made = { vao, buf, count: s.mesh.length / 6 };
    meshes.set(s, made);
    return made;
  };

  /* ---------- 大小會變的緩衝 ---------- */
  interface Film {
    w: number;
    h: number;
    /** 有深度的那一張；電腦夠力時一次取四個點，邊緣就不會有鋸齒 */
    fb: WebGLFramebuffer;
    color: WebGLRenderbuffer | null;
    depth: WebGLRenderbuffer;
    flat: Target;
    sum: Target;
    bright: Target;
    streak: Target;
  }
  let film: Film | null = null;
  let light: [Target, Target] | null = null;
  const dropFilm = () => {
    if (!film) return;
    gl.deleteFramebuffer(film.fb);
    if (film.color) gl.deleteRenderbuffer(film.color);
    gl.deleteRenderbuffer(film.depth);
    free(film.flat);
    free(film.sum);
    free(film.bright);
    free(film.streak);
    film = null;
  };
  const filmOf = (w: number, h: number): Film => {
    if (film && film.w === w && film.h === h) return film;
    dropFilm();
    const flat = target(w, h);
    const many = soft ? 0 : Math.min(4, Number(gl.getParameter(gl.MAX_SAMPLES)) || 0);
    const fb = gl.createFramebuffer();
    const depth = gl.createRenderbuffer();
    let color: WebGLRenderbuffer | null = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    if (many > 1) {
      color = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, color);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, float ? gl.RGBA16F : gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.DEPTH_COMPONENT24, w, h);
    } else {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, flat.tex, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    }
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    const [a, b] = [Math.max(1, w >> 2), Math.max(1, h >> 2)];
    film = {
      w,
      h,
      fb,
      color,
      depth,
      flat,
      sum: target(w, h),
      bright: target(a, b, true),
      streak: target(a, b),
    };
    return film;
  };
  const lightOf = (s: Shot, fine: boolean): [Target, Target] => {
    const long = (soft && !fine ? 512 : 1024) * (float ? 1 : 0.5);
    const k = long / Math.max(...s.half);
    const [w, h] = s.half.map((v) => Math.max(8, Math.round(v * k))) as [number, number];
    if (light && light[0].w === w && light[0].h === h) return light;
    light?.forEach(free);
    light = [target(w, h, true), target(w, h)];
    return light;
  };

  /* ---------- 一顆寶石要給的數字 ---------- */
  const planes = new Float32Array(MAX_PLANES * 4);
  const rot = new Float32Array(9);
  const setRot = (P: Prog, m: Mat3) => {
    /* WebGL 是一欄一欄排 */
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rot[j * 3 + i] = m[i * 3 + j] as number;
    gl.uniformMatrix3fv(P.at('uRot'), false, rot);
  };
  const place = (P: Prog, g: GemShot) => {
    setRot(P, matOf(g.q));
    gl.uniform3f(P.at('uPos'), ...g.p);
    gl.uniform1f(P.at('uSize'), g.size);
  };
  const shape = (P: Prog, { solid: s, look: l }: GemShot) => {
    s.planes.forEach((p, i) => {
      planes.set(p, i * 4);
    });
    gl.uniform4fv(P.at('uPlane'), planes);
    gl.uniform1i(P.at('uPlanes'), s.planes.length);
    gl.uniform1f(P.at('uHasEgg'), s.egg ? 1 : 0);
    gl.uniform3f(P.at('uEgg'), ...(s.egg ?? ([1, 1, 1] as V3)));
    gl.uniform3f(P.at('uEggAt'), ...s.eggAt);
    gl.uniform3f(P.at('uHalf'), ...s.half);
    const soak = (h: string) =>
      hexLin(h).map((c) => ((-Math.log(Math.max(0.012, c)) * l.depth) / 100) * 0.4) as V3;
    gl.uniform3f(P.at('uAbs'), ...soak(l.color));
    gl.uniform3f(P.at('uAbs2'), ...soak(l.color2));
    gl.uniform1i(P.at('uMix'), ['one', 'core', 'ends', 'cloud'].indexOf(l.mix));
    /* 比真的多折一點，裡面的切面才閃得起來 */
    gl.uniform1f(P.at('uIor'), Math.min(2.42, 1 + (l.bend - 1) * 1.2));
    gl.uniform1f(P.at('uFire'), (l.fire / 100) * 0.11);
    gl.uniform1f(P.at('uMilk'), l.milk / 50);
  };
  const view = (P: Prog, s: Shot) => {
    gl.uniform4f(P.at('uView'), s.half[0], s.half[1], Math.cos(s.tilt), MARGIN);
    gl.uniform1f(P.at('uSin'), Math.sin(s.tilt));
  };
  const sunny = (P: Prog, s: Shot, wide = 1) => {
    const L = s.sun.dir;
    const u = norm(cross(L, Math.abs(L[2]) < 0.95 ? [0, 0, 1] : [1, 0, 0]));
    const v = cross(L, u);
    gl.uniform3f(P.at('uSun'), ...L);
    gl.uniform3f(P.at('uSunU'), ...u);
    gl.uniform3f(P.at('uSunV'), ...v);
    gl.uniform1f(P.at('uSoft'), (0.012 + s.sun.soft * 0.42) * wide);
  };

  const share = (s: Shot) => Math.min(0.86, s.shadow * 0.86);
  /** 影子與光斑 */
  const castLight = (s: Shot, round: number, fine: boolean) => {
    const [a, b] = lightOf(s, fine);
    into(a);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const S = soft && !fine ? 10 : 24;
    let P = build('shadow', G.SHADOW_VERT, G.SHADOW_FRAG);
    activate(P.p);
    view(P, s);
    sunny(P, s);
    gl.uniform1f(P.at('uSamples'), S);
    /* 只要朝著光的那些面，蓋起來剛好一層 */
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    for (const g of s.gems) {
      place(P, g);
      const m = meshOf(g.solid);
      gl.bindVertexArray(m.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, m.count, S);
    }
    gl.disable(gl.CULL_FACE);
    if (s.caustic > 0) {
      P = build('photon', G.PHOTON_VERT, G.PHOTON_FRAG);
      activate(P.p);
      view(P, s);
      sunny(P, s, 0.3);
      gl.bindVertexArray(empty);
      const all = fine ? 150_000 : soft ? 26_000 : 90_000;
      const n = Math.floor(Math.sqrt(all / Math.max(1, s.gems.length ** 0.6)));
      const dots = Math.max(2, a.w > 700 || a.h > 700 ? 4.2 : 3);
      const area =
        ((s.half[0] * 2 * MARGIN) / a.w) * ((s.half[1] * 2 * MARGIN) / a.h / Math.cos(s.tilt));
      gl.uniform1f(P.at('uGrid'), n);
      gl.uniform1f(P.at('uDot'), dots);
      gl.uniform1f(P.at('uRound'), round);
      /* 光斑的彩虹比真的明顯一點 */
      const spread = 1.7;
      for (const g of s.gems) {
        if (g.look.solid >= 100) continue;
        place(P, g);
        shape(P, g);
        /* 光線先在寶石自己的大小裡算，所以原點要跟著縮放 */
        gl.uniform1f(P.at('uFire'), (g.look.fire / 100) * 0.11 * spread);
        const reach = g.solid.reach * 1.02;
        gl.uniform1f(P.at('uReach'), reach);
        const beam = ((2 * reach * g.size) / n) ** 2;
        /* 圓點的權重加起來是 π/8 × 邊長² */
        gl.uniform1f(
          P.at('uPower'),
          ((beam / area) * (1 - g.look.solid / 100)) / s.sun.dir[2] / ((Math.PI / 8) * dots * dots),
        );
        gl.drawArrays(gl.POINTS, 0, n * n);
      }
    }
    gl.disable(gl.BLEND);
    P = build('blur', G.FULL, G.BLUR);
    activate(P.p);
    for (const [from, to, x, y] of [
      [a, b, 1, 0],
      [b, a, 0, 1],
    ] as const) {
      into(to);
      bind(P, 'uImg', 0, from.tex);
      gl.uniform2f(P.at('uStep'), x / a.w, y / a.h);
      full();
    }
    mipmap(a);
    return a;
  };
  const sheet = (P: Prog, s: Shot, lit: Target) => {
    view(P, s);
    bind(P, 'uPaper', 0, paper);
    bind(P, 'uLight', 1, lit.tex);
    gl.uniform1f(P.at('uSunShare'), share(s));
    gl.uniform3f(P.at('uTint'), ...hexLin(s.light.paper));
    gl.uniform1f(P.at('uCaustic'), s.caustic * 0.85 * s.sun.power);
  };

  const main = (s: Shot, f: Film, lit: Target, jit: [number, number], alpha: AlphaMode) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb);
    gl.viewport(0, 0, f.w, f.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let P = build('paper', G.FULL, G.PAPER_FRAG);
    activate(P.p);
    sheet(P, s, lit);
    bind(P, 'uInk', 2, ink);
    gl.uniform1f(P.at('uInkOn'), s.ink);
    gl.uniform1f(P.at('uGrain'), s.grain);
    gl.uniform1f(P.at('uMode'), alpha);
    gl.uniform2f(P.at('uSunXY'), s.sun.dir[0], s.sun.dir[1]);
    gl.uniform2f(P.at('uJit'), ...jit);
    gl.uniform1i(P.at('uFeet'), s.gems.length);
    s.gems.forEach((g, i) => {
      /* 從上面看下去的橢圓：Σ 是三個半軸在紙上的外積和 */
      const m = matOf(g.q);
      let [a, b, c] = [0, 0, 0];
      g.solid.half.forEach((h, k) => {
        const [x, y] = [(m[k] as number) * h * g.size, (m[3 + k] as number) * h * g.size];
        a += x * x;
        b += x * y;
        c += y * y;
      });
      const det = a * c - b * b || 1;
      gl.uniform4f(P.at(`uFoot[${i}]`), g.p[0], g.p[1], g.p[2], Math.sqrt(Math.sqrt(det)));
      gl.uniform3f(P.at(`uFootM[${i}]`), c / det, -b / det, a / det);
    });
    full();
    P = build('gem', G.GEM_VERT, G.GEM_FRAG);
    activate(P.p);
    sheet(P, s, lit);
    gl.uniform2f(P.at('uJit'), ...jit);
    gl.uniform3f(P.at('uSun'), ...s.sun.dir);
    gl.uniform3f(P.at('uSunCol'), ...scale(s.sun.color, s.sun.power));
    gl.uniform3f(P.at('uTop'), ...hexLin(s.light.top));
    gl.uniform3f(P.at('uRim'), ...hexLin(s.light.rim));
    const turn = Math.atan2(s.sun.dir[1], s.sun.dir[0]) * (180 / Math.PI) - s.light.from;
    for (let i = 0; i < MAX_LAMPS; i++) {
      const l = s.light.lamps[i];
      const d = aim((l?.at ?? 0) + turn, l?.high ?? 0);
      const up = norm(cross(cross(d, [0, 0, 1]), d));
      gl.uniform4f(P.at(`uLampD[${i}]`), ...d, l?.wide ?? 0);
      gl.uniform4f(P.at(`uLampU[${i}]`), ...up, l?.tall ?? 0);
      gl.uniform4f(
        P.at(`uLampC[${i}]`),
        ...scale(hexLin(l?.color ?? '#000000'), l?.power ?? 0),
        l?.soft ?? 0.1,
      );
    }
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    for (const g of s.gems) {
      const l = g.look;
      place(P, g);
      shape(P, g);
      gl.uniform3f(P.at('uCol'), ...hexLin(l.color));
      gl.uniform3f(P.at('uCol2'), ...hexLin(l.color2));
      gl.uniform3f(P.at('uGlowCol'), ...hexLin(l.glowColor));
      for (const [k, v] of [
        ['uGlow', l.glow],
        ['uOpal', l.opal],
        ['uFilm', l.film],
        ['uSolid', l.solid],
        ['uVein', l.vein],
        ['uDust', l.dust],
      ] as const)
        gl.uniform1f(P.at(k), v / 100);
      gl.uniform1i(P.at('uPattern'), ['web', 'band', 'spot'].indexOf(l.pattern));
      gl.uniform1i(P.at('uStar'), ['none', 'eye', 'six'].indexOf(l.star));
      gl.uniform1i(P.at('uDeep'), l.bend > 1.9 ? 8 : 7);
      const m = meshOf(g.solid);
      gl.bindVertexArray(m.vao);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    if (f.color) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f.fb);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f.flat.fb);
      gl.blitFramebuffer(0, 0, f.w, f.h, 0, 0, f.w, f.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
  };
  const halton = (i: number, b: number) => {
    let [f, r, k] = [1, 0, i];
    while (k > 0) {
      f /= b;
      r += f * (k % b);
      k = Math.floor(k / b);
    }
    return r;
  };

  return {
    canvas,
    soft,
    setPaper: (image) => upload(paper, image),
    setInk: (image) => upload(ink, image),
    draw(s, w, h, { passes = 1, from = 0, alpha = 0, fine = false } = {}) {
      if (gl.isContextLost()) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const f = filmOf(w, h);
      let lit: Target | null = null;
      for (let i = 0; i < passes; i++) {
        const n = from + i;
        if (!lit || i % 2 === 0) lit = castLight(s, n >> 1, fine);
        const jit: [number, number] = n
          ? [(halton(n, 2) - 0.5) / w, (halton(n, 3) - 0.5) / h]
          : [0, 0];
        main(s, f, lit, jit, alpha);
        const P = build('copy', G.FULL, G.COPY);
        activate(P.p);
        into(f.sum);
        bind(P, 'uImg', 0, f.flat.tex);
        /* 和前面幾次平均 */
        gl.uniform1f(P.at('uK'), 1);
        if (n) {
          gl.enable(gl.BLEND);
          gl.blendColor(0, 0, 0, 1 / (n + 1));
          gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
        }
        full();
        gl.disable(gl.BLEND);
      }
      let P = build('bright', G.FULL, G.BRIGHT);
      activate(P.p);
      into(f.bright);
      bind(P, 'uImg', 0, f.sum.tex);
      gl.uniform2f(P.at('uPx'), 1 / w, 1 / h);
      full();
      mipmap(f.bright);
      P = build('streak', G.FULL, G.STREAK);
      activate(P.p);
      into(f.streak);
      bind(P, 'uImg', 0, f.bright.tex);
      gl.uniform2f(P.at('uPx'), 1 / f.bright.w, 1 / f.bright.h);
      gl.uniform1f(P.at('uLen'), Math.min(f.bright.w, f.bright.h) * 0.13);
      full();
      P = build('finish', G.FULL, G.FINISH);
      activate(P.p);
      into(null, w, h);
      bind(P, 'uImg', 0, f.sum.tex);
      bind(P, 'uBright', 1, f.bright.tex);
      bind(P, 'uStreak', 2, f.streak.tex);
      gl.uniform1f(P.at('uBloom'), s.look.bloom / 100);
      gl.uniform1f(P.at('uSparkle'), s.look.sparkle / 50);
      gl.uniform1f(P.at('uContrast'), s.look.contrast / 100);
      gl.uniform1f(P.at('uVivid'), s.look.vivid / 100);
      gl.uniform1f(P.at('uVig'), s.look.vignette / 100);
      gl.uniform1f(P.at('uAlpha'), alpha ? 1 : 0);
      gl.uniform1f(P.at('uAspect'), w / h);
      gl.uniform1f(P.at('uLod'), Math.log2(Math.min(f.bright.w, f.bright.h) / 60));
      full();
    },
    dispose() {
      dropFilm();
      light?.forEach(free);
      light = null;
      for (const m of meshes.values()) {
        gl.deleteVertexArray(m.vao);
        gl.deleteBuffer(m.buf);
      }
      meshes.clear();
      gl.deleteTexture(paper);
      gl.deleteTexture(ink);
      gl.deleteVertexArray(empty);
      for (const p of progs.values()) gl.deleteProgram(p.p);
      progs.clear();
    },
  };
}
