/**
 * 玩家的 HTML 的程式（規格 F60～F66、3.11）。**自給自足的函式**：用 `toString()` 原樣放進 <script>，
 * 所以函式裡不可以用到外面的東西（import、模組層的常數與函式）；需要的函式從 kit 傳進來、文字與數值從 cfg 傳進來。
 *
 * 不放 three.js：自己寫的小 WebGL（同一份著色器、平行投影），一個檔幾十 KB，沒有網路也能開。
 */
import type { SealedText } from '@/core/interactive/seal';
import type { ShadeUniforms } from './shade';
import type { Surface } from './surface';

export interface PlayerConfig {
  /** 格子的大小與內容（packCells） */
  dims: [number, number, number];
  cells: string;
  smooth: boolean;
  shade: ShadeUniforms;
  vertex: string;
  fragment: string;
  /** 開頁的角度（謎面） */
  start: { yaw: number; pitch: number };
  /** 接近時吸過去的角度，遮過（playerHtml 的 hush）；空字串＝不吸 */
  pulls: string;
  /** 寫出目前的角度（頁面上的一行與 data-yaw、data-pitch） */
  showAngle: boolean;
  /** 畫面高度裝得下幾格 */
  view: number;
  /** 加密的文字（一個答案一份） */
  sealed: SealedText[];
  words: {
    wrong: string;
    checking: string;
    empty: string;
    noCrypto: string;
    noWebgl: string;
  };
}

export interface PlayerKit {
  unpack: (packed: string, total: number, slab: number) => Uint8Array;
  surface: (
    cells: ArrayLike<number>,
    nx: number,
    ny: number,
    nz: number,
    smooth: boolean,
  ) => Surface;
  open: (code: string, sealed: SealedText) => Promise<string | null>;
  tidy: (text: string) => string;
  angle: (yaw: number, pitch: number) => string;
  unhush: (text: string) => { yaw: number; pitch: number }[];
}

/** 解開 hush 遮過的角度。只是讓人打開原始碼時不會一眼看到，不是保密 */
export function unhush(text: string): { yaw: number; pitch: number }[] {
  if (!text) return [];
  const plain = Array.from(atob(text), (c, i) =>
    String.fromCharCode(c.charCodeAt(0) ^ ((i * 37 + 91) & 255)),
  ).join('');
  return plain.split(';').map((one) => {
    const [yaw, pitch] = one.split(',').map(Number);
    return { yaw, pitch };
  });
}

export function mountPlayer(root: HTMLElement, cfg: PlayerConfig, kit: PlayerKit): void {
  const part = <T extends HTMLElement>(name: string): T | null =>
    root.querySelector<T>(`[data-part="${name}"]`);
  const canvas = part<HTMLCanvasElement>('canvas');
  const angle = part('angle');
  if (!canvas) return;
  const [nx, ny, nz] = cfg.dims;
  const long = Math.max(nx, ny, nz);
  let yaw = cfg.start.yaw;
  let pitch = cfg.start.pitch;
  let zoom = 1;
  const still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 畫面 ---------- */
  type Gl = WebGLRenderingContext;
  let gl: Gl | null = null;
  let count = 0;
  let program: WebGLProgram | null = null;
  const surface = kit.surface(kit.unpack(cfg.cells, nx * ny * nz, nx * ny), nx, ny, nz, cfg.smooth);
  const setup = () => {
    const wish = { alpha: true, antialias: true, preserveDrawingBuffer: true };
    gl = (canvas.getContext('webgl2', wish) ?? canvas.getContext('webgl', wish)) as Gl | null;
    if (!gl) return false;
    const g = gl;
    if (!('drawBuffers' in g)) g.getExtension('OES_element_index_uint');
    const p = g.createProgram() as WebGLProgram;
    const sources: [number, string][] = [
      [g.VERTEX_SHADER, cfg.vertex],
      [g.FRAGMENT_SHADER, cfg.fragment],
    ];
    for (const [type, text] of sources) {
      const s = g.createShader(type) as WebGLShader;
      g.shaderSource(s, text);
      g.compileShader(s);
      g.attachShader(p, s);
    }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return false;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL 的 useProgram，不是 React 的 hook
    g.useProgram(p);
    program = p;
    const feed = (name: string, data: ArrayBufferView<ArrayBuffer>, n: number, type: number) => {
      const at = g.getAttribLocation(p, name);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
      if (at < 0) return;
      g.enableVertexAttribArray(at);
      g.vertexAttribPointer(at, n, type, name === 'normal', 0, 0);
    };
    feed('position', surface.position, 3, g.SHORT);
    feed('normal', surface.normal, 3, g.BYTE);
    feed('plinth', surface.plinth, 1, g.UNSIGNED_BYTE);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, surface.index, g.STATIC_DRAW);
    count = surface.index.length;
    for (const [name, value] of Object.entries(cfg.shade)) {
      const at = g.getUniformLocation(p, name);
      if (typeof value === 'number') g.uniform1f(at, value);
      else if (value.length === 4) g.uniform4fv(at, value);
      else g.uniform3fv(at, value);
    }
    g.enable(g.DEPTH_TEST);
    g.clearColor(0, 0, 0, 0);
    return true;
  };

  const draw = () => {
    if (!gl || !program) return;
    const g = gl;
    const w = Math.max(1, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)));
    const h = Math.max(1, Math.round(canvas.clientHeight * Math.min(2, devicePixelRatio || 1)));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    g.viewport(0, 0, w, h);
    const a = (yaw * Math.PI) / 180;
    const b = (pitch * Math.PI) / 180;
    const right = [Math.cos(a), Math.sin(a), 0];
    const up = [-Math.sin(a) * Math.sin(b), Math.cos(a) * Math.sin(b), Math.cos(b)];
    const eye = [Math.sin(a) * Math.cos(b), -Math.cos(a) * Math.cos(b), Math.sin(b)];
    const k = 1 / (long * surface.unit);
    const mid = [nx / 2, ny / 2, nz / 2];
    const back = (row: number[]) => -(row[0] * mid[0] + row[1] * mid[1] + row[2] * mid[2]) / long;
    const model: number[] = [];
    for (let c = 0; c < 3; c++) model.push(right[c] * k, up[c] * k, eye[c] * k, 0);
    model.push(back(right), back(up), back(eye), 1);
    const half = cfg.view / long / 2 / zoom;
    const tall = Math.max(1, h / w);
    const wide = Math.max(1, w / h);
    g.uniformMatrix4fv(g.getUniformLocation(program, 'modelViewMatrix'), false, model);
    g.uniformMatrix4fv(g.getUniformLocation(program, 'projectionMatrix'), false, [
      1 / (half * wide),
      0,
      0,
      0,
      0,
      1 / (half * tall),
      0,
      0,
      0,
      0,
      -0.5,
      0,
      0,
      0,
      0,
      1,
    ]);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.drawElements(g.TRIANGLES, count, g.UNSIGNED_INT, 0);
    if (!cfg.showAngle) return;
    root.dataset.yaw = yaw.toFixed(2);
    root.dataset.pitch = pitch.toFixed(2);
    if (angle) angle.textContent = kit.angle(yaw, pitch);
  };
  let queued = 0;
  const redraw = () => {
    if (!queued)
      queued = requestAnimationFrame(() => {
        queued = 0;
        draw();
      });
  };
  const wrap = (v: number) => {
    const t = (((v + 180) % 360) + 360) % 360;
    return t === 0 ? 180 : t - 180;
  };
  const aim = (y: number, p: number) => {
    yaw = wrap(y);
    pitch = Math.max(-90, Math.min(90, p));
    redraw();
  };

  /* ---------- 轉動 ---------- */
  let glide = 0;
  const halt = () => {
    cancelAnimationFrame(glide);
    glide = 0;
  };
  const glideTo = (goal: { yaw: number; pitch: number }) => {
    halt();
    const from = { yaw, pitch };
    const to = goal.yaw + Math.round((from.yaw - goal.yaw) / 360) * 360;
    if (still) {
      aim(to, goal.pitch);
      return;
    }
    const t0 = performance.now();
    const move = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / 260));
      const e = 1 - (1 - t) ** 3;
      aim(from.yaw + (to - from.yaw) * e, from.pitch + (goal.pitch - from.pitch) * e);
      glide = t < 1 ? requestAnimationFrame(move) : 0;
    };
    glide = requestAnimationFrame(move);
  };
  /** 接近答案的角度時對正 */
  const goals = kit.unhush(cfg.pulls);
  const settle = (reach: number) => {
    for (const goal of goals) {
      const dy = Math.abs(wrap(yaw - goal.yaw));
      const dp = Math.abs(pitch - goal.pitch);
      if (Math.max(dy, dp) > reach || (dy < 0.01 && dp < 0.01)) continue;
      glideTo(goal);
      return;
    }
  };
  const fingers = new Map<number, [number, number]>();
  let spread = 0;
  const gap = () => {
    const [p, q] = [...fingers.values()];
    return Math.hypot(p[0] - q[0], p[1] - q[1]);
  };
  const magnify = (v: number) => {
    zoom = Math.max(0.6, Math.min(5, v));
    redraw();
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    halt();
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) spread = gap();
  });
  canvas.addEventListener('pointermove', (e) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) {
      const now = gap();
      if (spread > 0) magnify((zoom * now) / spread);
      spread = now;
      return;
    }
    const speed = 180 / Math.max(200, canvas.clientHeight);
    aim(yaw - (e.clientX - last[0]) * speed, pitch + (e.clientY - last[1]) * speed);
  });
  const lift = (e: PointerEvent) => {
    if (fingers.delete(e.pointerId) && !fingers.size) settle(9);
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && document.activeElement !== canvas) return;
      e.preventDefault();
      magnify(zoom * Math.exp(Math.max(-0.3, Math.min(0.3, -e.deltaY * 0.0015))));
    },
    { passive: false },
  );
  canvas.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const s = e.shiftKey ? 15 : 5;
    const act: Record<string, () => void> = {
      /* 方向鍵是「看的人往哪邊走」：→ 走到右邊、↑ 走到上面 */
      ArrowLeft: () => aim(yaw - s, pitch),
      ArrowRight: () => aim(yaw + s, pitch),
      ArrowUp: () => aim(yaw, pitch + s),
      ArrowDown: () => aim(yaw, pitch - s),
      '+': () => magnify(zoom * 1.2),
      '=': () => magnify(zoom * 1.2),
      '-': () => magnify(zoom / 1.2),
      Home: () => {
        zoom = 1;
        glideTo(cfg.start);
      },
    };
    const go = act[e.key];
    if (!go) return;
    e.preventDefault();
    if (e.key !== 'Home') halt();
    go();
  });
  canvas.addEventListener('keyup', (e) => {
    if (e.key.startsWith('Arrow')) settle(3);
  });
  const press = (name: string, fn: () => void) => part(name)?.addEventListener('click', fn);
  press('reset', () => {
    zoom = 1;
    glideTo(cfg.start);
  });
  press('closer', () => magnify(zoom * 1.25));
  press('farther', () => magnify(zoom / 1.25));

  /* ---------- 答案 ---------- */
  const form = part<HTMLFormElement>('form');
  const box = part<HTMLInputElement>('answer');
  const says = part('says');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!box || !says) return;
    const text = kit.tidy(box.value);
    if (!text) {
      says.textContent = cfg.words.empty;
      return;
    }
    if (!window.crypto?.subtle) {
      says.textContent = cfg.words.noCrypto;
      return;
    }
    says.textContent = cfg.words.checking;
    Promise.all(cfg.sealed.map((s) => kit.open(text, s))).then((all) => {
      const found = all.find((v) => v !== null);
      if (found === undefined || found === null) {
        says.textContent = cfg.words.wrong;
        box.select();
        return;
      }
      says.textContent = '';
      form.hidden = true;
      const reveal = part('reveal');
      const out = part('ending');
      if (out) out.textContent = found;
      if (reveal) {
        reveal.hidden = false;
        reveal.focus();
      }
      root.dataset.solved = '1';
    });
  });

  /* ---------- 開始 ---------- */
  if (!setup()) {
    const note = part('noWebgl');
    if (note) {
      note.textContent = cfg.words.noWebgl;
      note.hidden = false;
    }
    return;
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    program = null;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (setup()) draw();
  });
  if (window.ResizeObserver) new ResizeObserver(redraw).observe(canvas);
  else window.addEventListener('resize', redraw);
  draw();
  root.dataset.ready = '1';
}
