/**
 * 拖曳設備時的快取（規格 D26，2026-12-10）：拖曳中每一格和整張重畫**逐像素相同**，只是少畫不會變的部分。
 *
 * 整張的順序（render.ts）：紙 → 天空、地層、屋頂 → 每間區域（外殼 → 設備 → GM 的虛線框、選取框）→ 縫、通道 →
 * 淹水 → 光與暗 → 格線、樓層標示、區域名、備註、隔間的把手 → 外框 → 紙的老舊 → 圖框。拖的那件（F）夾在中間。
 *
 * - 拖曳開始時畫兩張：`under`＝畫到 F 之前（F 那間的外殼與排在 F 前面的設備為止）；
 *   `base`＝沒有 F 的整張（under 接著畫剩下的，不畫 F、不算 F 的光）。拖曳中 F 只在自己的區域裡左右（牆上的也上下）。
 * - 每一格：F 碰得到的範圍 S＝F 那間往外 FIXTURE_REACH 格，再加上 F 的光照得到的圓（夜、停電、事件後）。
 *   S 以外和 base 相同（F 只會畫在 S 裡）；S 裡面在另一張畫布（work）上從 under 的那一塊接著畫：
 *   F → 那間排在後面的設備、虛線框 → 之後的區域裡碰得到 S 的 → 縫、通道、淹水、光與暗（全部的光照樣算）、
 *   格線、名字、備註、把手、外框、紙的老舊、圖框——都照整張的順序、不加裁切，最後把 S 那一塊整塊搬到畫面上。
 * - 不做的兩種（逐像素對不上）：把「上面的層」先畫成一張再疊（半透明的疊法在 8 位元下有捨入，先合成再疊和逐層疊差 1～5 階）；
 *   用裁切只重畫 S（Skia 的路徑碰到裁切邊時會先切開曲線再畫，裁切裡面也會差到 16 階）。
 * - 作廢：作品除了 F 的位置以外有任何改變（設定、場景、復原、F 本身的其他欄位）、GM 用／PL 用、選取、畫面的倍率與位置、
 *   畫布的大小改變時重建；字型載入完成時由呼叫的人丟掉（drop）。放開時丟掉，整張重畫。
 */
import { fixtureDef } from '../model/catalog';
import type { Layout, Rect } from '../model/layout';
import { momentOfEnv, type SectionDoc } from '../model/types';
import { lightReach } from './lighting';
import {
  drawScene,
  FIXTURE_REACH,
  lightOf,
  placeFixture,
  primeBatch,
  type SceneOpts,
} from './render';

/** 裝置像素的矩形（整數） */
interface PxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Matrix = readonly [number, number, number, number, number, number];

interface Key {
  doc: SectionDoc;
  index: number;
  opts: string;
  m: Matrix;
  width: number;
  height: number;
}

/** 反鋸齒的邊與換算的誤差（裝置像素） */
const EDGE_PX = 2;

const grow = (r: Rect, d: number): Rect => ({
  x: r.x - d,
  y: r.y - d,
  w: r.w + 2 * d,
  h: r.h + 2 * d,
});

function union(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
}

/** 世界座標的矩形 → 蓋住它的裝置像素（往外 EDGE_PX、夾在畫布裡；空的是 null） */
function toPx(r: Rect, m: Matrix, width: number, height: number): PxRect | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [x, y] of [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x, r.y + r.h],
    [r.x + r.w, r.y + r.h],
  ]) {
    xs.push(m[0] * x + m[2] * y + m[4]);
    ys.push(m[1] * x + m[3] * y + m[5]);
  }
  const x0 = Math.max(0, Math.floor(Math.min(...xs)) - EDGE_PX);
  const y0 = Math.max(0, Math.floor(Math.min(...ys)) - EDGE_PX);
  const x1 = Math.min(width, Math.ceil(Math.max(...xs)) + EDGE_PX);
  const y1 = Math.min(height, Math.ceil(Math.max(...ys)) + EDGE_PX);
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

const meets = (a: PxRect, b: PxRect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** 除了第 index 件設備的位置（rx、ry）以外都一樣嗎 */
function sameButPlace(a: SectionDoc, b: SectionDoc, index: number): boolean {
  const ka = Object.keys(a) as (keyof SectionDoc)[];
  if (ka.length !== Object.keys(b).length) return false;
  for (const k of ka) if (k !== 'items' && a[k] !== b[k]) return false;
  if (a.items.length !== b.items.length) return false;
  for (let i = 0; i < a.items.length; i++)
    if (i !== index && a.items[i] !== b.items[i]) return false;
  const x = a.items[index] as unknown as Record<string, unknown>;
  const y = b.items[index] as unknown as Record<string, unknown>;
  const kx = Object.keys(x);
  if (kx.length !== Object.keys(y).length) return false;
  return kx.every((k) => k === 'rx' || k === 'ry' || x[k] === y[k]);
}

/** 影響畫法的選項（拖曳中的快取只用在編輯畫面：沒有 seal、part） */
const optsKey = (o: SceneOpts): string =>
  JSON.stringify([
    o.audience,
    o.env,
    o.flood,
    o.crop,
    !!o.transparent,
    o.edit?.sel ?? null,
    !!o.edit?.handles,
  ]);

function sizeTo(cv: HTMLCanvasElement | null, width: number, height: number): HTMLCanvasElement {
  const c = cv ?? document.createElement('canvas');
  if (c.width !== width) c.width = width;
  if (c.height !== height) c.height = height;
  return c;
}

/** 整塊搬像素（同樣大小、整數位置；不縮放、不平滑，搬過去和原本逐像素相同） */
function copyPx(to: CanvasRenderingContext2D, from: HTMLCanvasElement, r: PxRect | null): void {
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.globalAlpha = 1;
  to.globalCompositeOperation = 'source-over';
  to.imageSmoothingEnabled = false;
  if (r) {
    to.clearRect(r.x, r.y, r.w, r.h);
    to.drawImage(from, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
  } else {
    to.clearRect(0, 0, to.canvas.width, to.canvas.height);
    to.drawImage(from, 0, 0);
  }
  to.restore();
}

export class DragCache {
  private under: HTMLCanvasElement | null = null;
  private base: HTMLCanvasElement | null = null;
  private work: HTMLCanvasElement | null = null;
  private key: Key | null = null;
  /** 測試用：重建與用快取畫的次數 */
  readonly stats = { builds: 0, frames: 0 };

  /**
   * 拖曳中的一格：用快取畫到 c（c 已經縮放成世界座標）。不能用時回傳 false，由呼叫的人整張重畫。
   */
  draw(
    c: CanvasRenderingContext2D,
    doc: SectionDoc,
    L: Layout,
    o: SceneOpts,
    item: string,
  ): boolean {
    const index = doc.items.findIndex((it) => it.id === item);
    if (index < 0 || o.seal || o.part || typeof document === 'undefined') {
      this.drop();
      return false;
    }
    const t = c.getTransform();
    const m: Matrix = [t.a, t.b, t.c, t.d, t.e, t.f];
    const { width, height } = c.canvas;
    const opts = optsKey(o);
    const k = this.key;
    const fresh =
      k &&
      k.index === index &&
      k.opts === opts &&
      k.width === width &&
      k.height === height &&
      k.m.every((v, i) => v === m[i]) &&
      sameButPlace(k.doc, doc, index);
    if (!fresh) this.build(doc, L, o, item, m, width, height, index, opts);
    const { under, base, work } = this;
    if (!under || !base || !work) return false;
    const s = this.reach(doc, L, o, index, m, width, height);
    if (s) {
      const w = work.getContext('2d');
      if (!w) return false;
      copyPx(w, under, s);
      w.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
      primeBatch(w);
      const within = (r: Rect) => {
        const p = toPx(r, m, width, height);
        return !!p && meets(p, s);
      };
      drawScene(w, doc, L, { ...o, part: { item, part: 'over', focus: { within, px: s } } });
    }
    copyPx(c, base, null);
    if (s) copyPx(c, work, s);
    this.stats.frames++;
    return true;
  }

  /** 丟掉快取（放開、字型載入完成、離開畫面） */
  drop(): void {
    this.key = null;
    for (const cv of [this.under, this.base, this.work]) if (cv) cv.width = cv.height = 0;
    this.under = this.base = this.work = null;
  }

  private build(
    doc: SectionDoc,
    L: Layout,
    o: SceneOpts,
    item: string,
    m: Matrix,
    width: number,
    height: number,
    index: number,
    opts: string,
  ): void {
    this.under = sizeTo(this.under, width, height);
    this.base = sizeTo(this.base, width, height);
    this.work = sizeTo(this.work, width, height);
    const u = this.under.getContext('2d');
    const b = this.base.getContext('2d');
    if (!u || !b) {
      this.drop();
      return;
    }
    u.setTransform(1, 0, 0, 1, 0, 0);
    u.clearRect(0, 0, width, height);
    u.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
    primeBatch(u);
    drawScene(u, doc, L, { ...o, part: { item, part: 'under' } });
    copyPx(b, this.under, null);
    b.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
    primeBatch(b);
    drawScene(b, doc, L, { ...o, part: { item, part: 'rest' } });
    this.key = { doc, index, opts, m, width, height };
    this.stats.builds++;
  }

  /** 這一格 F 碰得到的範圍（裝置像素）：F 那間往外 FIXTURE_REACH 格＋F 的光照得到的圓 */
  private reach(
    doc: SectionDoc,
    L: Layout,
    o: SceneOpts,
    index: number,
    m: Matrix,
    width: number,
    height: number,
  ): PxRect | null {
    const it = doc.items[index];
    const rb = L.rooms.find((r) => r.room.id === it.room);
    if (!rb) return null;
    let area = grow(rb, FIXTURE_REACH);
    const def = fixtureDef(it.kind);
    const pl = def ? placeFixture(rb, it, momentOfEnv(o.env) === 'after') : null;
    const light = def && pl ? lightOf(def, it, pl) : null;
    if (light && o.env !== 'day') {
      const r = lightReach(light);
      area = union(area, { x: light.x - r, y: light.y - r, w: 2 * r, h: 2 * r });
    }
    return toPx(area, m, width, height);
  }
}
