/**
 * 房間 ZIP 的配置（規格 3.13）：每個部件變成螢幕面板還是場景的共用標記、有哪些場景、每張圖怎麼做。
 * 這裡只決定資料（Node 可以測）；畫圖、壓縮、打包在 zipExport.ts。
 *
 * 只用本站驗證過的 CCFOLIA 欄位值（room-zip 規格 3.1；room-layout 規格 D26～D31）：
 * - 面板與標記的 `type` 一律 `object`；鎖定照本站已上線的 cross-section、image-split 的寫法：裝飾固定＝`locked`、
 *   只固定大小＝`freezed`（規格 D26）。
 * - 場景的 `fieldObjectFit` 一律 `cover`；地圖場景的圖先補透明邊到盤面的比例，cover 也不會裁掉地圖。
 * - 沒有圖的面板不輸出：透明備忘用一張 1 × 1 的透明 PNG。
 */
import {
  type CcfoliaItem,
  type CcfoliaMarker,
  type CcfoliaRoomData,
  type CcfoliaScene,
  createItem,
  createMarker,
  createRoom,
  createRoomData,
  createScene,
} from '@/ccfolia';
import { ruleGrid, ruleText } from './draw/items';
import {
  type Doc,
  type ImageRef,
  type Item,
  type ItemKind,
  type LockMode,
  TIME_BANDS,
  type TimeBand,
} from './model';
import { S } from './strings';

export type ZipFormat = 'webp' | 'png';
export interface ZipOptions {
  /** 圖片格式：WebP，或 PNG（照片用 JPEG） */
  format: ZipFormat;
  /** 文字與介面部件用每格 48 px */
  hiDpi: boolean;
}
export const ZIP_DEFAULTS: ZipOptions = { format: 'webp', hiDpi: true };

/** 一格的 px：一般 24、2 倍 48 */
export const CELL_PX = 24;
export const CELL_PX_HI = 48;
/** 照片（背景、前景、時間帶、地圖）的長邊上限 */
export const ZIP_PHOTO_SIDE = 2400;
/** 背景照片的大小（cover） */
export const BG_PHOTO_SIZE = { width: 1920, height: 1080 } as const;
/** 單色背景的圖（px） */
export const SOLID_BG_PX = 48;
/** 大於這個格數的部件不用 2 倍（圖太大；原作的值） */
export const HI_DPI_MAX_CELLS = 50;

/** 要做的一張圖 */
export type ImageJob =
  /** 單色背景（48 × 48） */
  | { kind: 'solid'; color: string }
  /** 背景照片（cover 到 1920 × 1080） */
  | { kind: 'bgPhoto'; image: ImageRef }
  /** 前景（cover 到盤面的比例；band 不是 null 時套時間帶） */
  | { kind: 'fg'; image: ImageRef; band: TimeBand | null; width: number; height: number }
  /** 探索地圖（整張放進盤面的比例，四周補透明） */
  | { kind: 'map'; image: ImageRef; width: number; height: number }
  /**
   * 部件畫成圖；cell 是規則帶的一項（格，部件內、畫面上的位置）；
   * fit：照 3.13.6 壓到 1 MB 以下（放了圖的地圖窗、原圖比格數大的圖片部件），否則一次輸出
   */
  | {
      kind: 'part';
      itemId: string;
      cellPx: number;
      cell: { x: number; y: number; width: number; height: number } | null;
      fit: boolean;
    }
  /** 動態 PNG 原樣 */
  | { kind: 'raw'; itemId: string; image: ImageRef }
  /** 1 × 1 的透明 PNG（透明備忘） */
  | { kind: 'clear' };

/** 部件在哪些場景：所有場景（螢幕面板）／封面（地圖以外的場景）／地圖場景 */
export type Placement = 'all' | 'cover' | 'map';

export interface PanelPlan {
  /** 面板的鍵（規則帶的一項是「部件 id#項目」） */
  key: string;
  itemId: string;
  /** 檢查表上的名稱 */
  label: string;
  job: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  locked: boolean;
  freezed: boolean;
  active: boolean;
  memo: string;
  placement: Placement;
}

export type SceneKey = 'cover' | TimeBand | 'map';
export interface ScenePlan {
  key: SceneKey;
  name: string;
  /** 前景的圖（job） */
  fg: string | null;
  fieldWidth: number;
  fieldHeight: number;
  displayGrid: boolean;
  /** 這個場景放哪一組共用標記 */
  markers: 'cover' | 'map';
}

export interface ZipPlan {
  /** 房間背景的圖（job） */
  bg: string;
  jobs: Map<string, ImageJob>;
  /** 每張圖的用途（檢查表） */
  roles: Map<string, string>;
  panels: PanelPlan[];
  /** 沒有場景時是空的 */
  scenes: ScenePlan[];
  /** 一開始的場景 */
  start: SceneKey;
  /** 沒有匯出、或換了放法的部件（檢查表） */
  notes: string[];
}

/** 匯出的順序：標題 → 規則帶 → 透明備忘 → 立繪位 → 地圖窗 → 拍立得 → 卡片 → 圖片 → 外框（同種照上下、左右） */
const KIND_RANK: Record<ItemKind, number> = {
  title: 1,
  rules: 2,
  memo: 3,
  standee: 4,
  mapSlot: 5,
  polaroid: 6,
  card: 7,
  image: 8,
  frame: 9,
};
/** 「自動」時只在封面的種類（有地圖場景時，切到地圖就消失） */
const COVER_KINDS: ReadonlySet<ItemKind> = new Set([
  'frame',
  'title',
  'card',
  'mapSlot',
  'standee',
  'polaroid',
]);

/**
 * 鎖定 → CCFOLIA 的 locked、freezed（規格 D26）：裝飾固定＝locked；只固定大小＝freezed
 * （同本站已上線的 cross-section、image-split）；不鎖＝兩個都 false。
 */
export function lockFlags(lock: LockMode): { locked: boolean; freezed: boolean } {
  return { locked: lock === 'decor', freezed: lock === 'moveOnly' };
}

/** 依格數決定前景的圖大小：一般每格 24 px，2 倍而且原圖夠大時最多 48 px；長邊不超過 2400（取 24 的倍數） */
export function fgPixels(
  cols: number,
  rows: number,
  src: Pick<ImageRef, 'width' | 'height'>,
  hiDpi: boolean,
): { width: number; height: number; cellPx: number } {
  const fit = Math.min(src.width / cols, src.height / rows);
  const cellPx = hiDpi && fit > CELL_PX ? Math.min(CELL_PX_HI, fit) : CELL_PX;
  let width = Math.max(cols * CELL_PX, Math.round(cols * cellPx));
  let height = Math.max(rows * CELL_PX, Math.round(rows * cellPx));
  const long = Math.max(width, height);
  if (long > ZIP_PHOTO_SIDE) {
    const k = ZIP_PHOTO_SIDE / long;
    width = Math.max(24, Math.round((width * k) / 24) * 24);
    height = Math.max(24, Math.round((height * k) / 24) * 24);
  }
  return { width, height, cellPx };
}

/** 地圖場景的圖大小：盤面的比例，每格 24～48 px（原圖夠大時用到 48），長邊不超過 2400 */
export function mapPixels(
  cols: number,
  rows: number,
  src: Pick<ImageRef, 'width' | 'height'>,
): { width: number; height: number } {
  const native = Math.max(src.width / cols, src.height / rows);
  const k = Math.min(CELL_PX_HI, ZIP_PHOTO_SIDE / Math.max(cols, rows), Math.max(CELL_PX, native));
  return { width: Math.max(1, Math.round(cols * k)), height: Math.max(1, Math.round(rows * k)) };
}

/** 地圖場景的格數範圍（原作 4～120） */
export const MAP_FIELD_MIN = 4;
/** 放地圖圖片時的寬（格；高照圖片比例，至少 8；原作的值） */
export const MAP_AUTO_WIDTH = 36;
export const MAP_AUTO_MIN_HEIGHT = 8;

/** 放地圖圖片時的盤面格數 */
export function mapFieldFor(src: Pick<ImageRef, 'width' | 'height'>): {
  fieldWidth: number;
  fieldHeight: number;
} {
  const h = Math.round((MAP_AUTO_WIDTH * src.height) / Math.max(1, src.width));
  return {
    fieldWidth: MAP_AUTO_WIDTH,
    fieldHeight: Math.min(120, Math.max(MAP_AUTO_MIN_HEIGHT, h)),
  };
}

/** 原圖比格數大的圖片部件（原圖的長邊 > 部件的長邊格數 × 24 px） */
export function isBigImage(it: Item): boolean {
  if (it.kind !== 'image') return false;
  const src = it.edited ?? it.image;
  return Math.max(src.width, src.height) > Math.max(it.width, it.height) * CELL_PX;
}

/** 這個部件的圖要不要照 3.13.6 壓到 1 MB 以下（不分每格 24 或 48 px） */
export const partNeedsFit = (it: Item): boolean =>
  (it.kind === 'mapSlot' && it.image !== null) || isBigImage(it);

/** 部件畫成圖時每格幾 px（規格 3.13.5） */
export function partCellPx(it: Item, hiDpi: boolean): number {
  if (it.kind === 'mapSlot' && it.image) return CELL_PX_HI;
  if (!hiDpi) return CELL_PX;
  if (it.kind === 'rules') return CELL_PX_HI;
  if (it.kind === 'frame' || Math.max(it.width, it.height) > HI_DPI_MAX_CELLS) return CELL_PX;
  if (it.kind === 'image') return isBigImage(it) ? CELL_PX_HI : CELL_PX;
  return it.kind === 'title' ||
    it.kind === 'card' ||
    it.kind === 'standee' ||
    it.kind === 'polaroid'
    ? CELL_PX_HI
    : CELL_PX;
}

/** 有地圖場景時的放法（沒有地圖場景時一律所有場景） */
function placementOf(it: Item, hasMap: boolean): Placement | null {
  if (!hasMap) return it.sceneScope === 'map' ? null : 'all';
  const want =
    it.sceneScope === 'auto' ? (COVER_KINDS.has(it.kind) ? 'cover' : 'all') : it.sceneScope;
  /* 共用標記沒有「一開始不顯示」：隱藏待機的部件只能當螢幕面板（所有場景） */
  if (want !== 'all' && !it.active) return 'all';
  return want;
}

/** 時間帶的場景：有前景圖時，勾選的時段（一開始用的那個也算） */
function bandScenes(d: Doc): TimeBand[] {
  if (!d.room.fgPhoto) return [];
  const want = new Set<TimeBand>(d.scenePack.include);
  if (d.scenePack.start !== 'none') want.add(d.scenePack.start);
  return TIME_BANDS.filter((b) => want.has(b));
}

const partName = (it: Item): string => it.name || S.zip.unnamed;

export function planRoomZip(d: Doc, o: ZipOptions): ZipPlan {
  const jobs = new Map<string, ImageJob>();
  const roles = new Map<string, string>();
  const notes: string[] = [];
  const addJob = (key: string, job: ImageJob, role: string) => {
    if (!jobs.has(key)) {
      jobs.set(key, job);
      roles.set(key, role);
    }
    return key;
  };

  /* 背景與前景 */
  const room = d.room;
  const bg =
    room.bgMode === 'photo' && room.bgPhoto
      ? addJob('bg', { kind: 'bgPhoto', image: room.bgPhoto }, S.zip.roles.bgPhoto)
      : addJob('bg', { kind: 'solid', color: room.bgColor }, S.zip.roles.bgSolid);
  const fgSize = room.fgPhoto
    ? fgPixels(room.fieldWidth, room.fieldHeight, room.fgPhoto, o.hiDpi)
    : null;
  const fgJob = (band: TimeBand | null): string | null =>
    room.fgPhoto && fgSize
      ? addJob(
          `fg:${band ?? 'none'}`,
          { kind: 'fg', image: room.fgPhoto, band, width: fgSize.width, height: fgSize.height },
          band
            ? S.zip.roles.band(S.band.names[band], room.fieldWidth, room.fieldHeight)
            : S.zip.roles.fg(room.fieldWidth, room.fieldHeight),
        )
      : null;
  const coverFg = fgJob(null);
  if (!room.fgPhoto) notes.push(S.zip.notes.noFg);

  /* 場景 */
  const map = d.mapScene;
  const hasMap = map.enabled && map.image !== null;
  if (map.enabled && !map.image) notes.push(S.zip.notes.noMapImage);
  const bands = bandScenes(d);
  if (!room.fgPhoto && (d.scenePack.include.length || d.scenePack.start !== 'none')) {
    notes.push(S.zip.notes.bandsNeedFg);
  }
  const scenes: ScenePlan[] = [];
  if (bands.length || hasMap) {
    const fieldOf = { fieldWidth: room.fieldWidth, fieldHeight: room.fieldHeight };
    scenes.push({
      key: 'cover',
      name: S.zip.coverScene,
      fg: coverFg,
      ...fieldOf,
      displayGrid: false,
      markers: 'cover',
    });
    for (const b of bands) {
      scenes.push({
        key: b,
        name: S.band.names[b],
        fg: fgJob(b),
        ...fieldOf,
        displayGrid: false,
        markers: 'cover',
      });
    }
    if (hasMap && map.image) {
      const px = mapPixels(map.fieldWidth, map.fieldHeight, map.image);
      scenes.push({
        key: 'map',
        name: map.name || S.mapScene.defaultName,
        fg: addJob(
          'map',
          { kind: 'map', image: map.image, ...px },
          S.zip.roles.map(map.fieldWidth, map.fieldHeight),
        ),
        fieldWidth: map.fieldWidth,
        fieldHeight: map.fieldHeight,
        displayGrid: true,
        markers: 'map',
      });
    }
  }
  const start: SceneKey =
    room.fgPhoto && d.scenePack.start !== 'none' ? d.scenePack.start : 'cover';

  /* 部件 */
  const ordered = d.items
    .map((it, i) => ({ it, i }))
    .sort(
      (a, b) =>
        KIND_RANK[a.it.kind] - KIND_RANK[b.it.kind] ||
        a.it.y - b.it.y ||
        a.it.x - b.it.x ||
        a.i - b.i,
    )
    .map((e) => e.it);
  const panels: PanelPlan[] = [];
  for (const it of ordered) {
    const placement = placementOf(it, hasMap);
    const name = partName(it);
    if (placement === null) {
      notes.push(S.zip.notes.mapOnlyWithoutMap(name));
      continue;
    }
    if (hasMap && it.sceneScope !== 'all' && !it.active && placement === 'all') {
      const wanted = it.sceneScope === 'auto' ? COVER_KINDS.has(it.kind) : true;
      if (wanted) notes.push(S.zip.notes.hiddenToAll(name));
    }
    const base = {
      itemId: it.id,
      x: it.x,
      y: it.y,
      width: it.width,
      height: it.height,
      z: it.z,
      ...lockFlags(it.lock),
      active: it.active,
      placement,
    };
    if (it.kind === 'memo') {
      if (!it.memo.trim()) {
        notes.push(S.zip.notes.emptyMemo(name));
        continue;
      }
      const job = addJob('clear', { kind: 'clear' }, S.zip.roles.clear);
      panels.push({ ...base, key: it.id, label: name, job, memo: it.memo });
      continue;
    }
    if (it.kind === 'rules') {
      const cells = ruleGrid(it);
      if (!cells.length) {
        notes.push(S.zip.notes.noRules(name));
        continue;
      }
      const cellPx = partCellPx(it, o.hiDpi);
      for (const c of cells) {
        /* 翻轉時，畫面上那個位置畫的是哪一項 */
        const sx = it.flipH ? it.width - c.x - c.width : c.x;
        const sy = it.flipV ? it.height - c.y - c.height : c.y;
        const rule = it.rules[c.index];
        const label = `${name}［${ruleText(it, rule.key, rule.label)}］`;
        const cell = { x: sx, y: sy, width: c.width, height: c.height };
        const job = addJob(
          `cell:${it.id}:${c.index}`,
          { kind: 'part', itemId: it.id, cellPx, cell, fit: false },
          S.zip.roles.part(label, c.width, c.height),
        );
        panels.push({
          ...base,
          key: `${it.id}#${rule.key}`,
          label,
          job,
          x: it.x + sx,
          y: it.y + sy,
          width: c.width,
          height: c.height,
          memo: rule.memo,
        });
      }
      continue;
    }
    if (it.kind === 'image' && it.image.apng && !it.edited) {
      const job = addJob(
        `raw:${it.id}`,
        { kind: 'raw', itemId: it.id, image: it.image },
        S.zip.roles.apng(name),
      );
      panels.push({ ...base, key: it.id, label: name, job, memo: it.memo });
      continue;
    }
    const job = addJob(
      `part:${it.id}`,
      {
        kind: 'part',
        itemId: it.id,
        cellPx: partCellPx(it, o.hiDpi),
        cell: null,
        fit: partNeedsFit(it),
      },
      S.zip.roles.part(name, it.width, it.height),
    );
    panels.push({ ...base, key: it.id, label: name, job, memo: it.memo });
  }

  return { bg, jobs, roles, panels, scenes, start, notes };
}

/** 一組共用標記（同一個部件在每個場景用同一個 id，同 room-zip） */
function markerGroup(
  panels: readonly PanelPlan[],
  placement: 'cover' | 'map',
  fileOf: (job: string) => string,
  idOf: (key: string) => string,
): Record<string, CcfoliaMarker> {
  const out: Record<string, CcfoliaMarker> = {};
  for (const p of panels) {
    if (p.placement !== placement) continue;
    out[idOf(p.key)] = createMarker({
      x: p.x,
      y: p.y,
      z: p.z,
      width: p.width,
      height: p.height,
      locked: p.locked,
      freezed: p.freezed,
      text: p.memo,
      imageUrl: fileOf(p.job),
    });
  }
  return out;
}

/**
 * 組出 `__data.json`（resources 由 buildRoomZip 填）。fileOf：job → 房間 ZIP 裡的圖檔名；newId：entities 的 id。
 */
export function roomDataFrom(
  d: Doc,
  plan: ZipPlan,
  fileOf: (job: string) => string,
  newId: () => string,
): CcfoliaRoomData {
  const ids = new Map<string, string>();
  const idOf = (key: string) => {
    let id = ids.get(key);
    if (!id) {
      id = newId();
      ids.set(key, id);
    }
    return id;
  };
  const items: Record<string, CcfoliaItem> = {};
  let order = 0;
  for (const p of plan.panels) {
    if (p.placement !== 'all') continue;
    order += 1;
    items[idOf(p.key)] = createItem({
      x: p.x,
      y: p.y,
      z: p.z,
      width: p.width,
      height: p.height,
      locked: p.locked,
      freezed: p.freezed,
      active: p.active,
      memo: p.memo,
      imageUrl: fileOf(p.job),
      order,
    });
  }
  const cover = markerGroup(plan.panels, 'cover', fileOf, idOf);
  const onMap = markerGroup(plan.panels, 'map', fileOf, idOf);
  const bgFile = fileOf(plan.bg);
  const scenes: Record<string, CcfoliaScene> = {};
  let startId: string | null = null;
  let startFg: string | null = null;
  plan.scenes.forEach((s, i) => {
    const id = newId();
    const fg = s.fg ? fileOf(s.fg) : null;
    scenes[id] = createScene({
      name: s.name,
      order: i + 1,
      backgroundUrl: bgFile,
      foregroundUrl: fg,
      fieldObjectFit: 'cover',
      fieldWidth: s.fieldWidth,
      fieldHeight: s.fieldHeight,
      displayGrid: s.displayGrid,
      markers: structuredClone(s.markers === 'map' ? onMap : cover),
    });
    if (s.key === plan.start) {
      startId = id;
      startFg = fg;
    }
  });
  const coverFg = plan.jobs.has('fg:none') ? fileOf('fg:none') : null;
  return createRoomData({
    room: createRoom({
      backgroundUrl: bgFile,
      foregroundUrl: startId ? startFg : coverFg,
      fieldWidth: d.room.fieldWidth,
      fieldHeight: d.room.fieldHeight,
      markers: structuredClone(cover),
      sceneId: startId,
    }),
    items,
    scenes,
  });
}
