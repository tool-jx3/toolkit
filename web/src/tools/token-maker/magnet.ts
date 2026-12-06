/**
 * 磁性套索（規格 F98；token-workshop b922955 的 Magnet，MIT，08a-magnetic.js 的做法照本站的結構改寫）：
 * 線是沿著圖片邊緣最省力的路（livewire.ts），只會離游標走過的地方 reach 以內，游標只吸到很近、很明顯的邊。
 * - 按住拖曳：沿著邊描，放開就收起來（回到起點的那一段也沿著邊）、選取。
 * - 一下一下點：每一點是一個錨點，移動滑鼠時看得到從上一個錨點到游標的線；點回第一個點、Enter 或「完成」收起來，
 *   Backspace／「退一點」拿掉最後一個錨點，Esc／「取消」丟掉。
 * - 線太長時（> 1.5 × auto 個像素），把比較早的部分固定下來、從游標後面 auto ÷ 2 的地方開始新的一段（拖得很長時也不會慢）。
 * 座標都是遮罩的 px。不碰 DOM。
 */
import { buildEdgeMap, type EdgeMap, type Pt, snapToEdge, wireRoute } from './livewire';
import type { Rgba, SelectMode } from './mask';

/** 依畫面上的大小決定（遮罩的 px）：吸附的距離、線可以離手多遠、多長固定一段、點回起點算收起來的距離 */
export interface MagnetScale {
  snap: number;
  reach: number;
  auto: number;
  close: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * perScreenPx：畫面上 1 px 是幾個遮罩 px；span：整個預覽橫跨幾個遮罩 px。
 * 吸附 7 px、離手 16 px（畫面上的 px），固定一段的長度＝預覽寬的 14%、收起來＝2.5%（同原作）。
 */
export function magnetScale(perScreenPx: number, span: number): MagnetScale {
  return {
    snap: clamp(Math.round(7 * perScreenPx), 1, 30),
    reach: clamp(Math.round(16 * perScreenPx), 3, 70),
    auto: Math.max(24, Math.round(span * 0.14)),
    close: span * 0.025,
  };
}

const center = (p: Pt): Pt => ({ x: p.x + 0.5, y: p.y + 0.5 });
const pixelOf = (p: Pt): Pt => ({ x: Math.floor(p.x), y: Math.floor(p.y) });

export class MagnetTrace {
  readonly map: EdgeMap;
  mode: SelectMode;
  /** 一下一下點的模式（第一次放開時沒有拖曳就進入） */
  clicking = false;
  /** 已經固定的線（像素中心） */
  private fixed: Pt[];
  /** 錨點（像素中心；第一個是起點） */
  readonly anchors: Pt[];
  /** 從最後一個錨點到游標的線 */
  private live: Pt[] = [];
  /** 拖曳中游標走過的地方（導引線） */
  private trail: Pt[] = [];
  private raw: Pt;
  private cursor: Pt;

  constructor(
    img: Rgba,
    start: Pt,
    mode: SelectMode,
    private scale: MagnetScale,
  ) {
    this.map = buildEdgeMap(img);
    this.mode = mode;
    const q = snapToEdge(this.map, start, scale.snap);
    this.fixed = [center(q)];
    this.anchors = [center(q)];
    this.raw = start;
    this.cursor = q;
  }

  setScale(scale: MagnetScale): void {
    this.scale = scale;
  }

  /** 從最後一個錨點到游標（拖曳時沿著走過的地方，點點時是直線）的路 */
  private route(): Pt[] {
    const a = this.anchors[this.anchors.length - 1];
    const guide: Pt[] = [a, ...(this.clicking ? [] : this.trail), this.raw];
    return wireRoute(this.map, pixelOf(a), this.cursor, guide, this.scale.reach);
  }

  /**
   * 游標移動（遮罩的 px）。dragging：按著而且真的拖了（記下走過的地方；線太長時固定一段）。
   * 點點的模式時不按也會跟著動。
   */
  move(raw: Pt, dragging: boolean): void {
    const { snap, reach, auto } = this.scale;
    this.raw = raw;
    this.cursor = snapToEdge(this.map, raw, snap);
    if (dragging && !this.clicking) {
      const last = this.trail.length
        ? this.trail[this.trail.length - 1]
        : this.anchors[this.anchors.length - 1];
      if (Math.hypot(raw.x - last.x, raw.y - last.y) >= Math.max(1, reach / 3))
        this.trail.push(raw);
    }
    this.live = this.route();
    if (this.live.length > auto * 1.5 && (dragging || this.clicking)) {
      /* 比較早的部分固定下來，從游標後面 auto ÷ 2 的地方開始新的一段 */
      const keep = Math.round(auto * 0.5);
      const at = this.live.length - 1 - keep;
      const p = this.live[at];
      this.fixed.push(...this.live.slice(1, at + 1));
      this.anchors.push({ x: p.x, y: p.y });
      let nearest = -1;
      let best = Number.POSITIVE_INFINITY;
      this.trail.forEach((t, i) => {
        const d = Math.hypot(t.x - p.x, t.y - p.y);
        if (d < best) {
          best = d;
          nearest = i;
        }
      });
      this.trail = nearest >= 0 ? this.trail.slice(nearest + 1) : [];
      this.live = this.route();
    }
  }

  /**
   * 點點的模式按了一下（沒有拖）：回傳 'close'＝點回第一個點（至少兩個錨點），該收起來了；'point'＝多一個錨點。
   * 還不是點點的模式時（第一次放開）進入點點的模式。
   */
  click(raw: Pt): 'close' | 'point' | 'start' {
    if (!this.clicking) {
      this.clicking = true;
      this.trail = [];
      return 'start';
    }
    const q = snapToEdge(this.map, raw, this.scale.snap);
    const a0 = this.anchors[0];
    if (
      this.anchors.length >= 2 &&
      Math.hypot(q.x + 0.5 - a0.x, q.y + 0.5 - a0.y) <= this.scale.close
    )
      return 'close';
    this.raw = raw;
    this.cursor = q;
    const path = this.route();
    this.fixed.push(...path.slice(1));
    this.anchors.push(center(q));
    this.trail = [];
    this.live = [];
    return 'point';
  }

  /** 拿掉最後一個錨點；只剩起點時回傳 false（整條丟掉） */
  back(): boolean {
    if (this.anchors.length <= 1) return false;
    this.anchors.pop();
    const a = this.anchors[this.anchors.length - 1];
    const at = this.fixed.findIndex(
      (p, i) => i > 0 && Math.abs(p.x - a.x) < 0.6 && Math.abs(p.y - a.y) < 0.6,
    );
    if (at >= 0) this.fixed.length = at + 1;
    else this.fixed.length = 1;
    this.trail = [];
    this.live = this.route();
    return true;
  }

  /** 目前畫得出來的線（固定的＋到游標的） */
  points(): Pt[] {
    return this.fixed.concat(this.live.slice(1));
  }

  /** 收起來：從線的尾巴沿著邊回到起點，回傳整圈（遮罩的 px）；少於 3 點時空的 */
  close(): Pt[] {
    let pts = this.points();
    const end = pts[pts.length - 1];
    const a0 = this.anchors[0];
    if (end && Math.hypot(end.x - a0.x, end.y - a0.y) > 1) {
      const back = wireRoute(this.map, pixelOf(end), pixelOf(a0), [end, a0], this.scale.reach);
      pts = pts.concat(back.slice(1));
    }
    return pts.length >= 3 ? pts : [];
  }
}
