/**
 * 調查熱點圖的遊玩畫面（規格 3.2、3.3）：場景與熱點、線索卡、已找到的線索、進度、顯示所有熱點、重來、記住進度。
 *
 * 工具的試玩、分享連結的畫面、匯出的互動 HTML 用的是**同一份**：匯出時 `mountClueMap.toString()` 原樣放進 `<script>`。
 * 所以這個函式**不可以用到函式外面的任何東西**（import、模組層的常數與函式）；型別宣告會在編譯時拿掉，可以放在外面。
 * 介面文字、圖片網址、設定都從 `cfg` 帶入；使用者的文字一律用 `textContent`。
 * 出現條件的規則（`unlocked`）在 model.ts 的 `isUnlocked` 有一份一樣的，單元測試比對。
 */

export interface PlaySpot {
  id: string;
  /** 編號（從 1 開始） */
  n: number;
  name: string;
  shape: 'rect' | 'ellipse';
  /** 相對於場景圖的 %（左上角與大小） */
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  check: string;
  /** 圖片表的索引（-1：沒有圖片） */
  image: number;
  /** 出現條件：要先找到的熱點代號（空＝一開始就看得到） */
  req: string[];
  mode: 'all' | 'any';
  hidden: boolean;
}

export interface PlayLook {
  theme: 'dark' | 'light';
  marker: 'outline' | 'pin' | 'none';
  accent: string;
  /** 熱點顏色上的文字色（編號圓標） */
  accentFg: string;
  foundColor: string;
  foundFg: string;
  foundMark: 'both' | 'check' | 'color' | 'none';
  names: boolean;
  progress: 'count' | 'found' | 'off';
  reveal: boolean;
}

export interface PlayPano {
  yaw: number;
  pitch: number;
  fov: number;
}

export interface PlayLabels {
  region: string;
  sceneLabel: string;
  sceneAlt: string;
  empty: string;
  noClue: string;
  check: string;
  close: string;
  cardLabel: string;
  clue: string;
  progress: string;
  progressFound: string;
  complete: string;
  reveal: string;
  reset: string;
  resetConfirm: string;
  foundTitle: string;
  foundEmpty: string;
  unlocked: string;
  lockedHint: string;
  anyOf: string;
  foundSuffix: string;
  spotDefault: string;
  panoLabel: string;
  panoHint: string;
  zoomIn: string;
  zoomOut: string;
}

export interface ClueMapConfig {
  title: string;
  intro: string;
  /** 圖片表（src；同一張只放一份） */
  images: string[];
  /** 場景圖在圖片表裡的索引（-1：沒有圖） */
  scene: number;
  /** 場景是 360 度全景圖：一開始看的方向與視角（度） */
  pano?: PlayPano;
  spots: PlaySpot[];
  look: PlayLook;
  labels: PlayLabels;
  /** 進度的儲存鍵（null：不記） */
  storageKey: string | null;
  /** 一開始就已經找到的（試玩重新掛載時帶回進度；給了就不讀儲存） */
  initialFound?: string[];
  /** 一開始就開著「顯示所有熱點」、翻開的線索卡（試玩重新掛載時帶回） */
  initialReveal?: boolean;
  initialOpen?: string | null;
}

export interface ClueMapState {
  found: string[];
  revealing: boolean;
  /** 翻開的線索卡（熱點代號；沒有時 null） */
  open: string | null;
}

export interface ClueMapHooks {
  onChange?: (state: ClueMapState) => void;
}

export interface ClueMapHandle {
  /** 清除所有找到（不經過確認） */
  reset(): void;
  /** 顯示／隱藏所有熱點 */
  setReveal(on: boolean): void;
  isRevealing(): boolean;
  /** 已找到的熱點代號（找到的先後順序） */
  found(): string[];
  /** 翻出某個熱點的線索卡（沒找到的不會翻；null：關閉） */
  open(id: string | null): void;
  /** 360 度場景目前看的方向（平面圖時 null） */
  view(): PlayPano | null;
  destroy(): void;
}

export function mountClueMap(
  root: HTMLElement,
  cfg: ClueMapConfig,
  hooks?: ClueMapHooks,
): ClueMapHandle {
  const doc = root.ownerDocument;
  const L = cfg.labels;
  const look = cfg.look;
  const spots = cfg.spots;
  const byId: Record<string, PlaySpot> = {};
  for (const s of spots) byId[s.id] = s;

  /* ---------- 狀態 ---------- */
  let found: string[] = [];
  let foundSet: Record<string, boolean> = {};
  let revealing = !!cfg.initialReveal;
  let current: string | null = null;
  let lastFocus: HTMLElement | null = null;
  let resetTimer: ReturnType<typeof setTimeout> | null = null;
  let noteTimer: ReturnType<typeof setTimeout> | null = null;
  const flashTimers: Record<string, ReturnType<typeof setTimeout>> = {};
  let alive = true;

  const fmt = (t: string, o: Record<string, string | number>): string =>
    t.replace(/\{(\w+)\}/g, (_m, k: string) => (k in o ? String(o[k]) : ''));
  const nameOf = (s: PlaySpot): string => s.name || fmt(L.spotDefault, { n: s.n });

  /** 條件成立：all＝要求的熱點全部已找到；any＝至少一個已找到；沒有條件＝成立 */
  const unlocked = (s: PlaySpot): boolean => {
    const r = s.req;
    if (!r.length) return true;
    let n = 0;
    for (const id of r) if (foundSet[id]) n++;
    return s.mode === 'any' ? n > 0 : n === r.length;
  };
  const visible = (s: PlaySpot): boolean => !!foundSet[s.id] || unlocked(s);

  /** 線索文字分段：空行分段，段內的換行保留 */
  const splitParas = (t: string): string[] =>
    String(t || '')
      .replace(/\r\n?/g, '\n')
      .split(/\n[ \t]*\n(?:[ \t]*\n)*/)
      .map((p) => p.replace(/^\n+|\n+$/g, ''))
      .filter((p) => p.trim() !== '');

  /* ---------- 進度的儲存 ---------- */
  const save = (): void => {
    if (!cfg.storageKey) return;
    try {
      if (found.length) localStorage.setItem(cfg.storageKey, JSON.stringify({ v: 1, found }));
      else localStorage.removeItem(cfg.storageKey);
    } catch (_e) {
      /* 記不下來（隱私模式等）時照常玩 */
    }
  };
  const loadSaved = (): string[] => {
    if (cfg.initialFound) return cfg.initialFound;
    if (!cfg.storageKey) return [];
    try {
      const raw = localStorage.getItem(cfg.storageKey);
      if (!raw) return [];
      const d = JSON.parse(raw);
      return d && d.v === 1 && Array.isArray(d.found) ? d.found : [];
    } catch (_e) {
      return [];
    }
  };
  for (const id of loadSaved()) {
    if (typeof id === 'string' && byId[id] && !foundSet[id]) {
      foundSet[id] = true;
      found.push(id);
    }
  }

  if (cfg.initialOpen && byId[cfg.initialOpen] && foundSet[cfg.initialOpen])
    current = cfg.initialOpen;

  /* ---------- 畫面 ---------- */
  const el = (tag: string, cls?: string, text?: string): HTMLElement => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const button = (cls: string, text?: string): HTMLButtonElement => {
    const b = el('button', cls, text) as HTMLButtonElement;
    b.type = 'button';
    return b;
  };
  const CHECK_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  root.textContent = '';
  root.classList.add('cm');
  root.setAttribute('data-cm', 'root');
  root.setAttribute('data-theme', look.theme);
  root.setAttribute('data-marker', look.marker);
  root.setAttribute('data-found-mark', look.foundMark);
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', cfg.title || L.region);
  root.style.setProperty('--cm-accent', look.accent);
  root.style.setProperty('--cm-accent-fg', look.accentFg);
  root.style.setProperty('--cm-found', look.foundColor);
  root.style.setProperty('--cm-found-fg', look.foundFg);

  if (cfg.title || cfg.intro) {
    const head = el('header', 'cm-head');
    if (cfg.title) head.appendChild(el('h2', 'cm-title', cfg.title));
    if (cfg.intro) head.appendChild(el('p', 'cm-intro', cfg.intro));
    root.appendChild(head);
  }

  const bar = el('div', 'cm-bar');
  const progressEl = el('span', 'cm-progress');
  progressEl.setAttribute('role', 'status');
  const noteEl = el('span', 'cm-note');
  noteEl.setAttribute('role', 'status');
  const tools = el('div', 'cm-tools');
  const revealBtn = button('cm-btn cm-reveal', L.reveal);
  revealBtn.setAttribute('aria-pressed', 'false');
  const resetBtn = button('cm-btn cm-reset', L.reset);
  if (look.reveal) tools.appendChild(revealBtn);
  tools.appendChild(resetBtn);
  if (look.progress !== 'off') bar.appendChild(progressEl);
  bar.appendChild(noteEl);
  bar.appendChild(tools);
  root.appendChild(bar);

  const main = el('div', 'cm-main');
  const scene = el('div', 'cm-scene');
  scene.setAttribute('role', 'group');
  scene.setAttribute('aria-label', L.sceneLabel);
  scene.setAttribute('data-cm', 'scene');
  const sceneSrc = cfg.scene >= 0 ? cfg.images[cfg.scene] : '';
  if (sceneSrc) {
    const img = el('img', 'cm-img') as HTMLImageElement;
    img.alt = L.sceneAlt;
    img.draggable = false;
    img.src = sceneSrc;
    scene.appendChild(img);
  } else {
    scene.appendChild(el('div', 'cm-blank'));
  }
  const layer = el('div', 'cm-layer');
  const tagLayer = el('div', 'cm-tags');
  tagLayer.setAttribute('aria-hidden', 'true');

  interface SpotNode {
    btn: HTMLButtonElement;
    tag: HTMLElement;
    dot: HTMLElement;
    ring: HTMLElement;
    mark: HTMLElement;
    badge: HTMLElement;
    lockedHint: string;
  }
  const nodes: Record<string, SpotNode> = {};
  for (const s of spots) {
    const btn = button('cm-spot');
    btn.setAttribute('data-spot', s.id);
    btn.setAttribute('data-shape', s.shape);
    btn.style.left = `${s.x + s.w / 2}%`;
    btn.style.top = `${s.y + s.h / 2}%`;
    btn.style.width = `${s.w}%`;
    btn.style.height = `${s.h}%`;
    const ring = el('span', 'cm-ring');
    const dot = el('span', 'cm-dot');
    const mark = el('span', 'cm-mark');
    mark.innerHTML = CHECK_SVG;
    const badge = el('span', 'cm-badge', String(s.n));
    btn.append(ring, dot, mark, badge);
    const tag = el('span', 'cm-tag', nameOf(s));
    tag.style.left = `${s.x + s.w / 2}%`;
    tag.style.top = `${s.y}%`;
    const names = s.req
      .map((id) => byId[id])
      .filter(Boolean)
      .map((r) => nameOf(r));
    const lockedHint = fmt(L.lockedHint, {
      names:
        s.mode === 'any' && names.length > 1
          ? fmt(L.anyOf, { names: names.join('、') })
          : names.join('、'),
    });
    nodes[s.id] = { btn, tag, dot, ring, mark, badge, lockedHint };
    btn.addEventListener('click', (e) => {
      if (visible(s)) activate(s, btn);
      else passThrough(e);
    });
    layer.appendChild(btn);
    tagLayer.appendChild(tag);
  }
  scene.append(layer, tagLayer);

  /* ---------- 360 度場景：WebGL 把等距柱狀圖投影成眼前的畫面，熱點的位置每次跟著算 ---------- */
  let view: PlayPano | null = null;
  let lookAt: (s: PlaySpot) => void = () => {};
  let stopPano: () => void = () => {};

  const startPano = (src: string, start: PlayPano): void => {
    const flatImg = scene.querySelector('.cm-img') as HTMLImageElement;
    const canvas = el('canvas', 'cm-pano') as HTMLCanvasElement;
    const opts = { antialias: false, preserveDrawingBuffer: true };
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = (canvas.getContext('webgl2', opts) ||
        canvas.getContext('webgl', opts)) as WebGLRenderingContext | null;
    } catch (_e) {
      gl = null;
    }
    /* 沒有 WebGL：照平面圖玩 */
    if (!gl) return;
    const g = gl;
    const RAD = Math.PI / 180;
    const v: PlayPano = { yaw: start.yaw, pitch: start.pitch, fov: start.fov };
    let vspan = Math.PI;
    let ready = false;
    let frame = 0;
    let anim = 0;
    let dragged = false;

    const shader = (type: number, code: string): WebGLShader => {
      const s = g.createShader(type) as WebGLShader;
      g.shaderSource(s, code);
      g.compileShader(s);
      return s;
    };
    const prog = g.createProgram() as WebGLProgram;
    g.attachShader(
      prog,
      shader(
        g.VERTEX_SHADER,
        'attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}',
      ),
    );
    g.attachShader(
      prog,
      shader(
        g.FRAGMENT_SHADER,
        'precision highp float;varying vec2 q;uniform sampler2D t;uniform vec4 c;uniform float vs;' +
          'void main(){vec3 r=normalize(vec3(q.x,q.y*c.y,c.x));float cp=cos(c.w),sp=sin(c.w);' +
          'float y=r.y*cp+r.z*sp;float z=r.z*cp-r.y*sp;float lon=atan(r.x,z)+c.z;float v=.5-asin(clamp(y,-1.,1.))/vs;' +
          'if(v<0.||v>1.){gl_FragColor=vec4(.04,.05,.06,1.);return;}' +
          'gl_FragColor=vec4(texture2D(t,vec2(fract(lon/6.283185307+.5),v)).rgb,1.);}',
      ),
    );
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL 的函式，不是 React 的 hook
    g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, 'p');
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const uC = g.getUniformLocation(prog, 'c');
    const uV = g.getUniformLocation(prog, 'vs');

    const clampView = (): void => {
      v.yaw = ((((v.yaw + 180) % 360) + 360) % 360) - 180;
      v.fov = Math.min(110, Math.max(35, v.fov));
      const up = Math.max(0, vspan / RAD / 2 - v.fov / 3);
      v.pitch = Math.min(up, Math.max(-up, v.pitch));
    };

    /** 圖上的 % → 畫面上的 px；在背後時 null */
    const project = (px: number, py: number, W: number, H: number): [number, number] | null => {
      const lon = (px / 100 - 0.5) * Math.PI * 2 - v.yaw * RAD;
      const lat = (0.5 - py / 100) * vspan;
      const x = Math.sin(lon) * Math.cos(lat);
      const y0 = Math.sin(lat);
      const z0 = Math.cos(lon) * Math.cos(lat);
      const p = v.pitch * RAD;
      const y = y0 * Math.cos(p) - z0 * Math.sin(p);
      const z = z0 * Math.cos(p) + y0 * Math.sin(p);
      if (z < 0.08) return null;
      const k = W / 2 / Math.tan((v.fov * RAD) / 2);
      return [W / 2 + (x / z) * k, H / 2 - (y / z) * k];
    };

    const place = (W: number, H: number): void => {
      for (const s of spots) {
        const nd = nodes[s.id];
        const cx = s.x + s.w / 2;
        const cy = s.y + s.h / 2;
        let x0 = 1e9;
        let x1 = -1e9;
        let y0 = 1e9;
        let y1 = -1e9;
        let ok = !!project(cx, cy, W, H);
        for (let i = 0; ok && i <= 4; i++)
          for (const pt of [
            project(s.x + (s.w * i) / 4, s.y, W, H),
            project(s.x + (s.w * i) / 4, s.y + s.h, W, H),
            project(s.x, s.y + (s.h * i) / 4, W, H),
            project(s.x + s.w, s.y + (s.h * i) / 4, W, H),
          ]) {
            /* 一部分在背後：那一邊算到畫面外 */
            if (!pt) continue;
            x0 = Math.min(x0, Math.max(-W, pt[0]));
            x1 = Math.max(x1, Math.min(2 * W, pt[0]));
            y0 = Math.min(y0, Math.max(-H, pt[1]));
            y1 = Math.max(y1, Math.min(2 * H, pt[1]));
          }
        if (x1 < 4 || x0 > W - 4 || y1 < 4 || y0 > H - 4) ok = false;
        nd.btn.toggleAttribute('data-off', !ok);
        nd.tag.toggleAttribute('data-off', !ok);
        const b = nd.btn.style;
        /* 看不到的放在中央（透明、點不到）：鍵盤移到它時畫面轉過去 */
        b.left = ok ? `${(x0 + x1) / 2}px` : '50%';
        b.top = ok ? `${(y0 + y1) / 2}px` : '50%';
        b.width = ok ? `${x1 - x0}px` : '28px';
        b.height = ok ? `${y1 - y0}px` : '28px';
        if (ok) {
          nd.tag.style.left = `${(x0 + x1) / 2}px`;
          nd.tag.style.top = `${Math.max(0, y0)}px`;
        }
      }
    };

    const paint = (): void => {
      frame = 0;
      if (!alive || !ready) return;
      const W = scene.clientWidth;
      const H = scene.clientHeight;
      if (!W || !H) return;
      const d = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
      const cw = Math.round(W * d);
      const ch = Math.round(H * d);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      clampView();
      g.viewport(0, 0, cw, ch);
      g.uniform4f(uC, 1 / Math.tan((v.fov * RAD) / 2), H / W, v.yaw * RAD, v.pitch * RAD);
      g.uniform1f(uV, vspan);
      g.drawArrays(g.TRIANGLES, 0, 3);
      place(W, H);
      scene.setAttribute(
        'data-view',
        `${Math.round(v.yaw)},${Math.round(v.pitch)},${Math.round(v.fov)}`,
      );
    };
    const redraw = (): void => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const hint = el('div', 'cm-pano-hint', L.panoHint);
    const moved = (): void => {
      hint.setAttribute('data-done', '1');
      redraw();
    };

    lookAt = (s) => {
      if (!ready) return;
      const yaw = ((s.x + s.w / 2) / 100 - 0.5) * 360;
      const pitch = ((0.5 - (s.y + s.h / 2) / 100) * vspan) / RAD;
      const y0 = v.yaw;
      const p0 = v.pitch;
      const dy = ((((yaw - y0 + 180) % 360) + 360) % 360) - 180;
      cancelAnimationFrame(anim);
      if (
        typeof matchMedia === 'function' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        v.yaw = yaw;
        v.pitch = pitch;
        moved();
        return;
      }
      const t0 = performance.now();
      const step = (now: number): void => {
        const t = Math.min(1, Math.max(0, (now - t0) / 400));
        const k = 1 - (1 - t) ** 3;
        v.yaw = y0 + dy * k;
        v.pitch = p0 + (pitch - p0) * k;
        moved();
        if (t < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    };

    /* 拖曳轉頭、兩指縮放；移動超過 4 px 才算拖曳（不然是點熱點） */
    const pointers: Record<number, [number, number]> = {};
    let last: [number, number] | null = null;
    let travel = 0;
    let pinch = 0;
    const gap = (): number => {
      const p = Object.keys(pointers).map((k) => pointers[Number(k)]);
      return p.length === 2 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0;
    };
    const onDown = (e: PointerEvent): void => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('.cm-pano-tools')) return;
      cancelAnimationFrame(anim);
      pointers[e.pointerId] = [e.clientX, e.clientY];
      last = [e.clientX, e.clientY];
      travel = 0;
      dragged = false;
      pinch = gap();
    };
    const onMove = (e: PointerEvent): void => {
      if (!pointers[e.pointerId] || !last) return;
      pointers[e.pointerId] = [e.clientX, e.clientY];
      const now = gap();
      if (now && pinch) {
        v.fov *= pinch / now;
        pinch = now;
        dragged = true;
        moved();
        return;
      }
      const dx = e.clientX - last[0];
      const dy = e.clientY - last[1];
      travel += Math.abs(dx) + Math.abs(dy);
      if (travel < 5 && !dragged) return;
      if (!dragged) {
        dragged = true;
        scene.setAttribute('data-dragging', '1');
        if (scene.setPointerCapture) scene.setPointerCapture(e.pointerId);
      }
      last = [e.clientX, e.clientY];
      const k = v.fov / Math.max(1, scene.clientWidth);
      v.yaw -= dx * k;
      v.pitch += dy * k;
      moved();
    };
    const onUp = (e: PointerEvent): void => {
      delete pointers[e.pointerId];
      const rest = Object.keys(pointers).map((k) => pointers[Number(k)]);
      last = rest.length ? rest[0] : null;
      pinch = 0;
      scene.removeAttribute('data-dragging');
    };
    const onClick = (e: MouseEvent): void => {
      if (!dragged || !e.detail) return;
      dragged = false;
      e.stopPropagation();
      e.preventDefault();
    };
    const zoom = (k: number): void => {
      v.fov *= k;
      moved();
    };
    const onWheel = (e: WheelEvent): void => {
      /* 點過場景（焦點在這裡）或按著 Ctrl 才縮放，不然照常捲動頁面 */
      if (!e.ctrlKey && (root.getRootNode() as Document).activeElement !== scene) return;
      e.preventDefault();
      zoom(e.deltaY > 0 ? 1.08 : 1 / 1.08);
    };
    const onPanoKey = (e: KeyboardEvent): void => {
      if (e.target !== scene) return;
      const s = v.fov / 8;
      if (e.key === 'ArrowLeft') v.yaw -= s;
      else if (e.key === 'ArrowRight') v.yaw += s;
      else if (e.key === 'ArrowUp') v.pitch += s;
      else if (e.key === 'ArrowDown') v.pitch -= s;
      else if (e.key === '+' || e.key === '=') v.fov /= 1.15;
      else if (e.key === '-') v.fov *= 1.15;
      else return;
      e.preventDefault();
      moved();
    };
    const onFocus = (e: FocusEvent): void => {
      const b = (e.target as HTMLElement).closest?.('[data-off]');
      const s = b ? byId[b.getAttribute('data-spot') || ''] : null;
      if (s) lookAt(s);
    };

    const picture = new Image();
    if (/^https?:/i.test(src)) picture.crossOrigin = 'anonymous';
    picture.onload = () => {
      if (!alive) return;
      const max = Math.min(8192, g.getParameter(g.MAX_TEXTURE_SIZE) as number);
      let tex: HTMLImageElement | HTMLCanvasElement = picture;
      const big = Math.max(picture.naturalWidth, picture.naturalHeight);
      if (big > max) {
        const c = doc.createElement('canvas');
        c.width = Math.round((picture.naturalWidth * max) / big);
        c.height = Math.round((picture.naturalHeight * max) / big);
        const x = c.getContext('2d');
        if (x) x.drawImage(picture, 0, 0, c.width, c.height);
        tex = c;
      }
      try {
        g.bindTexture(g.TEXTURE_2D, g.createTexture());
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, tex);
      } catch (_e) {
        /* 圖片的網站不允許讀取：照平面圖玩 */
        return;
      }
      const wide =
        typeof WebGL2RenderingContext !== 'undefined' && g instanceof WebGL2RenderingContext;
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wide ? g.REPEAT : g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      vspan = Math.min(Math.PI, (Math.PI * 2 * picture.naturalHeight) / picture.naturalWidth);
      ready = true;
      view = v;
      flatImg.style.display = 'none';
      scene.setAttribute('data-pano', '1');
      scene.setAttribute('aria-label', L.panoLabel);
      scene.tabIndex = 0;
      scene.insertBefore(canvas, layer);
      const box = el('div', 'cm-pano-tools');
      const plus = button('', '＋');
      plus.setAttribute('aria-label', L.zoomIn);
      plus.addEventListener('click', () => zoom(1 / 1.25));
      const minus = button('', '－');
      minus.setAttribute('aria-label', L.zoomOut);
      minus.addEventListener('click', () => zoom(1.25));
      box.append(plus, minus);
      scene.append(hint, box);
      scene.addEventListener('pointerdown', onDown);
      scene.addEventListener('pointermove', onMove);
      scene.addEventListener('pointerup', onUp);
      scene.addEventListener('pointercancel', onUp);
      scene.addEventListener('click', onClick, true);
      scene.addEventListener('wheel', onWheel, { passive: false });
      scene.addEventListener('keydown', onPanoKey);
      scene.addEventListener('focusin', onFocus);
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(redraw);
        ro.observe(scene);
        stopPano = () => {
          ro.disconnect();
          cancelAnimationFrame(frame);
          cancelAnimationFrame(anim);
          const lose = g.getExtension('WEBGL_lose_context');
          if (lose) lose.loseContext();
        };
      }
      paint();
    };
    picture.src = src;
  };
  if (cfg.pano && sceneSrc) startPano(sceneSrc, cfg.pano);

  const side = el('aside', 'cm-side');
  const card = el('section', 'cm-card');
  card.setAttribute('data-cm', 'card');
  card.setAttribute('aria-live', 'polite');
  card.setAttribute('aria-label', L.cardLabel);
  const foundBox = el('section', 'cm-found');
  foundBox.setAttribute('data-cm', 'found');
  /* 已找到的清單：標題、空狀態、清單各一個，項目只增不減（重來時才全部拿掉），開線索卡時不重建，鍵盤的焦點才不會掉 */
  const foundTitleEl = el('h3', 'cm-found-title');
  const foundEmptyEl = el('p', 'cm-found-empty', L.foundEmpty);
  const foundList = el('ol', 'cm-found-list');
  const foundItems: Record<string, HTMLButtonElement> = {};
  foundBox.appendChild(foundTitleEl);
  side.append(card, foundBox);
  main.append(scene, side);
  root.appendChild(main);

  /* ---------- 繪製 ---------- */
  const renderProgress = (): void => {
    const total = spots.length;
    const complete = total > 0 && found.length === total;
    root.toggleAttribute('data-complete', complete);
    if (look.progress === 'off') return;
    progressEl.textContent = complete
      ? L.complete
      : look.progress === 'count'
        ? fmt(L.progress, { n: found.length, m: total })
        : fmt(L.progressFound, { n: found.length });
  };

  const renderSpots = (): void => {
    for (const s of spots) {
      const nd = nodes[s.id];
      const isFound = !!foundSet[s.id];
      const open = isFound || unlocked(s);
      const state = isFound ? 'found' : open ? 'ready' : 'locked';
      const secret = s.hidden && state === 'ready';
      let vis = 'none';
      let tone = 'accent';
      let dashed = false;
      let check = false;
      if (state === 'locked') {
        if (revealing) {
          vis = 'ring';
          tone = 'locked';
          dashed = true;
        }
      } else if (state === 'found') {
        if (look.foundMark === 'none') {
          if (!(s.hidden || look.marker === 'none')) vis = look.marker === 'pin' ? 'dot' : 'ring';
          else if (revealing) vis = 'ring';
          dashed = s.hidden && vis !== 'none';
        } else {
          vis = look.marker === 'pin' ? 'dot' : 'ring';
          tone = look.foundMark === 'check' ? 'accent' : 'found';
          check = look.foundMark === 'both' || look.foundMark === 'check';
        }
      } else if (s.hidden || look.marker === 'none') {
        if (revealing) {
          vis = 'ring';
          dashed = s.hidden;
        }
      } else {
        vis = look.marker === 'pin' ? 'dot' : 'ring';
      }
      const b = nd.btn;
      b.setAttribute('data-state', state);
      b.setAttribute('data-vis', vis);
      b.setAttribute('data-tone', tone);
      if (dashed) b.setAttribute('data-dashed', '1');
      else b.removeAttribute('data-dashed');
      if (check) b.setAttribute('data-check', '1');
      else b.removeAttribute('data-check');
      if (s.hidden) b.setAttribute('data-hidden', '1');
      else b.removeAttribute('data-hidden');
      b.toggleAttribute('data-num', revealing && vis !== 'none');
      /* 還沒解鎖：不在畫面上（顯示所有熱點時是灰色虛線，不能點） */
      const shown = state !== 'locked' || revealing;
      b.hidden = !shown;
      nd.tag.hidden = !(look.names && vis !== 'none' && state !== 'locked' && !secret);
      const interactive = state !== 'locked';
      b.setAttribute('aria-disabled', interactive ? 'false' : 'true');
      /* 隱藏熱點（沒找到）不在鍵盤順序、不給讀屏看；找到之後才是一般的按鈕 */
      if (!interactive || secret) b.tabIndex = -1;
      else b.removeAttribute('tabindex');
      if (secret) b.setAttribute('aria-hidden', 'true');
      else b.removeAttribute('aria-hidden');
      b.setAttribute('aria-label', isFound ? nameOf(s) + L.foundSuffix : nameOf(s));
      if (state === 'locked') b.title = nd.lockedHint;
      else b.removeAttribute('title');
    }
  };

  const renderFound = (): void => {
    foundTitleEl.textContent = fmt(L.foundTitle, { n: found.length });
    /* 重來之後不在清單裡的項目拿掉 */
    for (const id of Object.keys(foundItems)) {
      if (foundSet[id]) continue;
      foundItems[id].parentElement?.remove();
      delete foundItems[id];
    }
    /* 找到的順序只會往後加：新的接在最後，原本的項目不動 */
    for (const id of found) {
      let b = foundItems[id];
      if (!b) {
        const s = byId[id];
        const li = el('li');
        b = button('cm-found-item');
        b.setAttribute('data-found-item', id);
        b.append(el('span', 'cm-num', String(s.n)), el('span', 'cm-found-name', nameOf(s)));
        const item = b;
        b.addEventListener('click', () => {
          lastFocus = item;
          openCard(id);
          lookAt(s);
          flash(id);
        });
        li.appendChild(b);
        foundList.appendChild(li);
        foundItems[id] = b;
      }
      if (current === id) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
    if (found.length) {
      foundEmptyEl.remove();
      if (!foundList.parentNode) foundBox.appendChild(foundList);
    } else {
      foundList.remove();
      if (!foundEmptyEl.parentNode) foundBox.appendChild(foundEmptyEl);
    }
  };

  const renderCard = (): void => {
    card.textContent = '';
    const s = current ? byId[current] : null;
    if (!s) {
      card.setAttribute('data-empty', '1');
      card.appendChild(el('p', 'cm-empty', L.empty));
      return;
    }
    card.removeAttribute('data-empty');
    card.setAttribute('data-card', s.id);
    const head = el('div', 'cm-card-head');
    const titleBox = el('div', 'cm-card-title');
    titleBox.append(
      el('span', 'cm-kicker', fmt(L.clue, { n: s.n })),
      el('h3', 'cm-card-name', nameOf(s)),
    );
    const close = button('cm-close', '×');
    close.setAttribute('aria-label', L.close);
    close.addEventListener('click', () => closeCard());
    head.append(el('span', 'cm-num', String(s.n)), titleBox, close);
    card.appendChild(head);
    const src = s.image >= 0 ? cfg.images[s.image] : '';
    if (src) {
      const im = el('img', 'cm-card-img') as HTMLImageElement;
      im.alt = nameOf(s);
      im.src = src;
      card.appendChild(im);
    }
    const paras = splitParas(s.text);
    for (const para of paras) {
      const p = el('p', 'cm-text');
      para.split('\n').forEach((line, i) => {
        if (i) p.appendChild(doc.createElement('br'));
        p.appendChild(doc.createTextNode(line));
      });
      card.appendChild(p);
    }
    if (!paras.length && !src && !s.check) card.appendChild(el('p', 'cm-flavor', L.noClue));
    if (s.check) {
      const c = el('p', 'cm-check');
      c.append(el('strong', undefined, `${L.check}：`), doc.createTextNode(s.check));
      card.appendChild(c);
    }
  };

  const emit = (): void => {
    if (hooks?.onChange) hooks.onChange({ found: found.slice(), revealing, open: current });
  };

  const renderAll = (): void => {
    renderSpots();
    renderProgress();
    renderFound();
    renderCard();
    revealBtn.setAttribute('aria-pressed', revealing ? 'true' : 'false');
  };

  /* ---------- 動作 ---------- */
  const flash = (id: string): void => {
    const nd = nodes[id];
    if (!nd) return;
    nd.btn.removeAttribute('data-flash');
    void nd.btn.offsetWidth;
    nd.btn.setAttribute('data-flash', '1');
    if (flashTimers[id]) clearTimeout(flashTimers[id]);
    flashTimers[id] = setTimeout(() => nd.btn.removeAttribute('data-flash'), 900);
  };

  const showCardInView = (): void => {
    if (typeof card.scrollIntoView !== 'function') return;
    const a = scene.getBoundingClientRect();
    const b = card.getBoundingClientRect();
    /* 左右排列時線索卡本來就看得到 */
    if (b.top < a.bottom - 1) return;
    const reduced =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  };

  const openCard = (id: string | null): void => {
    if (id && !(byId[id] && foundSet[id])) return;
    current = id;
    renderFound();
    renderCard();
    if (id) showCardInView();
    emit();
  };

  const closeCard = (): void => {
    current = null;
    renderFound();
    renderCard();
    const target = lastFocus;
    if (target && root.contains(target) && !target.hidden && target.tabIndex !== -1) target.focus();
    emit();
  };

  const setNote = (text: string): void => {
    noteEl.textContent = text;
    if (noteTimer) clearTimeout(noteTimer);
    noteTimer = text ? setTimeout(() => (noteEl.textContent = ''), 5000) : null;
  };

  const activate = (s: PlaySpot, from: HTMLElement | null): void => {
    if (!visible(s)) return;
    lastFocus = from;
    const first = !foundSet[s.id];
    let before: Record<string, boolean> | null = null;
    if (first) {
      before = {};
      for (const o of spots) before[o.id] = visible(o);
      foundSet[s.id] = true;
      found.push(s.id);
    }
    current = s.id;
    renderAll();
    if (first && before) {
      let fresh = 0;
      for (const o of spots) if (!before[o.id] && visible(o) && !o.hidden) fresh++;
      setNote(fresh ? fmt(L.unlocked, { n: fresh }) : '');
      for (const o of spots) {
        if (!before[o.id] && visible(o)) nodes[o.id].btn.setAttribute('data-new', '1');
      }
      save();
    }
    showCardInView();
    emit();
  };

  /**
   * 還沒解鎖的熱點（顯示所有熱點時畫成灰色虛線）被點到：它不存在，點擊穿過去，
   * 由上到下找第一個看得到的熱點（沒有就沒有反應）。保留灰色熱點本身可以被指到，滑過才看得到「尚未解鎖」的說明。
   * 鍵盤或程式呼叫的 click 沒有指標位置（detail 是 0），不穿透。
   */
  const passThrough = (e: MouseEvent): void => {
    if (!e.detail) return;
    const at = root.getRootNode() as Document | ShadowRoot;
    if (typeof at.elementsFromPoint !== 'function') return;
    for (const x of at.elementsFromPoint(e.clientX, e.clientY)) {
      const id = x.getAttribute('data-spot');
      const s = id ? byId[id] : null;
      if (s && root.contains(x) && visible(s)) {
        activate(s, x as HTMLElement);
        return;
      }
    }
  };

  const doReset = (): void => {
    found = [];
    foundSet = {};
    current = null;
    revealing = false;
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = null;
    resetBtn.textContent = L.reset;
    resetBtn.removeAttribute('data-confirm');
    setNote('');
    for (const s of spots) nodes[s.id].btn.removeAttribute('data-new');
    renderAll();
    save();
    emit();
  };

  revealBtn.addEventListener('click', () => {
    revealing = !revealing;
    renderAll();
    emit();
  });
  resetBtn.addEventListener('click', () => {
    if (!found.length && !revealing && !current) return;
    if (resetBtn.hasAttribute('data-confirm')) {
      doReset();
      return;
    }
    resetBtn.setAttribute('data-confirm', '1');
    resetBtn.textContent = L.resetConfirm;
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      resetBtn.removeAttribute('data-confirm');
      resetBtn.textContent = L.reset;
    }, 3000);
  });
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && current && !e.defaultPrevented) {
      e.preventDefault();
      closeCard();
    }
  };
  root.addEventListener('keydown', onKey);

  renderAll();

  return {
    reset: doReset,
    setReveal(on: boolean) {
      revealing = !!on;
      renderAll();
      emit();
    },
    isRevealing: () => revealing,
    found: () => found.slice(),
    open(id: string | null) {
      openCard(id);
    },
    view: () => (view ? { yaw: view.yaw, pitch: view.pitch, fov: view.fov } : null),
    destroy() {
      if (!alive) return;
      alive = false;
      stopPano();
      if (resetTimer) clearTimeout(resetTimer);
      if (noteTimer) clearTimeout(noteTimer);
      for (const k of Object.keys(flashTimers)) clearTimeout(flashTimers[k]);
      root.removeEventListener('keydown', onKey);
      root.textContent = '';
      root.classList.remove('cm');
      for (const a of [
        'data-cm',
        'data-theme',
        'data-marker',
        'data-found-mark',
        'data-complete',
        'role',
        'aria-label',
      ])
        root.removeAttribute(a);
    },
  };
}
