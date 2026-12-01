/**
 * 隨機產生的地圖（gen/ 的 GenPlan）→ 地圖編輯器的物件（規格 F200～F209、3.7）。
 * 做出來的物件與用工具畫的相同（地面、牆壁、格子圖層、裝飾、文字、群組），之後可以照常編輯：
 * - 底色（地面・矩形）＋地形（地面的格子圖層，一格一種顏色）；
 * - 村鎮的每棟建築是一個群組：地板（地面）、牆（牆壁）、門窗與家具（裝飾）、屋外的擺設；二樓、屋頂是另外的群組（隱藏）；
 * - 城市的房子依屋頂分成幾個形狀（一般圖形），樹木是一個形狀；
 * - 城牆（牆壁）、塔（橢圓）、城門（裝飾）組成「城牆」群組；名稱是文字；左下角放比例尺。
 */
import {
  Ellipse,
  type FabricObject,
  Group,
  IText,
  Line,
  Path,
  Rect,
  Shadow,
  StaticCanvas,
  type TMat2D,
} from 'fabric';
import { loopsToSvgPath, mapGrid } from '@/core/grid';
import { solidEntry } from '../cellLogic';
import { STAMPS } from '../gen/props';
import {
  FLOOR_COLORS,
  type GenPlan,
  type PlanLevel,
  type PlanProp,
  type PlanRampart,
  ROOF_COLORS,
  type RoofKind,
  TERRAIN_COLORS,
  TERRAIN_SEQUENCE,
} from '../gen/types';
import { thumbSize } from '../geometry';
import { CELL_SIZE, type MapData, newMapData } from '../model';
import { S } from '../strings';
import { commitCellLayer, newCellGroup, syncCellEntries } from './cells';
import { createDecorInstance, decorName } from './decor';
import { type MapObj, setupFabric, snapshotWorldPosition } from './objects';

const C = CELL_SIZE;
export const WALL_COLOR = '#2b2520';
/** 建築的牆（px；同地圖編輯器牆壁的預設厚度） */
export const WALL_WIDTH = 12;
/** 窗（牆的缺口裡的線） */
export const WINDOW_COLOR = '#86a9bf';
export const WINDOW_WIDTH = 6;
const RAMPART_COLORS = { stone: '#8a8378', palisade: '#6b4a2b' } as const;
const TREE_COLORS = { tree: '#35612a', conifer: '#264a22' } as const;

/** 物件的名稱與編號（同地圖編輯器的 addLayerObject：「<種類><序號>」，序號跟著地圖儲存） */
class Namer {
  nextId = 10;
  counters: Record<string, number> = {};
  /** 依種類編號 */
  numbered(o: MapObj, typeName: string): MapObj {
    this.counters[typeName] = (this.counters[typeName] || 0) + 1;
    return this.named(o, `${typeName}${this.counters[typeName]}`);
  }
  /** 指定名稱 */
  named(o: MapObj, name: string): MapObj {
    o._layerId = this.nextId++;
    o._isMapLayer = true;
    o._layerName = name;
    return o;
  }
}

function wallShadow(): Shadow {
  return new Shadow({ color: '#0000008c', blur: 8, offsetX: 0, offsetY: 0, affectStroke: true });
}

/** 地面（單色）的圖樣設定（同用地面工具畫的） */
function groundFlags(o: MapObj, color: string): MapObj {
  o._isGroundLayer = true;
  o._patternOffsetX = 0;
  o._patternOffsetY = 0;
  o._patternRotation = 0;
  o._patternScale = 1;
  o._patternState = { mode: 'solid', id: null, genreId: 'all', solidColor: color };
  return o;
}

function wallFlags(o: MapObj, color: string): MapObj {
  o._isWallLayer = true;
  o._patternOffsetX = 0;
  o._patternOffsetY = 0;
  o._patternRotation = 0;
  o._patternScale = 1;
  o._patternState = { mode: 'solid', id: null, genreId: 'all', solidColor: color };
  return o;
}

const fmt = (v: number) => String(Math.round(v * 100) / 100);

/** 地板：同一種地板的格子合成一個形狀 */
function floorPath(cells: { col: number; row: number }[], color: string): MapObj | null {
  const d = loopsToSvgPath(mapGrid('square', C).outline(cells));
  if (!d) return null;
  const p = new Path(d, {
    fill: color,
    stroke: null,
    strokeWidth: 0,
    fillRule: 'evenodd',
    objectCaching: false,
  }) as unknown as MapObj;
  return groundFlags(p, color);
}

/** 牆：所有牆段做成一個路徑（方頭線端，轉角接得起來） */
function wallPath(level: PlanLevel): MapObj | null {
  if (!level.walls.length) return null;
  const d = level.walls
    .map((w) => `M ${fmt(w.x1 * C)} ${fmt(w.y1 * C)} L ${fmt(w.x2 * C)} ${fmt(w.y2 * C)}`)
    .join(' ');
  const p = new Path(d, {
    fill: '',
    stroke: WALL_COLOR,
    strokeWidth: WALL_WIDTH,
    strokeLineCap: 'square',
    strokeLineJoin: 'miter',
    objectCaching: false,
    shadow: wallShadow(),
  }) as unknown as MapObj;
  return wallFlags(p, WALL_COLOR);
}

/** 窗：牆的缺口裡一條細的淺藍線（一個樓層的窗合成一個路徑，同牆壁） */
function windowPath(level: PlanLevel): MapObj | null {
  const list = level.openings.filter((o) => o.kind === 'window');
  if (!list.length) return null;
  const d = list
    .map((o) =>
      o.horizontal
        ? `M ${fmt((o.x - 0.5) * C)} ${fmt(o.y * C)} L ${fmt((o.x + 0.5) * C)} ${fmt(o.y * C)}`
        : `M ${fmt(o.x * C)} ${fmt((o.y - 0.5) * C)} L ${fmt(o.x * C)} ${fmt((o.y + 0.5) * C)}`,
    )
    .join(' ');
  const p = new Path(d, {
    fill: '',
    stroke: WINDOW_COLOR,
    strokeWidth: WINDOW_WIDTH,
    strokeLineCap: 'butt',
    strokeLineJoin: 'miter',
    objectCaching: false,
  }) as unknown as MapObj;
  return wallFlags(p, WINDOW_COLOR);
}

/** 擺設 → 裝飾圖章（大小、旋轉、顏色）；圖檔讀不到時 null */
async function decorOf(prop: PlanProp): Promise<MapObj | null> {
  const def = STAMPS[prop.kind];
  const o = await createDecorInstance(
    def.decor,
    {
      centerX: prop.x * C,
      centerY: prop.y * C,
      scale: 1,
      rotation: prop.rot,
      flipX: false,
      flipY: false,
      fill: def.fill,
      stroke: null,
    },
    C,
  );
  if (!o) return null;
  const bw = o.width || 1;
  const bh = o.height || 1;
  const sx = (prop.w * C) / bw;
  const sy = (prop.h * C) / bh;
  if (def.fit === 'stretch') o.set({ scaleX: sx, scaleY: sy });
  else {
    const s = Math.min(sx, sy);
    o.set({ scaleX: s, scaleY: s });
  }
  o._decorScale = Math.round(Math.max(prop.w, prop.h) * 1000) / 1000;
  o.setCoords();
  return o;
}

function openingProp(o: PlanLevel['openings'][number]): PlanProp {
  const def = STAMPS[o.kind];
  return { kind: o.kind, x: o.x, y: o.y, w: def.w, h: def.h, rot: o.horizontal ? 0 : 90 };
}

/** 一個樓層的物件（由下而上：地板、牆、門窗、家具） */
async function levelObjects(level: PlanLevel, n: Namer): Promise<MapObj[]> {
  const out: MapObj[] = [];
  for (const f of level.floors) {
    const p = floorPath(f.cells, FLOOR_COLORS[f.floor]);
    if (p) out.push(n.numbered(p, `${S.prefix.ground}${S.gen.layer.floor}`));
  }
  const wall = wallPath(level);
  if (wall) out.push(n.numbered(wall, `${S.prefix.wall}${S.gen.layer.wall}`));
  const win = windowPath(level);
  if (win) out.push(n.numbered(win, `${S.prefix.wall}${S.gen.layer.windows}`));
  for (const o of level.openings) {
    if (o.kind !== 'door') continue;
    const d = await decorOf(openingProp(o));
    if (d) out.push(n.numbered(d, S.prefix.decor + decorName(STAMPS[o.kind].decor)));
  }
  for (const pr of level.props) {
    const d = await decorOf(pr);
    if (d) out.push(n.numbered(d, S.prefix.decor + decorName(STAMPS[pr.kind].decor)));
  }
  return out;
}

async function decorList(list: readonly PlanProp[], n: Namer): Promise<MapObj[]> {
  const out: MapObj[] = [];
  for (const pr of list) {
    const d = await decorOf(pr);
    if (d) out.push(n.numbered(d, S.prefix.decor + decorName(STAMPS[pr.kind].decor)));
  }
  return out;
}

function group(children: FabricObject[], hidden = false): MapObj {
  /* 地面、牆壁記下世界座標（同地圖編輯器的房間：群組裡的圖樣對齊用） */
  for (const c of children) {
    const m = c as MapObj;
    if (m._isGroundLayer || m._isWallLayer) snapshotWorldPosition(m);
  }
  const g = new Group(children, { objectCaching: true }) as unknown as MapObj;
  if (hidden) g.set({ visible: false });
  return g;
}

/** 城牆：牆（折線）＋塔（橢圓）＋城門（裝飾） */
function rampartObjects(r: PlanRampart, n: Namer): MapObj[] {
  const out: MapObj[] = [];
  const color = RAMPART_COLORS[r.style];
  const pts = [];
  for (let i = 0; i < r.pts.length; i += 2)
    pts.push(`${fmt(r.pts[i] * C)} ${fmt(r.pts[i + 1] * C)}`);
  const d = `M ${pts.join(' L ')}${r.closed ? ' z' : ''}`;
  const wall = new Path(d, {
    fill: '',
    stroke: color,
    strokeWidth: r.width * C,
    strokeLineCap: 'butt',
    strokeLineJoin: r.style === 'stone' ? 'miter' : 'round',
    strokeDashArray: r.style === 'palisade' ? [r.width * C * 0.9, r.width * C * 0.25] : null,
    objectCaching: false,
    shadow: wallShadow(),
  }) as unknown as MapObj;
  out.push(n.numbered(wallFlags(wall, color), `${S.prefix.wall}${S.gen.layer.rampart}`));
  const R = r.towerSize * C;
  for (let i = 0; i < r.towers.length; i += 2) {
    const t = new Ellipse({
      left: r.towers[i] * C,
      top: r.towers[i + 1] * C,
      originX: 'center',
      originY: 'center',
      rx: R,
      ry: R,
      fill: color,
      stroke: WALL_COLOR,
      strokeWidth: 4,
      objectCaching: false,
      shadow: wallShadow(),
    }) as unknown as MapObj;
    out.push(n.numbered(t, S.gen.layer.tower));
  }
  return out;
}

/** 城市的房子：同一種屋頂的合成一個形狀（一般圖形） */
function lotPaths(plan: GenPlan, n: Namer): MapObj[] {
  const out: MapObj[] = [];
  for (const roof of Object.keys(ROOF_COLORS) as RoofKind[]) {
    const lots = plan.lots.filter((l) => l.roof === roof);
    if (!lots.length) continue;
    const d = lots
      .map(
        (l) =>
          `M ${fmt(l.x * C)} ${fmt(l.y * C)} h ${fmt(l.w * C)} v ${fmt(l.h * C)} h ${fmt(-l.w * C)} z`,
      )
      .join(' ');
    const p = new Path(d, {
      fill: ROOF_COLORS[roof],
      stroke: '#2b2520',
      strokeWidth: 3,
      strokeLineJoin: 'miter',
      objectCaching: false,
    }) as unknown as MapObj;
    out.push(n.named(p, S.gen.layer.roofOf(S.gen.roofs[roof])));
  }
  return out;
}

/** 城市的樹：所有樹冠合成一個形狀 */
function treePaths(plan: GenPlan, n: Namer): MapObj[] {
  const out: MapObj[] = [];
  for (const kind of ['tree', 'conifer'] as const) {
    const list = plan.trees.filter((t) => t.kind === kind);
    if (!list.length) continue;
    const d = list
      .map((t) => {
        const r = (t.w / 2) * C;
        const x = t.x * C;
        const y = t.y * C;
        return `M ${fmt(x - r)} ${fmt(y)} a ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(2 * r)} 0 a ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(-2 * r)} 0 z`;
      })
      .join(' ');
    const p = new Path(d, {
      fill: TREE_COLORS[kind],
      stroke: '#1d3518',
      strokeWidth: 2,
      objectCaching: false,
    }) as unknown as MapObj;
    out.push(n.named(p, kind === 'tree' ? S.gen.layer.broadleaf : S.gen.layer.conifer));
  }
  return out;
}

function label(text: string, x: number, y: number, size: number): MapObj {
  const fs = Math.round(size * C);
  const t = new IText(text, {
    left: x * C,
    top: y * C,
    originX: 'center',
    originY: 'center',
    fontFamily: 'Noto Sans TC',
    fontSize: fs,
    fontWeight: 'bold',
    fill: '#1f1a14',
    stroke: '#ffffff',
    strokeWidth: Math.max(2, Math.round(fs * 0.12)),
    paintFirst: 'stroke',
    editable: true,
    objectCaching: false,
  }) as unknown as MapObj;
  t._isMapText = true;
  return t;
}

/** 比例尺：左下角，粗線＋刻度＋「0」「<長度> m」 */
function scaleBar(plan: GenPlan, n: Namer): MapObj {
  /* 長度：10 格（村鎮 15 m、城市 50 m） */
  const cells = 10;
  const x0 = 1 * C;
  const y0 = (plan.rows - 1.4) * C;
  const len = cells * C;
  const parts: FabricObject[] = [
    new Rect({
      left: x0 + len / 2,
      top: y0 - 14,
      width: len + 32,
      height: 84,
      fill: 'rgba(255,255,255,0.8)',
      stroke: null,
      strokeWidth: 0,
      rx: 8,
      ry: 8,
    }),
    new Line([x0, y0, x0 + len, y0], { stroke: '#1f1a14', strokeWidth: 6 }),
  ];
  for (let k = 0; k <= cells; k += cells / 2)
    parts.push(
      new Line([x0 + k * C, y0 - 14, x0 + k * C, y0 + 14], { stroke: '#1f1a14', strokeWidth: 4 }),
    );
  const meters = cells * plan.cellMeters;
  const text = (s: string, x: number, y: number, size: number) =>
    new IText(s, {
      left: x,
      top: y,
      originX: 'center',
      originY: 'center',
      fontFamily: 'Noto Sans TC',
      fontSize: size,
      fill: '#1f1a14',
      objectCaching: false,
    });
  parts.push(
    text('0', x0, y0 - 30, 26),
    text(`${meters / 2}`, x0 + len / 2, y0 - 30, 26),
    text(`${meters} m`, x0 + len, y0 - 30, 26),
    text(S.gen.scaleNote(plan.cellMeters), x0 + len / 2, y0 + 16, 18),
  );
  return n.named(group(parts), S.gen.layer.scale);
}

/** 建築的圖層名稱：只有一棟的照名稱，同名的依序加上序號 */
export function buildingNames(plan: Pick<GenPlan, 'buildings'>): string[] {
  const count = new Map<string, number>();
  for (const b of plan.buildings) count.set(b.name, (count.get(b.name) ?? 0) + 1);
  const seen = new Map<string, number>();
  return plan.buildings.map((b) => {
    if ((count.get(b.name) ?? 0) < 2) return b.name;
    const k = (seen.get(b.name) ?? 0) + 1;
    seen.set(b.name, k);
    return `${b.name}${k}`;
  });
}

export interface Materialized {
  objects: MapObj[];
  nextLayerId: number;
  layerCounters: Record<string, number>;
}

/** 產生的資料 → 地圖編輯器的物件（由下而上） */
export async function materializePlan(plan: GenPlan): Promise<Materialized> {
  setupFabric();
  const n = new Namer();
  const objs: MapObj[] = [];
  const W = plan.cols * C;
  const H = plan.rows * C;
  /* 底色 */
  const baseColor = TERRAIN_COLORS[plan.base];
  const base = groundFlags(
    new Rect({
      left: W / 2,
      top: H / 2,
      originX: 'center',
      originY: 'center',
      width: W,
      height: H,
      fill: baseColor,
      stroke: null,
      strokeWidth: 0,
      objectCaching: false,
    }) as unknown as MapObj,
    baseColor,
  );
  objs.push(n.named(base, S.gen.layer.base));
  /* 地形（格子圖層） */
  const grid = mapGrid('square', C);
  const terrain = newCellGroup({ _isGroundLayer: true });
  const data = terrain._cellData as Map<string, ReturnType<typeof solidEntry>>;
  for (let y = 0; y < plan.rows; y++)
    for (let x = 0; x < plan.cols; x++) {
      const v = plan.terrain[y * plan.cols + x];
      if (!v) continue;
      const t = TERRAIN_SEQUENCE[v - 1];
      if (t) data.set(grid.cellKey(x, y), solidEntry(x, y, TERRAIN_COLORS[t]));
    }
  commitCellLayer(terrain, grid);
  syncCellEntries(terrain);
  objs.push(n.named(terrain, S.gen.layer.terrain));
  /* 戶外的擺設（井、攤位、橋、柵欄…） */
  if (plan.props.length) {
    const list = await decorList(plan.props, n);
    if (list.length) objs.push(n.named(group(list), S.gen.layer.outdoor));
  }
  /* 城市的房子 */
  if (plan.lots.length) {
    const lots = lotPaths(plan, n);
    if (lots.length) objs.push(n.named(group(lots), S.gen.layer.houses));
  }
  /* 村鎮的建築：一棟一個群組（同名的加上序號：民宅1、民宅2…） */
  const names = buildingNames(plan);
  for (const [i, b] of plan.buildings.entries()) {
    const children = [...(await levelObjects(b.ground, n)), ...(await decorList(b.yard, n))];
    if (children.length) objs.push(n.named(group(children), names[i]));
  }
  /* 城牆 */
  if (plan.ramparts.length || plan.gates.length) {
    const parts = plan.ramparts.flatMap((r) => rampartObjects(r, n));
    parts.push(...(await decorList(plan.gates, n)));
    objs.push(n.named(group(parts), S.gen.layer.ramparts));
  }
  /* 樹與草叢 */
  if (plan.trees.length) {
    if (plan.kind === 'city') {
      const trees = treePaths(plan, n);
      if (trees.length) objs.push(n.named(group(trees), S.gen.layer.trees));
    } else {
      const list = await decorList(plan.trees, n);
      if (list.length) objs.push(n.named(group(list), S.gen.layer.trees));
    }
  }
  /* 二樓（隱藏） */
  for (const [i, b] of plan.buildings.entries()) {
    if (!b.upper) continue;
    const children = await levelObjects(b.upper, n);
    if (children.length) objs.push(n.named(group(children, true), S.gen.layer.upper(names[i])));
  }
  /* 屋頂（隱藏） */
  if (plan.roofs && plan.buildings.length) {
    const roofs = plan.buildings.map((b) => {
      const r = new Rect({
        left: (b.x + b.w / 2) * C,
        top: (b.y + b.h / 2) * C,
        originX: 'center',
        originY: 'center',
        width: (b.w + 0.3) * C,
        height: (b.h + 0.3) * C,
        fill: ROOF_COLORS[b.roof],
        stroke: '#2b2520',
        strokeWidth: 4,
        objectCaching: false,
      }) as unknown as MapObj;
      return n.numbered(r, S.gen.layer.roof);
    });
    objs.push(n.named(group(roofs, true), S.gen.layer.roofs));
  }
  /* 名稱 */
  for (const l of plan.labels) objs.push(n.numbered(label(l.text, l.x, l.y, l.size), S.tools.text));
  /* 比例尺 */
  objs.push(scaleBar(plan, n));
  for (const o of objs) o.setCoords();
  return { objects: objs, nextLayerId: n.nextId, layerCounters: n.counters };
}

/**
 * 產生的資料 → 地圖資料（3.1；方格、格子 72 px）與一覽用的縮圖（整張地圖縮到 400 × 250 以內）。
 * 城市不顯示網格（同原作的城市平面圖）。
 */
export async function planToMapData(
  plan: GenPlan,
): Promise<{ data: MapData; thumbnail: string | null }> {
  const m = await materializePlan(plan);
  const t = thumbSize(plan.cols * C, plan.rows * C);
  const canvas = new StaticCanvas(undefined, {
    width: Math.max(1, t.w),
    height: Math.max(1, t.h),
    renderOnAddRemove: false,
    enableRetinaScaling: false,
  });
  try {
    canvas.add(...m.objects);
    for (const o of m.objects) if ((o as MapObj)._isCellLayer) syncCellEntries(o);
    const data: MapData = {
      ...newMapData('square'),
      gridVisible: plan.showGrid,
      nextLayerId: m.nextLayerId,
      layerCounters: m.layerCounters,
      canvas: canvas.toObject() as MapData['canvas'],
    };
    let thumbnail: string | null = null;
    try {
      canvas.setViewportTransform(fitTransform(plan, t.w, t.h, 0));
      canvas.renderAll();
      thumbnail = canvas.toDataURL({ format: 'png', multiplier: 1 });
    } catch {
      thumbnail = null;
    }
    return { data, thumbnail };
  } finally {
    void canvas.dispose();
  }
}

/** 把整張地圖縮放到放得進 w × h（四周留 margin px） */
export function fitTransform(
  plan: Pick<GenPlan, 'cols' | 'rows'>,
  w: number,
  h: number,
  margin = 8,
): TMat2D {
  const mw = plan.cols * C;
  const mh = plan.rows * C;
  const z = Math.max(0.001, Math.min((w - margin * 2) / mw, (h - margin * 2) / mh));
  return [z, 0, 0, z, Math.round((w - mw * z) / 2), Math.round((h - mh * z) / 2)];
}
