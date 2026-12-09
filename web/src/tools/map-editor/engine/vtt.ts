/**
 * VTT 的牆與光源（規格 1.20）：資料（牆、門、窗、光源）、VTT 工具的指標操作（畫牆、門窗、點房間、光源、看視線、擦掉）、
 * 畫在畫布上的疊加層（不是 Fabric 物件，匯出圖片與縮圖不含）、自動牆、找縫。
 * 資料跟著地圖儲存（`vtt` 欄位）與復原的快照；試光的位置不存。
 */
import type { TMat2D, TPointerEvent } from 'fabric';
import {
  type Barrier,
  type BarrierKind,
  carveOpening,
  cycleBarrier,
  findGaps,
  type Gap,
  type Lamp,
  nearestBarrier,
  roomFromImage,
  sealGaps,
  sightPolygon,
  splitBarrier,
  toCenti,
  type Vec,
  wallsFromImage,
  weldBarriers,
} from '@/core/vtt';
import { CELL_SIZE } from '../model';
import {
  flashStatus,
  setEditor,
  useEditor,
  useVttPrefs,
  useVttStatus,
  type VttMode,
} from '../stores';
import { S } from '../strings';
import { type VttData, vttCounts } from '../vttData';
import type { MapEngine } from './engine';

/** 畫面上的顏色（深淺主題都畫在地圖上，固定色） */
export const VTT_COLORS = {
  wall: '#ff3b6b',
  door: '#ffb020',
  doorOpen: '#35c46a',
  window: '#3aa0ff',
  outline: 'rgba(0,0,0,0.7)',
  gap: '#ff2020',
  torch: '#ffd28a',
} as const;

/** 縫的容許距離：0.25 格 */
const GAP_TOLERANCE = CELL_SIZE * 0.25;
/** 點到牆、光源的距離（螢幕 px） */
const HIT_PX = 10;
const DRAG_PX = 6;

type Press =
  | {
      kind: 'portal';
      index: number;
      t0: number;
      t1: number;
      client: Vec;
      moved: boolean;
      shift: boolean;
    }
  | { kind: 'lamp'; index: number; client: Vec; moved: boolean; from: Lamp }
  | { kind: 'torch' }
  | { kind: 'click'; client: Vec; moved: boolean };

export interface ScanRaster {
  rgba: Uint8ClampedArray;
  w: number;
  h: number;
  /** 點陣的範圍（世界座標）與每世界 px 幾個點陣 px */
  rect: { x: number; y: number; w: number; h: number };
  sx: number;
  sy: number;
}

function clientOf(e: TPointerEvent): Vec {
  const me = e as MouseEvent;
  if (typeof me.clientX === 'number') return { x: me.clientX, y: me.clientY };
  const t = (e as TouchEvent).changedTouches?.[0] ?? (e as TouchEvent).touches?.[0];
  return t ? { x: t.clientX, y: t.clientY } : { x: 0, y: 0 };
}

export class VttLayer {
  walls: Barrier[] = [];
  lights: Lamp[] = [];
  /** 試光的位置（不存檔） */
  torch: Vec | null = null;
  private chain: Vec | null = null;
  private chainStart: Vec | null = null;
  private pointer: Vec | null = null;
  private hover: { kind: 'wall' | 'lamp'; index: number } | null = null;
  private press: Press | null = null;
  /** 資料改了就加一（縫、光源的視線快取） */
  private rev = 0;
  private gapCache: { rev: number; gaps: Gap[] } | null = null;
  private lampPolys = new Map<string, Vec[]>();
  private fogEl: HTMLCanvasElement | null = null;

  constructor(private eng: MapEngine) {}

  /* ================= 資料 ================= */

  get mode(): VttMode {
    return useVttPrefs.getState().data.mode;
  }

  isEmpty(): boolean {
    return !this.walls.length && !this.lights.length;
  }

  /** 存檔、快照用（沒有內容時 undefined） */
  data(): VttData | undefined {
    if (this.isEmpty()) return undefined;
    return {
      walls: this.walls.map((b) => ({ ...b })),
      lights: this.lights.map((l) => ({ ...l })),
    };
  }

  /** 開啟地圖、復原時 */
  load(d: VttData | undefined): void {
    this.walls = d ? d.walls.map((b) => ({ ...b })) : [];
    this.lights = d ? d.lights.map((l) => ({ ...l })) : [];
    this.reset();
    this.changed(false);
  }

  /** 取消進行中的操作（換工具、換模式、復原） */
  reset(): void {
    this.chain = null;
    this.chainStart = null;
    this.press = null;
    this.hover = null;
    this.updateFinish();
  }

  get gaps(): Gap[] {
    if (!this.gapCache || this.gapCache.rev !== this.rev)
      this.gapCache = { rev: this.rev, gaps: findGaps(this.walls, GAP_TOLERANCE) };
    return this.gapCache.gaps;
  }

  /** 資料改了：統計、快取、重畫；record 時記一步復原 */
  private changed(record: string | false): void {
    this.rev++;
    this.lampPolys.clear();
    const c = vttCounts(this.walls, this.lights);
    useVttStatus.setState({ ...c, gaps: this.gaps.length });
    if (record) this.eng.pushVtt(record);
    this.eng.canvas.requestRenderAll();
  }

  private setWalls(next: Barrier[], record: string): void {
    this.walls = next;
    this.changed(record);
  }

  /* ================= 面板的操作 ================= */

  /** 黑白地城一鍵（F218）：整張地圖畫成點陣，暗的地方當牆；取代原本的牆、門、窗 */
  autoWalls(): void {
    const t0 = performance.now();
    const r = this.eng.scanRaster();
    if (!r) {
      flashStatus(S.vtt.status.noMap);
      return;
    }
    const p = useVttPrefs.getState().data;
    const s = (r.sx + r.sy) / 2;
    const res = wallsFromImage(r.rgba, r.w, r.h, {
      threshold: p.threshold,
      simplify: p.simplify * s,
      open: 1,
      minLoopLength: 48 * s,
      minLoopArea: 700 * s * s,
      minSegment: 12 * s,
      weld: 6 * s,
    });
    const before = this.walls.length;
    const walls = res.barriers.map((b) => this.toWorld(b, r));
    this.setWalls(walls, S.vtt.hist.auto);
    flashStatus(
      S.vtt.status.auto(
        walls.length,
        before,
        Math.round(performance.now() - t0),
        res.rawPoints,
        res.keptPoints,
      ),
    );
  }

  /** 點房間（F219）：從點的地方擴散同色的地板，加上周圍的牆 */
  private roomAt(p: Vec): void {
    const t0 = performance.now();
    const r = this.eng.scanRaster();
    if (!r) {
      flashStatus(S.vtt.status.noMap);
      return;
    }
    const pr = useVttPrefs.getState().data;
    const s = (r.sx + r.sy) / 2;
    const res = roomFromImage(
      r.rgba,
      r.w,
      r.h,
      { x: (p.x - r.rect.x) * r.sx, y: (p.y - r.rect.y) * r.sy },
      {
        tolerance: pr.tolerance,
        close: 2,
        simplify: pr.simplify * s,
        minSegment: 10 * s,
        weld: 5 * s,
      },
    );
    if (res.status !== 'ok') {
      flashStatus(res.status === 'too-big' ? S.vtt.status.roomTooBig : S.vtt.status.roomEmpty);
      return;
    }
    const add = res.barriers.map((b) => this.toWorld(b, r));
    const next = weldBarriers([...this.walls, ...add], { radius: 0.5, minLength: 0.5 });
    const added = next.length - this.walls.length;
    this.setWalls(next, S.vtt.hist.room);
    flashStatus(S.vtt.status.room(added, Math.round(performance.now() - t0)));
  }

  private toWorld(b: Barrier, r: ScanRaster): Barrier {
    return {
      x1: toCenti(b.x1 / r.sx + r.rect.x),
      y1: toCenti(b.y1 / r.sy + r.rect.y),
      x2: toCenti(b.x2 / r.sx + r.rect.x),
      y2: toCenti(b.y2 / r.sy + r.rect.y),
      kind: b.kind,
    };
  }

  /** 把縫補起來（F224） */
  seal(): void {
    const gaps = this.gaps;
    if (!gaps.length) return;
    this.setWalls(sealGaps(this.walls, gaps), S.vtt.hist.seal);
    flashStatus(S.vtt.status.sealed(gaps.length));
  }

  /** 全部清除（牆、門、窗、光源） */
  clear(): void {
    if (this.isEmpty()) return;
    this.walls = [];
    this.lights = [];
    this.reset();
    this.changed(S.vtt.hist.clear);
  }

  /* ================= 指標 ================= */

  private hitPx(): number {
    return HIT_PX / this.eng.zoom;
  }

  private lampAt(p: Vec): number {
    const t = this.hitPx() * 1.3;
    let best = -1;
    let bd = t;
    this.lights.forEach((l, i) => {
      const d = Math.hypot(l.x - p.x, l.y - p.y);
      if (d <= bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }

  /** 畫牆時的吸附：既有的端點（10 螢幕 px）→ 格子的吸附 → 原位置；按住 Shift 時都不吸附 */
  private snapDraw(p: Vec, e?: TPointerEvent | null): Vec {
    if ((e as MouseEvent | null | undefined)?.shiftKey) return { x: toCenti(p.x), y: toCenti(p.y) };
    const t = this.hitPx();
    let best: Vec | null = null;
    let bd = t;
    const consider = (x: number, y: number) => {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= bd) {
        bd = d;
        best = { x, y };
      }
    };
    for (const b of this.walls) {
      consider(b.x1, b.y1);
      consider(b.x2, b.y2);
    }
    if (this.chainStart) consider(this.chainStart.x, this.chainStart.y);
    const q = best ?? this.eng.snap(p, e) ?? p;
    return { x: toCenti(q.x), y: toCenti(q.y) };
  }

  down(p: Vec, e: TPointerEvent): void {
    const mode = this.mode;
    const client = clientOf(e);
    const shift = !!(e as MouseEvent).shiftKey;
    switch (mode) {
      case 'draw': {
        const q = this.snapDraw(p, e);
        if (!this.chain) {
          this.chain = q;
          this.chainStart = q;
        } else if (Math.hypot(q.x - this.chain.x, q.y - this.chain.y) >= 0.5) {
          const from = this.chain;
          const closing =
            !!this.chainStart && q.x === this.chainStart.x && q.y === this.chainStart.y;
          this.walls = [...this.walls, { x1: from.x, y1: from.y, x2: q.x, y2: q.y, kind: 'wall' }];
          this.changed(S.vtt.hist.draw);
          this.chain = closing ? null : q;
          if (closing) this.chainStart = null;
        }
        this.updateFinish();
        break;
      }
      case 'portal': {
        const hit = nearestBarrier(this.walls, p, this.hitPx());
        if (hit)
          this.press = {
            kind: 'portal',
            index: hit.index,
            t0: hit.t,
            t1: hit.t,
            client,
            moved: false,
            shift,
          };
        break;
      }
      case 'light': {
        const i = this.lampAt(p);
        if (i >= 0) {
          this.press = {
            kind: 'lamp',
            index: i,
            client,
            moved: false,
            from: { ...this.lights[i] },
          };
          break;
        }
        const q = this.eng.snap(p, e) ?? p;
        const pr = useVttPrefs.getState().data;
        this.lights = [
          ...this.lights,
          { x: toCenti(q.x), y: toCenti(q.y), range: pr.lampRange, color: pr.lampColor },
        ];
        this.changed(S.vtt.hist.lampAdd);
        break;
      }
      case 'sight': {
        const door = nearestBarrier(this.walls, p, this.hitPx() * 1.2, (b) => b.kind !== 'door');
        if (door) {
          const b = this.walls[door.index];
          const nb: Barrier = { x1: b.x1, y1: b.y1, x2: b.x2, y2: b.y2, kind: 'door' };
          if (!b.open) nb.open = true;
          const next = this.walls.slice();
          next[door.index] = nb;
          this.setWalls(next, b.open ? S.vtt.hist.doorClose : S.vtt.hist.doorOpen);
          break;
        }
        this.torch = { x: p.x, y: p.y };
        this.press = { kind: 'torch' };
        this.eng.canvas.requestRenderAll();
        break;
      }
      case 'room':
        this.press = { kind: 'click', client, moved: false };
        break;
      case 'erase': {
        const li = this.lampAt(p);
        if (li >= 0) {
          this.lights = this.lights.filter((_, i) => i !== li);
          this.hover = null;
          this.changed(S.vtt.hist.lampDelete);
          break;
        }
        const hit = nearestBarrier(this.walls, p, this.hitPx());
        if (hit) {
          this.hover = null;
          this.setWalls(
            this.walls.filter((_, i) => i !== hit.index),
            S.vtt.hist.erase,
          );
        }
        break;
      }
    }
  }

  move(p: Vec, e: TPointerEvent): void {
    this.pointer = p;
    const pr = this.press;
    const client = clientOf(e);
    const far = (c: Vec) => Math.hypot(client.x - c.x, client.y - c.y) > DRAG_PX;
    if (pr?.kind === 'portal') {
      if (!pr.moved && far(pr.client)) pr.moved = true;
      if (pr.moved) {
        const b = this.walls[pr.index];
        const vx = b.x2 - b.x1;
        const vy = b.y2 - b.y1;
        const len2 = vx * vx + vy * vy;
        const t = len2 > 0 ? ((p.x - b.x1) * vx + (p.y - b.y1) * vy) / len2 : 0;
        pr.t1 = Math.min(1, Math.max(0, t));
      }
    } else if (pr?.kind === 'lamp') {
      if (!pr.moved && far(pr.client)) pr.moved = true;
      if (pr.moved) {
        const q = this.eng.snap(p, e) ?? p;
        const next = this.lights.slice();
        next[pr.index] = { ...next[pr.index], x: toCenti(q.x), y: toCenti(q.y) };
        this.lights = next;
        this.rev++;
        this.lampPolys.clear();
      }
    } else if (pr?.kind === 'torch') {
      this.torch = { x: p.x, y: p.y };
    } else if (pr?.kind === 'click') {
      if (!pr.moved && far(pr.client)) pr.moved = true;
    } else {
      this.updateHover(p, e);
    }
    this.eng.canvas.requestRenderAll();
  }

  up(p: Vec, _e: TPointerEvent): void {
    const pr = this.press;
    this.press = null;
    if (!pr) return;
    if (pr.kind === 'portal') {
      const b = this.walls[pr.index];
      if (!b) return;
      if (pr.moved) {
        const next = carveOpening(this.walls, pr.index, pr.t0, pr.t1, 'door');
        if (next) this.setWalls(next, S.vtt.hist.carve);
        else this.eng.canvas.requestRenderAll();
        return;
      }
      if (pr.shift) {
        const parts = splitBarrier(b, pr.t0, 2);
        if (parts) {
          const next = [
            ...this.walls.slice(0, pr.index),
            ...parts,
            ...this.walls.slice(pr.index + 1),
          ];
          this.setWalls(next, S.vtt.hist.split);
        }
        return;
      }
      const c = cycleBarrier(b);
      const next = this.walls.slice();
      next[pr.index] = c;
      this.setWalls(next, S.vtt.hist.kind(kindLabel(c)));
      flashStatus(S.vtt.status.kind(kindLabel(c)));
      return;
    }
    if (pr.kind === 'lamp') {
      if (pr.moved) this.changed(S.vtt.hist.lampMove);
      return;
    }
    if (pr.kind === 'click' && !pr.moved && this.mode === 'room') this.roomAt(p);
  }

  private updateHover(p: Vec, e: TPointerEvent): void {
    const mode = this.mode;
    let next: VttLayer['hover'] = null;
    if (mode === 'portal') {
      const hit = nearestBarrier(this.walls, p, this.hitPx());
      if (hit) next = { kind: 'wall', index: hit.index };
    } else if (mode === 'sight') {
      const hit = nearestBarrier(this.walls, p, this.hitPx() * 1.2, (b) => b.kind !== 'door');
      if (hit) next = { kind: 'wall', index: hit.index };
    } else if (mode === 'erase' || mode === 'light') {
      const li = this.lampAt(p);
      if (li >= 0) next = { kind: 'lamp', index: li };
      else if (mode === 'erase') {
        const hit = nearestBarrier(this.walls, p, this.hitPx());
        if (hit) next = { kind: 'wall', index: hit.index };
      }
    }
    this.hover = next;
    if (mode === 'draw') this.pointer = this.snapDraw(p, e);
    const cursor =
      next && (mode === 'portal' || mode === 'sight' || mode === 'erase')
        ? 'pointer'
        : next && mode === 'light'
          ? 'move'
          : 'crosshair';
    this.eng.canvas.setCursor(cursor);
  }

  /* ---------- 畫牆的確定、取消（Enter、Esc、確定／取消列） ---------- */

  private updateFinish(): void {
    const active = !!this.chain;
    const f = useEditor.getState().finish;
    if (f.active !== active || f.canFinish !== active)
      setEditor({ finish: { active, canFinish: active } });
  }

  /** 結束這一串牆（已經畫好的留著）；沒有在畫時 false */
  endChain(): boolean {
    if (!this.chain) return false;
    this.chain = null;
    this.chainStart = null;
    this.updateFinish();
    this.eng.canvas.requestRenderAll();
    return true;
  }

  /** 換模式時 */
  modeChanged(): void {
    this.reset();
    this.pointer = null;
    if (this.mode === 'sight' && !this.torch) this.torch = this.eng.viewCenter();
    this.eng.canvas.setCursor('crosshair');
    this.eng.canvas.requestRenderAll();
  }

  /* ================= 疊加層 ================= */

  draw(ctx: CanvasRenderingContext2D, v: TMat2D): void {
    const z = v[0];
    const mode = this.mode;
    const prefs = useVttPrefs.getState().data;
    const base = ctx.getTransform();
    if (prefs.fog && (mode === 'sight' || mode === 'light'))
      this.drawFog(ctx, base, v, prefs.torchRange);
    ctx.save();
    ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
    ctx.lineCap = 'round';
    /* 指到的牆（亮一點、粗一點） */
    const hw = this.hover?.kind === 'wall' ? this.walls[this.hover.index] : null;
    if (hw) {
      ctx.strokeStyle = mode === 'erase' ? 'rgba(255,60,60,0.55)' : 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 11 / z;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(hw.x1, hw.y1);
      ctx.lineTo(hw.x2, hw.y2);
      ctx.stroke();
    }
    /* 外框（深色）再上色 */
    ctx.strokeStyle = VTT_COLORS.outline;
    ctx.lineWidth = 6 / z;
    ctx.beginPath();
    for (const b of this.walls) {
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
    }
    ctx.stroke();
    for (const kind of ['wall', 'door', 'window'] as const) {
      for (const open of kind === 'door' ? [false, true] : [false]) {
        ctx.beginPath();
        let any = false;
        for (const b of this.walls) {
          if (b.kind !== kind || (kind === 'door' && !!b.open !== open)) continue;
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          any = true;
        }
        if (!any) continue;
        ctx.strokeStyle =
          kind === 'wall'
            ? VTT_COLORS.wall
            : kind === 'window'
              ? VTT_COLORS.window
              : open
                ? VTT_COLORS.doorOpen
                : VTT_COLORS.door;
        ctx.lineWidth = (kind === 'door' ? 4.5 : 3) / z;
        ctx.setLineDash(kind === 'window' ? [3 / z, 4 / z] : open ? [7 / z, 5 / z] : []);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    /* 端點 */
    if (z >= 0.3) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = VTT_COLORS.outline;
      ctx.lineWidth = 1 / z;
      const r = 2.5 / z;
      ctx.beginPath();
      for (const b of this.walls) {
        ctx.moveTo(b.x1 + r, b.y1);
        ctx.arc(b.x1, b.y1, r, 0, Math.PI * 2);
        ctx.moveTo(b.x2 + r, b.y2);
        ctx.arc(b.x2, b.y2, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
    }
    /* 沿著牆拖曳開門的預覽 */
    const pr = this.press;
    if (pr?.kind === 'portal' && pr.moved) {
      const b = this.walls[pr.index];
      if (b) {
        const a = Math.min(pr.t0, pr.t1);
        const c = Math.max(pr.t0, pr.t1);
        ctx.strokeStyle = VTT_COLORS.door;
        ctx.lineWidth = 8 / z;
        ctx.beginPath();
        ctx.moveTo(b.x1 + (b.x2 - b.x1) * a, b.y1 + (b.y2 - b.y1) * a);
        ctx.lineTo(b.x1 + (b.x2 - b.x1) * c, b.y1 + (b.y2 - b.y1) * c);
        ctx.stroke();
      }
    }
    /* 畫牆：從上一點到游標 */
    if (mode === 'draw' && this.pointer) {
      const q = this.pointer;
      if (this.chain) {
        ctx.strokeStyle = VTT_COLORS.wall;
        ctx.lineWidth = 3 / z;
        ctx.setLineDash([6 / z, 4 / z]);
        ctx.beginPath();
        ctx.moveTo(this.chain.x, this.chain.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const sz = 8 / z;
      ctx.strokeStyle = '#00bcd4';
      ctx.lineWidth = 1.5 / z;
      ctx.strokeRect(q.x - sz / 2, q.y - sz / 2, sz, sz);
    }
    /* 光源 */
    this.lights.forEach((l, i) => {
      const hot = this.hover?.kind === 'lamp' && this.hover.index === i;
      if (mode === 'light') {
        ctx.strokeStyle = l.color;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.5 / z;
        ctx.setLineDash([6 / z, 5 / z]);
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.range * CELL_SIZE, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = l.color;
      ctx.strokeStyle = hot ? '#ffffff' : VTT_COLORS.outline;
      ctx.lineWidth = (hot ? 3 : 2) / z;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 7 / z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    /* 試光 */
    if (mode === 'sight' && this.torch) {
      const t = this.torch;
      ctx.fillStyle = VTT_COLORS.torch;
      ctx.strokeStyle = '#7a3e00';
      ctx.lineWidth = 2.5 / z;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 10 / z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7a3e00';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 3 / z, 0, Math.PI * 2);
      ctx.fill();
    }
    /* 縫（可能漏光的地方） */
    const gaps = this.gaps;
    if (gaps.length) {
      ctx.strokeStyle = VTT_COLORS.gap;
      ctx.lineWidth = 2.5 / z;
      ctx.beginPath();
      for (const g of gaps) {
        const r = Math.max(9 / z, g.width / 2 + 4 / z);
        const mx = (g.x + g.tx) / 2;
        const my = (g.y + g.ty) / 2;
        ctx.moveTo(mx + r, my);
        ctx.arc(mx, my, r, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /** 視線預覽：看不到的地方變暗，光源（與試光）看得到的範圍亮起來、帶一點光的顏色 */
  private drawFog(ctx: CanvasRenderingContext2D, base: DOMMatrix, v: TMat2D, torchRange: number) {
    const sources: { x: number; y: number; r: number; color: string; poly: Vec[] }[] = [];
    if (this.mode === 'sight' && this.torch) {
      const r = torchRange * CELL_SIZE;
      sources.push({
        ...this.torch,
        r,
        color: VTT_COLORS.torch,
        poly: sightPolygon(this.torch, this.walls, { range: r }),
      });
    }
    for (const l of this.lights) {
      const r = l.range * CELL_SIZE;
      const key = `${l.x},${l.y},${r}`;
      let poly = this.lampPolys.get(key);
      if (!poly) {
        poly = sightPolygon(l, this.walls, { range: r, ring: 48 });
        this.lampPolys.set(key, poly);
      }
      sources.push({ x: l.x, y: l.y, r, color: l.color, poly });
    }
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    this.fogEl ??= document.createElement('canvas');
    const el = this.fogEl;
    if (el.width !== W || el.height !== H) {
      el.width = W;
      el.height = H;
    }
    const o = el.getContext('2d');
    if (!o) return;
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.globalCompositeOperation = 'source-over';
    o.clearRect(0, 0, W, H);
    o.fillStyle = 'rgba(6,8,14,0.74)';
    o.fillRect(0, 0, W, H);
    o.setTransform(base);
    o.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
    o.globalCompositeOperation = 'destination-out';
    const trace = (c: CanvasRenderingContext2D, poly: Vec[]) => {
      c.beginPath();
      for (let i = 0; i < poly.length; i++) {
        if (i) c.lineTo(poly[i].x, poly[i].y);
        else c.moveTo(poly[i].x, poly[i].y);
      }
      c.closePath();
    };
    for (const s of sources) {
      if (s.poly.length < 3) continue;
      o.save();
      trace(o, s.poly);
      o.clip();
      const g = o.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.9)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      o.fillStyle = g;
      o.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      o.restore();
    }
    o.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(el, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.setTransform(base);
    ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
    for (const s of sources) {
      if (s.poly.length < 3) continue;
      ctx.save();
      trace(ctx, s.poly);
      ctx.clip();
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, withAlpha(s.color, 0.3));
      g.addColorStop(0.5, withAlpha(s.color, 0.12));
      g.addColorStop(1, withAlpha(s.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      ctx.restore();
    }
    ctx.restore();
  }
}

function withAlpha(hex: string, a: number): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  if (!m) return `rgba(255,210,140,${a})`;
  return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`;
}

export function kindLabel(b: { kind: BarrierKind; open?: boolean }): string {
  if (b.kind === 'door') return b.open ? S.vtt.kinds.doorOpen : S.vtt.kinds.door;
  return b.kind === 'window' ? S.vtt.kinds.window : S.vtt.kinds.wall;
}
