/**
 * 玩家視窗的畫面：把收到的小塊拼成一張、淡入，加上格線、標記、隊伍，照 GM 給的範圍（或自己拖曳縮放）放到整個視窗。
 * 只認得 scene.ts 的訊息；這裡沒有原圖、遮罩、沒公開的標記。
 */
import { makeCanvas, type Rect } from '@/core/image';
import { type AnyCanvas, context } from './compose';
import { type Ctx, drawGrid, drawMark, drawPartyPiece, type Lens } from './draw';
import { isPlayerMessage, type Patch, type PlayerMessage, type PlayerState } from './scene';

const CAMERA_MS = 260;
const BLACK_MS = 450;

interface Camera {
  /** 畫面中央在圖上的位置與倍率（畫面 px ÷ 圖 px） */
  x: number;
  y: number;
  k: number;
}

/** 正在淡入的一小塊 */
interface Fade {
  box: Patch;
  /** 收到時畫面上的樣子（可能是另一塊淡到一半）；不必淡入時沒有 */
  from: AnyCanvas | null;
  /** 新的樣子（整塊蓋著時沒有） */
  to: AnyCanvas | null;
  start: number;
}

interface Scene {
  epoch: string;
  map: string;
  size: { width: number; height: number };
  /** 拼好的整張（透明的地方是霧） */
  sheet: AnyCanvas;
}

const ease = (t: number) => t * t * (3 - 2 * t);

export interface PlayerScreen {
  receive: (data: unknown) => void;
  resize: () => void;
  /** 自己移動（GM 設成玩家視窗自己移動時才有作用） */
  panBy: (dx: number, dy: number) => void;
  zoomAt: (factor: number, x: number, y: number) => void;
  fit: () => void;
  canMove: () => boolean;
  dispose: () => void;
}

export function createPlayerScreen(
  canvas: HTMLCanvasElement,
  on: { live: (showing: 'map' | 'black', free: boolean) => void },
): PlayerScreen {
  let scene: Scene | null = null;
  let state: PlayerState | null = null;
  let fog = '#000000';
  let black = true;
  /** 黑幕的濃度（0～1）與正在變的方向 */
  let curtain = 1;
  let last = 0;
  let camera: Camera = { x: 0, y: 0, k: 1 };
  let glide: { from: Camera; start: number } | null = null;
  let own: Camera | null = null;
  /** 照收到的順序：疊在一起時後來的蓋在上面，先來的一定先淡完 */
  let fades: Fade[] = [];
  let frame = 0;
  let gone = false;
  const still =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const view = () => ({ w: canvas.clientWidth || 1, h: canvas.clientHeight || 1 });

  const fitTo = (r: Rect): Camera => {
    const { w, h } = view();
    return {
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
      k: Math.min(w / Math.max(1, r.width), h / Math.max(1, r.height)),
    };
  };

  const target = (): Camera => {
    if (!scene || !state) return camera;
    const whole = { x: 0, y: 0, ...scene.size };
    if (state.camera === 'free') return own ?? fitTo(whole);
    return fitTo(state.camera === 'all' ? whole : state.camera);
  };

  const cameraAt = (now: number): Camera => {
    const to = target();
    if (!glide) return to;
    const t = still ? 1 : (now - glide.start) / CAMERA_MS;
    if (t >= 1) {
      glide = null;
      return to;
    }
    /* 先快後慢：跟著 GM 的畫面時一直有新的目標，慢慢起步會追不上 */
    const e = 1 - (1 - Math.max(0, t)) ** 3;
    const { from } = glide;
    return {
      x: from.x + (to.x - from.x) * e,
      y: from.y + (to.y - from.y) * e,
      k: from.k * (to.k / from.k) ** e,
    };
  };

  /** 一塊的淡入：舊的 × (1 − t) ＋ 新的 × t（透明度也一起漸變，重新蓋住也是慢慢暗下來） */
  function paintPatch(f: Fade, t: number) {
    if (!scene) return;
    const { x, y, w, h } = f.box;
    const ctx = context(scene.sheet);
    ctx.clearRect(x, y, w, h);
    if (t < 1 && f.from) {
      ctx.globalAlpha = 1 - t;
      ctx.drawImage(f.from, x, y);
    }
    if (f.to) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, t);
      ctx.drawImage(f.to, x, y);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function draw(now: number) {
    frame = 0;
    if (gone) return;
    const dt = last ? now - last : 16;
    last = now;
    let again = false;
    const ms = still ? 0 : (state?.fade ?? 0) * 1000;
    fades = fades.filter((f) => {
      const t = ms > 0 ? (now - f.start) / ms : 1;
      paintPatch(f, t >= 1 ? 1 : ease(Math.max(0, t)));
      return t < 1;
    });
    if (fades.length) again = true;
    const goal = black ? 1 : 0;
    if (curtain !== goal) {
      const step = still ? 1 : dt / BLACK_MS;
      curtain = goal > curtain ? Math.min(1, curtain + step) : Math.max(0, curtain - step);
      if (curtain !== goal) again = true;
    }
    camera = cameraAt(now);
    if (glide) again = true;

    const { w, h } = view();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext('2d') as Ctx | null;
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, w, h);
    if (scene && state && curtain < 1) {
      const c = camera;
      const lens: Lens = {
        k: c.k,
        at: (p) => ({ x: (p.x - c.x) * c.k + w / 2, y: (p.y - c.y) * c.k + h / 2 }),
      };
      const o = lens.at({ x: 0, y: 0 });
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(scene.sheet, o.x, o.y, scene.size.width * c.k, scene.size.height * c.k);
      if (state.grid) {
        const seen = {
          x: c.x - w / 2 / c.k,
          y: c.y - h / 2 / c.k,
          width: w / c.k,
          height: h / c.k,
        };
        drawGrid(ctx, lens, state.grid, state.grid.color, scene.size, seen);
      }
      for (const m of state.marks) drawMark(ctx, lens, m, state.cell);
      if (state.party) drawPartyPiece(ctx, lens, state.party, state.cell);
    }
    if (curtain > 0) {
      ctx.globalAlpha = curtain;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    if (again) ask();
    else last = 0;
  }

  function ask() {
    if (!frame && !gone) frame = requestAnimationFrame(draw);
  }

  function setState(next: PlayerState) {
    const before = JSON.stringify(state?.camera ?? null);
    if (state && before !== JSON.stringify(next.camera)) {
      glide = { from: camera, start: performance.now() };
      /* 換成自己移動時從現在的位置開始 */
      if (next.camera === 'free') own = state.camera === 'free' ? own : { ...camera };
    }
    state = next;
    fog = next.fogColor;
    black = next.black;
    on.live(black ? 'black' : 'map', next.camera === 'free');
    ask();
  }

  function put(p: Patch) {
    if (!scene || p.w < 1 || p.h < 1) return;
    let to: AnyCanvas | null = null;
    if (p.rgba) {
      to = makeCanvas(p.w, p.h);
      context(to).putImageData(new ImageData(new Uint8ClampedArray(p.rgba), p.w, p.h), 0, 0);
    }
    let from: AnyCanvas | null = null;
    if (state?.fade && !still) {
      from = makeCanvas(p.w, p.h);
      context(from).drawImage(scene.sheet, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h);
    }
    fades.push({ box: { ...p, rgba: null }, from, to, start: performance.now() });
  }

  function receive(data: unknown) {
    if (!isPlayerMessage(data)) return;
    const m: PlayerMessage = data;
    if (m.kind === 'black') {
      black = true;
      fog = m.fogColor;
      on.live('black', false);
      ask();
      return;
    }
    if (m.kind === 'scene') {
      const old = scene;
      if (!old || old.epoch !== m.epoch) {
        const { width, height } = m.sheet;
        const same = old?.map === m.map && old.sheet.width === width && old.sheet.height === height;
        if (!same) {
          fades = [];
          own = null;
          glide = null;
          state = null;
        }
        scene = {
          epoch: m.epoch,
          map: m.map,
          size: m.size,
          sheet: same && old ? old.sheet : makeCanvas(width, height),
        };
      }
      setState(m.state);
      return;
    }
    if (!scene || scene.epoch !== m.epoch) return;
    if (m.kind === 'state') {
      setState(m.state);
      return;
    }
    for (const p of m.list) put(p);
    ask();
  }

  const canMove = () => state?.camera === 'free' && !black;
  /** 從哪裡開始移：上一次移到的位置（不等下一格畫面，兩格之間來了好幾次移動也不會少算） */
  const here = () => (glide ? camera : target());
  const moveTo = (c: Camera) => {
    if (!scene) return;
    const { width, height } = scene.size;
    const least = fitTo({ x: 0, y: 0, width, height }).k / 2;
    glide = null;
    own = {
      k: Math.min(Math.max(least * 40, 4), Math.max(least, c.k)),
      x: Math.min(width, Math.max(0, c.x)),
      y: Math.min(height, Math.max(0, c.y)),
    };
    ask();
  };

  return {
    receive,
    resize: ask,
    canMove,
    panBy: (dx, dy) => {
      if (!canMove()) return;
      const c = here();
      moveTo({ ...c, x: c.x - dx / c.k, y: c.y - dy / c.k });
    },
    zoomAt: (factor, x, y) => {
      if (!canMove()) return;
      const { w, h } = view();
      const c = here();
      const k = c.k * factor;
      /* 游標下的那一點不動 */
      const gx = c.x + (x - w / 2) / c.k;
      const gy = c.y + (y - h / 2) / c.k;
      moveTo({ k, x: gx - (x - w / 2) / k, y: gy - (y - h / 2) / k });
    },
    fit: () => {
      if (!canMove()) return;
      own = null;
      ask();
    },
    dispose: () => {
      gone = true;
      cancelAnimationFrame(frame);
      fades = [];
    },
  };
}
