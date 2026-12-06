/**
 * 預覽的引擎（不依賴 React）：WebGL 畫布、部件、錨點、自動動作與物理的每一格、PNG 擷取、錄影用的重畫。
 * 參數、圖層設定、錨點位移從 store 讀；攝影機與麥克風的值由 devices 寫進來。
 */

import { LimbSet } from './arms';
import {
  chooseEye,
  type ExpressionFrame,
  type ExpressionLayers,
  type Extras,
  type EyeView,
  expressionLayersOf,
  eyeWeights,
  hasExpressionLayers,
  MOUTH_ALT_PARTS,
  type MouthLayers,
  mouthLayersOf,
  resolveMouth,
  stepEye,
} from './expression';
import {
  type AnchorOffsets,
  AUTO_KEYS,
  type AutoState,
  defaultParams,
  EXPORT_BG_RGBA,
  type ExportBackground,
  type ParamKey,
  type Params,
} from './params';
import {
  Animator,
  applyAnchorOffsets,
  armAlpha,
  type Bounce,
  buildBangWeights,
  type CamValues,
  type DeformContext,
  deform,
  type Frame,
  fadeAlpha,
  type LayerRuntime,
  type PoseAnchors,
  prepareLayer,
  resetPhysics,
  restFrame,
  stillFrame,
  updateSprings,
} from './pose';
import { type GlMesh, MeshRenderer } from './renderer';
import type { Rig, RigAnchors, RigPart } from './rigger';
import type { LayerSetting } from './runtime';
import { useAuto, useEdit, useSession } from './store';
import { S } from './strings';

interface EngineLayer extends LayerRuntime {
  mesh: GlMesh;
}

/** 攝影機的追蹤值（devices 寫入） */
export interface CamInput extends CamValues {
  /** 最近一次有臉的時間（performance.now） */
  at: number;
}

const THUMB_MAX = 64;

function makeThumb(img: ImageData): string {
  try {
    const s = Math.min(1, THUMB_MAX / Math.max(img.width, img.height));
    const tw = Math.max(1, Math.round(img.width * s));
    const th = Math.max(1, Math.round(img.height * s));
    const full = document.createElement('canvas');
    full.width = img.width;
    full.height = img.height;
    full.getContext('2d')?.putImageData(img, 0, 0);
    const t = document.createElement('canvas');
    t.width = tw;
    t.height = th;
    const ctx = t.getContext('2d');
    if (!ctx) return '';
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(full, 0, 0, tw, th);
    return t.toDataURL('image/png');
  } catch {
    return '';
  }
}

export class RigEngine {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private renderer: MeshRenderer;
  private layers: EngineLayer[] = [];
  private rig: Rig | null = null;
  private baseAnchors: RigAnchors | null = null;
  private pose: PoseAnchors | null = null;
  private bounce: Bounce = { x: 0, v: 0, dy: 0 };
  private animator = new Animator(defaultParams(), performance.now());
  private lastFrame: Frame | null = null;
  private simTime = performance.now();
  private last = performance.now();
  private raf = 0;
  private dirty = true;
  private contextLost = false;
  private maskFailed = false;
  private hasEyeClose2 = false;
  /** 分開的手臂（still2rig-psd；沒有時 null，規格 F111） */
  private arms: LimbSet | null = null;
  /** 表情圖層（still2rig-psd；沒有時 null，畫面和以前相同，規格 1.16） */
  private expr: {
    layers: ExpressionLayers;
    mouth: { layers: MouthLayers; has: ReadonlySet<string> } | null;
    eyes: { L: EyeView; R: EyeView };
  } | null = null;
  private exportBg: ExportBackground | null = null;
  /** 錄影中：每一格都重畫 */
  recording = false;
  /** 錨點編輯中拖曳閉眼位置：那一隻眼睛閉上 */
  closeEye: 'L' | 'R' | null = null;
  /** 滑鼠在預覽上的位置（−1.5～1.5） */
  mouse: { x: number; y: number } | null = null;
  cam: CamInput | null = null;
  /** 麥克風嘴型的音量（麥克風開著時；沒開時 null） */
  mic: number | null = null;
  private fpsN = 0;
  private fpsT = performance.now();
  private unsubs: (() => void)[] = [];
  private onFrame: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error(S.errWebgl);
    this.gl = gl;
    try {
      this.renderer = new MeshRenderer(gl);
    } catch (e) {
      throw new Error(S.errGlInit(e instanceof Error ? e.message : String(e)));
    }
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    /* 參數、圖層、錨點改了要重畫；暫停中改的參數直接套到最後一格（不平滑） */
    this.unsubs.push(
      useEdit.subscribe((st, prev) => {
        const a = st.data;
        const b = prev.data;
        if (a.params !== b.params && this.lastFrame && useSession.getState().paused) {
          for (const k of Object.keys(a.params) as ParamKey[]) {
            if (a.params[k] !== b.params[k]) this.lastFrame[k] = a.params[k];
          }
          this.settleArms(this.lastFrame);
        }
        if (a.extra !== b.extra && this.lastFrame && useSession.getState().paused) {
          this.animator.snap(this.animator.cur, a.extra);
          this.settleExpression(this.lastFrame);
          this.settleArms(this.lastFrame);
        }
        if (a.anchors !== b.anchors) this.applyAnchors(a.anchors);
        if (a.layers !== b.layers) this.syncLayers(a.layers);
        this.dirty = true;
      }),
      useAuto.subscribe((st, prev) => {
        if (prev.blink && !st.blink) this.animator.resetBlink();
        this.dirty = true;
      }),
      useSession.subscribe((st, prev) => {
        if (st.anchorMode !== prev.anchorMode) {
          if (!st.anchorMode)
            this.animator.snap(useEdit.getState().data.params, useEdit.getState().data.extra);
          this.closeEye = null;
          this.dirty = true;
        }
        if (st.paused !== prev.paused) this.dirty = true;
      }),
    );
    this.raf = requestAnimationFrame(this.tick);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    for (const u of this.unsubs) u();
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    for (const L of this.layers) this.renderer.dispose(L.mesh);
    this.layers = [];
  }

  get width(): number {
    return this.rig?.canvas.w ?? 0;
  }

  get height(): number {
    return this.rig?.canvas.h ?? 0;
  }

  get hasModel(): boolean {
    return this.layers.length > 0;
  }

  /** 每畫完一格呼叫（測試入口用） */
  setFrameListener(fn: (() => void) | null): void {
    this.onFrame = fn;
  }

  /* ---------- 模型 ---------- */

  /**
   * 換成新的綁定：檢查裝置的上限、建網格、上傳貼圖；失敗時丟錯（目前的模型不變）。
   * 回傳每個部件的縮圖（data URL）。
   */
  applyRig(rig: Rig): Map<string, string> {
    if (this.contextLost) throw new Error(S.errContextLost);
    const gl = this.gl;
    const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    if (
      rig.canvas.w > maxViewport[0] ||
      rig.canvas.h > maxViewport[1] ||
      rig.canvas.w > maxTexture ||
      rig.canvas.h > maxTexture
    )
      throw new Error(S.errViewport(Math.min(maxViewport[0], maxTexture)));
    const prepared: EngineLayer[] = [];
    const armItems: { host: EngineLayer; pic: { x: number; y: number; img: RigPart['img'] } }[] =
      [];
    const thumbs = new Map<string, string>();
    try {
      for (const part of rig.layers) {
        if (part.w > maxTexture || part.h > maxTexture) throw new Error(S.errTexture(maxTexture));
        const L = prepareLayer(part, rig.canvas.w);
        const image = new ImageData(
          new Uint8ClampedArray(
            part.img.data.buffer as ArrayBuffer,
            part.img.data.byteOffset,
            part.img.data.length,
          ),
          part.img.width,
          part.img.height,
        );
        thumbs.set(L.id, makeThumb(image));
        const mesh = this.renderer.upload({
          positions: L.cur,
          uvs: L.uv,
          indices: L.indices,
          image,
          reveal: L.vis ?? null,
        });
        const EL = Object.assign(L, { mesh });
        prepared.push(EL);
        armItems.push({ host: EL, pic: { x: part.x, y: part.y, img: part.img } });
      }
    } catch (e) {
      for (const L of prepared) this.renderer.dispose(L.mesh);
      throw e;
    }
    for (const L of this.layers) this.renderer.dispose(L.mesh);
    this.layers = prepared;
    this.rig = rig;
    this.baseAnchors = structuredClone(rig.anchors);
    this.canvas.width = rig.canvas.w;
    this.canvas.height = rig.canvas.h;
    this.applyAnchors({});
    resetPhysics(this.layers, this.bounce);
    this.lastFrame = null;
    this.animator.resetBlink();
    this.hasEyeClose2 = this.layers.some((L) => L.bn === 'eye_close2');
    /* still2rig-psd：分開的手臂、表情圖層（沒有時 null，和以前相同） */
    const arms = new LimbSet(armItems, rig.anchors.neckPivot.cx);
    this.arms = arms.size ? arms : null;
    const layers = expressionLayersOf(this.layers);
    const has = new Set(this.layers.map((L) => L.bn));
    this.expr = hasExpressionLayers(layers)
      ? {
          layers,
          mouth: MOUTH_ALT_PARTS.some((p) => has.has(p))
            ? { layers: mouthLayersOf(has), has }
            : null,
          eyes: {
            L: { drawing: 'neutral', from: null, t: 1 },
            R: { drawing: 'neutral', from: null, t: 1 },
          },
        }
      : null;
    this.maskFailed = false;
    this.dirty = true;
    return thumbs;
  }

  /** 姿勢待機與手臂、表情圖層要用的輸入（沒有手臂、表情圖層時和以前相同） */
  private extraInput(x: Extras) {
    return {
      act: useAuto.getState().act,
      extra: this.expr || this.arms ? x : undefined,
      mouth: this.expr?.mouth ?? null,
    };
  }

  /** 這一格的手臂（姿勢待機的手臂、呼吸、身體傾斜、手臂高度、手放在身前） */
  private stepArms(e: Frame, dt: number, rest = false) {
    if (!this.arms) return;
    const a = this.animator.act;
    this.arms.update(
      {
        slider: e.armY,
        tilt: e.body,
        breath: e.breath,
        gesture: rest ? 0 : a.arm,
        gestureFront: rest ? 0 : a.front,
        frontSwitch: this.animator.x.armFront,
      },
      this.simTime / 1000,
      dt,
    );
  }

  /** 手臂直接停在目標（暫停中改數值、靜止的畫面） */
  private settleArms(e: Frame) {
    this.arms?.settle({
      slider: e.armY,
      tilt: e.body,
      breath: e.breath,
      gesture: 0,
      gestureFront: 0,
      frontSwitch: this.animator.x.armFront,
    });
  }

  /** 這一格的眼睛的畫（睜著眼 0.25 秒淡化、閉著眼直接換） */
  private stepExpression(e: Frame, dt: number) {
    const ex = this.expr;
    if (!ex) return;
    for (const side of ['L', 'R'] as const) {
      const w = eyeWeights(this.animator.x, side, ex.layers.eyes[side]);
      ex.eyes[side] = stepEye(ex.eyes[side], w, side === 'L' ? e.eyeOpenL : e.eyeOpenR, dt);
    }
  }

  /** 表情直接換到目前的強度（暫停中改數值、靜止的畫面）：眼睛的畫不淡化、嘴巴的畫重選 */
  private settleExpression(e: Frame) {
    const ex = this.expr;
    if (!ex) return;
    for (const side of ['L', 'R'] as const) {
      const w = eyeWeights(this.animator.x, side, ex.layers.eyes[side]);
      ex.eyes[side] = { drawing: chooseEye('neutral', w), from: null, t: 1 };
    }
    if (ex.mouth) {
      const view = resolveMouth(this.animator.x, ex.mouth.layers, ex.mouth.has, 'base');
      this.animator.mouthView = view;
      e.mouthOpen = Math.max(useEdit.getState().data.params.mouthOpen, Math.min(1, view.restOpen));
    }
  }

  /** 這一格的表情（fadeAlpha 用；沒有表情圖層時 null） */
  private expressionFrame(): ExpressionFrame | null {
    const ex = this.expr;
    if (!ex) return null;
    const mv = this.animator.mouthView;
    return {
      eyes: ex.eyes,
      mouth: mv ?? { open: 'mouth_open', close: 'mouth_close', base: 1, restOpen: 0 },
      x: this.animator.x,
    };
  }

  private deformContext(): DeformContext {
    const mv = this.expr ? this.animator.mouthView : null;
    return {
      ...(this.pose as PoseAnchors),
      phys: useAuto.getState().phys,
      bounceDy: this.bounce.dy,
      ...(mv ? { mouthBase: mv.base } : {}),
      ...(this.expr ? { extra: this.animator.x } : {}),
    };
  }

  /** 參數直接跳到目前的設定（讀入、套用設定時；規格 F40 的例外） */
  snap(): void {
    this.animator.snap(useEdit.getState().data.params, useEdit.getState().data.extra);
    if (this.lastFrame) Object.assign(this.lastFrame, useEdit.getState().data.params);
    this.dirty = true;
  }

  private applyAnchors(offsets: AnchorOffsets) {
    if (!this.baseAnchors) return;
    this.pose = applyAnchorOffsets(this.baseAnchors, offsets);
    for (const L of this.layers) buildBangWeights(L, this.pose);
    this.dirty = true;
  }

  /** 圖層設定（順序、顯示、濃度、深度）套到部件 */
  private syncLayers(settings: readonly LayerSetting[]) {
    if (!settings.length) return;
    const byId = new Map(this.layers.map((L) => [L.id, L]));
    const next: EngineLayer[] = [];
    for (const s of settings) {
      const L = byId.get(s.id);
      if (!L) continue;
      L.visible = s.visible;
      L.opacity = s.opacity;
      L.depth = s.depth;
      next.push(L);
      byId.delete(s.id);
    }
    for (const L of byId.values()) next.push(L);
    this.layers = next;
    this.dirty = true;
  }

  /** 錨點（目前的位移套上去之後），錨點編輯的圓點用 */
  anchors(): PoseAnchors | null {
    return this.pose;
  }

  /* ---------- 每一格 ---------- */

  private camValues(): CamValues | null {
    const c = this.cam;
    if (!useAuto.getState().cam || !c) return null;
    return performance.now() - c.at < 1200 ? c : null;
  }

  private animate(now: number, dt: number): Frame {
    const edit = useEdit.getState().data;
    const session = useSession.getState();
    if (session.anchorMode && this.pose) {
      const e = restFrame(edit.params, this.closeEye);
      Object.assign(this.animator.x, edit.extra);
      updateSprings(this.layers, e, 0, dt, false, this.pose, this.bounce);
      this.stepArms(e, dt, true);
      this.stepExpression(e, dt);
      return e;
    }
    const auto = useAuto.getState();
    const autoFlags = Object.fromEntries(AUTO_KEYS.map((k) => [k, auto[k]])) as AutoState;
    const e = this.animator.step(
      now,
      dt,
      {
        target: edit.params,
        auto: autoFlags,
        preset: !!edit.preset,
        cam: this.camValues(),
        mouse: this.mouse,
        mic: auto.mic ? (this.mic ?? 0) : null,
        ...this.extraInput(edit.extra),
      },
      this.hasEyeClose2,
    );
    if (this.pose) updateSprings(this.layers, e, now / 1000, dt, auto.idle, this.pose, this.bounce);
    this.stepArms(e, dt);
    this.stepExpression(e, dt);
    return e;
  }

  private render(e: Frame) {
    if (!this.pose || !this.rig) return;
    const alt = { L: false, R: false };
    for (const L of this.layers) {
      if (L.fade === 'eyeClose2' && L.side && L.visible && L.opacity > 0) alt[L.side] = true;
    }
    const ctx = this.deformContext();
    const xf = this.expressionFrame();
    const items: { mesh: GlMesh; alpha: number; clip: 'L' | 'R' | null }[] = [];
    const masks: { mesh: GlMesh; side: 'L' | 'R' }[] = [];
    const variant = this.animator.blinkVariant;
    for (const L of this.layers) {
      const isMask = L.bn === 'eyewhite' && !!L.side;
      let alpha = L.visible ? fadeAlpha(L, e, alt, variant, xf) * L.opacity : 0;
      if (this.arms || L.bn === 'arm_right_front' || L.bn === 'arm_left_front')
        alpha *= armAlpha(L);
      if (alpha < 0.004 && !isMask) continue;
      deform(L, e, ctx);
      this.renderer.positions(L.mesh, L.cur);
      if (L.vis) this.renderer.reveal(L.mesh, L.vis);
      if (isMask && L.side) masks.push({ mesh: L.mesh, side: L.side });
      if (alpha >= 0.004)
        items.push({ mesh: L.mesh, alpha, clip: L.bn === 'irides' && L.side ? L.side : null });
    }
    const bg = this.exportBg ? EXPORT_BG_RGBA[this.exportBg] : EXPORT_BG_RGBA.transparent;
    const frame = {
      width: this.rig.canvas.w,
      height: this.rig.canvas.h,
      background: bg,
      masks: this.maskFailed ? [] : masks,
      items,
    };
    try {
      this.renderer.draw(frame);
    } catch (err) {
      if (this.maskFailed) throw err;
      this.maskFailed = true;
      useSession.setState({
        status: {
          text: S.glMaskDisabled(err instanceof Error ? err.message : String(err)),
          tone: 'warning',
          id: Date.now(),
        },
      });
      this.renderer.draw({ ...frame, masks: [] });
    }
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    if (!this.layers.length || !this.pose || this.contextLost) return;
    const session = useSession.getState();
    if (session.anchorMode || !session.paused || !this.lastFrame) {
      this.simTime += dt * 1000;
      this.lastFrame = this.animate(this.simTime, dt);
      this.dirty = true;
    }
    if (this.dirty || this.recording) {
      this.exportBg = this.recording ? this.recordingBg : null;
      this.render(this.lastFrame);
      this.dirty = false;
      this.onFrame?.();
    }
    this.fpsN++;
    if (now - this.fpsT > 500) {
      const fps = Math.round((this.fpsN * 1000) / (now - this.fpsT));
      this.fpsN = 0;
      this.fpsT = now;
      if (useSession.getState().fps !== fps) useSession.setState({ fps });
    }
  };

  /** 錄影中的背景 */
  recordingBg: ExportBackground = 'transparent';

  /** 讓下一格重畫 */
  invalidate(): void {
    this.dirty = true;
  }

  /** 以匯出背景畫目前的姿勢並擷取 PNG（規格 F66） */
  capturePng(bg: ExportBackground): Promise<Blob | null> {
    if (!this.lastFrame || this.contextLost) return Promise.resolve(null);
    this.exportBg = bg;
    this.render(this.lastFrame);
    this.exportBg = null;
    /* preserveDrawingBuffer 是 false：在同一個畫面裡立刻擷取 */
    const out = new Promise<Blob | null>((resolve) => this.canvas.toBlob(resolve, 'image/png'));
    this.dirty = true;
    return out;
  }

  /**
   * 測試入口：停在決定性的姿勢（暫停、參數直接採用、呼吸 0、物理歸零、眨眼重設）。
   */
  still(): void {
    useSession.setState({ paused: true });
    resetPhysics(this.layers, this.bounce);
    this.animator.resetBlink();
    const d = useEdit.getState().data;
    this.animator.snap(this.animator.cur, d.extra);
    this.lastFrame = stillFrame(d.params);
    this.settleExpression(this.lastFrame);
    this.settleArms(this.lastFrame);
    this.dirty = true;
  }

  /** 測試入口：目前這一格每個部件的網格中心（頂點的平均，畫布座標） */
  layerCenters(): Record<string, [number, number]> {
    const out: Record<string, [number, number]> = {};
    if (!this.lastFrame || !this.pose) return out;
    const ctx = this.deformContext();
    for (const L of this.layers) {
      deform(L, this.lastFrame, ctx);
      let sx = 0;
      let sy = 0;
      const n = L.cur.length / 2;
      for (let k = 0; k < L.cur.length; k += 2) {
        sx += L.cur[k];
        sy += L.cur[k + 1];
      }
      out[L.id] = [sx / n, sy / n];
    }
    return out;
  }

  /** 目前的參數（自動動作、追蹤之後）；測試、狀態檢查用 */
  currentFrame(): Readonly<Frame> | null {
    return this.lastFrame;
  }

  currentParams(): Readonly<Params> {
    return this.animator.cur;
  }

  /* ---------- 繪圖內容遺失 ---------- */

  private onLost = (ev: Event) => {
    ev.preventDefault();
    this.contextLost = true;
    useSession.setState({ status: { text: S.glLost, tone: 'danger', id: Date.now() } });
    for (const fn of this.lostListeners) fn();
  };

  private onRestored = () => {
    try {
      this.layers = [];
      this.renderer.init();
      this.contextLost = false;
      if (this.rig) {
        this.applyRig(this.rig);
        const d = useEdit.getState().data;
        this.applyAnchors(d.anchors);
        this.syncLayers(d.layers);
      }
      useSession.setState({ status: { text: S.glRestored, tone: 'success', id: Date.now() } });
    } catch {
      this.contextLost = true;
      useSession.setState({ status: { text: S.glRestoreFailed, tone: 'danger', id: Date.now() } });
    }
  };

  private lostListeners = new Set<() => void>();

  /** 繪圖內容遺失時通知（錄影要取消） */
  onContextLost(fn: () => void): () => void {
    this.lostListeners.add(fn);
    return () => this.lostListeners.delete(fn);
  }
}

/* ---------- 單一的引擎（預覽元件建立） ---------- */

let engine: RigEngine | null = null;

export function setEngine(e: RigEngine | null): void {
  engine = e;
}

export function getEngine(): RigEngine | null {
  return engine;
}
