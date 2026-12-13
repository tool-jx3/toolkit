/**
 * room-layout 房間 ZIP 的配置（規格 F100～F122、3.13、D26～D35）：
 * - 和原作（KIIN Room Atelier，file:// 擋外部連線、讀出它組的 __data.json）比對六種版面的面板、共用標記、場景的位置與格數。
 * - 只用本站驗證過的欄位值（type object、fieldObjectFit cover、沒有 imageUrl null）；鎖定照 cross-section、image-split（D26）。
 * - 用假的圖組出 ZIP，checkRoomZip 讀回來檢查。
 */
import { describe, expect, it } from 'vitest';
import {
  buildRoomZip,
  checkRoomZip,
  packRoomImage,
  type RoomImageFile,
  readRoomZip,
} from '../../src/ccfolia';
import { initialDoc } from '../../src/tools/room-layout/doc';
import { ruleGrid } from '../../src/tools/room-layout/draw/items';
import type {
  Doc,
  ImageRef,
  PlayerMode,
  RulesItem,
  SkeletonId,
  TimeBand,
} from '../../src/tools/room-layout/model';
import { buildLayout } from '../../src/tools/room-layout/skeletons';
import {
  fgPixels,
  lockFlags,
  mapFieldFor,
  mapPixels,
  partCellPx,
  partNeedsFit,
  planRoomZip,
  roomDataFrom,
  type ZipPlan,
} from '../../src/tools/room-layout/zipPlan';

const ref = (id: string, width: number, height: number): ImageRef => ({
  id,
  name: `${id}.png`,
  width,
  height,
  bytes: 1000,
});

interface Case {
  skeleton: SkeletonId;
  mode: PlayerMode;
  standby?: boolean;
  fg?: boolean;
  map?: boolean;
  bands?: TimeBand[];
  start?: TimeBand;
}

function docFor(c: Case): Doc {
  const d = initialDoc();
  const { items, field } = buildLayout(c.skeleton, 'main', c.mode, c.standby === true, d.theme);
  d.skeleton = c.skeleton;
  d.players = c.mode;
  d.standby = c.standby === true;
  d.items = items;
  d.room.fieldWidth = field[0];
  d.room.fieldHeight = field[1];
  if (c.fg) d.room.fgPhoto = ref('fg', 1920, 1080);
  if (c.map) {
    d.mapScene.enabled = true;
    d.mapScene.image = ref('map', 1600, 1200);
    d.mapScene.fieldWidth = 36;
    d.mapScene.fieldHeight = 27;
  }
  d.scenePack.include = c.bands ?? [];
  d.scenePack.start = c.start ?? 'none';
  return d;
}

/** 原作的六種版面（原作的骨架 id、人數、前景與地圖照 orig-zip.mjs 的設定） */
const CASES: Record<string, Case> = {
  'A-wide-2p': { skeleton: 'wide', mode: 'two' },
  'B-wide-2p-fg-bands': {
    skeleton: 'wide',
    mode: 'two',
    fg: true,
    bands: ['dusk', 'midnight'],
    start: 'midnight',
  },
  'C-map-2p-fg-map': { skeleton: 'mapMix', mode: 'two', fg: true, map: true },
  'D-wide-4p-standby-map': {
    skeleton: 'wide',
    mode: 'four',
    standby: true,
    fg: true,
    map: true,
    bands: ['blackout'],
  },
  'E-compact-taiman': { skeleton: 'compact', mode: 'duo' },
  'F-vertical-free': { skeleton: 'portrait', mode: 'free' },
};

/**
 * 原作輸出的值：面板 [x, y, 寬, 高, z, locked, active]（順序照 order）、房間的共用標記 [x, y, 寬, 高, z, locked]、
 * 場景 [盤面寬, 盤面高, 格線, 標記數]。
 */
// biome-ignore format: 一筆一行
const ORIGINAL: Record<string, { items: (number | boolean)[][]; roomMarkers: (number | boolean)[][]; scenes: (number | boolean)[][] }> = {
  "A-wide-2p": { items: [[-24, -21, 48, 7, 4, true, true], [-24, 16, 8, 3, 5, true, true], [-16, 16, 8, 3, 5, true, true], [-8, 16, 8, 3, 5, true, true], [0, 16, 8, 3, 5, true, true], [8, 16, 8, 3, 5, true, true], [16, 16, 8, 3, 5, true, true], [-24, 12, 48, 2, 5, true, true], [-38, -12, 12, 27, 2, false, true], [26, -12, 12, 27, 2, false, true], [-40, -22, 80, 45, 1, true, true]], roomMarkers: [], scenes: [] },
  "B-wide-2p-fg-bands": { items: [[-24, -21, 48, 7, 4, true, true], [-24, 16, 8, 3, 5, true, true], [-16, 16, 8, 3, 5, true, true], [-8, 16, 8, 3, 5, true, true], [0, 16, 8, 3, 5, true, true], [8, 16, 8, 3, 5, true, true], [16, 16, 8, 3, 5, true, true], [-24, 12, 48, 2, 5, true, true], [-38, -12, 12, 27, 2, false, true], [26, -12, 12, 27, 2, false, true], [-40, -22, 80, 45, 1, true, true]], roomMarkers: [], scenes: [[48, 27, false, 0], [48, 27, false, 0], [48, 27, false, 0]] },
  "C-map-2p-fg-map": { items: [[-36, 17, 8, 3, 5, true, true], [-28, 17, 8, 3, 5, true, true], [-20, 17, 8, 3, 5, true, true], [-12, 17, 8, 3, 5, true, true], [-4, 17, 8, 3, 5, true, true], [4, 17, 8, 3, 5, true, true], [14, 11, 24, 3, 5, true, true]], roomMarkers: [[-20, -20, 40, 6, 4, true], [-38, -10, 11, 24, 2, false], [-26, -10, 11, 24, 2, false], [14, -14, 24, 24, 3, true], [-40, -22, 80, 45, 1, true]], scenes: [[24, 16, false, 5], [36, 27, true, 0]] },
  "D-wide-4p-standby-map": { items: [[-24, 16, 8, 3, 5, true, true], [-16, 16, 8, 3, 5, true, true], [-8, 16, 8, 3, 5, true, true], [0, 16, 8, 3, 5, true, true], [8, 16, 8, 3, 5, true, true], [16, 16, 8, 3, 5, true, true], [-24, 12, 48, 2, 5, true, true], [-36, 24, 15, 32, 2, false, false], [-17, 24, 15, 32, 2, false, false], [2, 24, 15, 32, 2, false, false], [21, 24, 15, 32, 2, false, false]], roomMarkers: [[-24, -21, 48, 7, 4, true], [-40, -22, 80, 45, 1, true]], scenes: [[48, 27, false, 2], [48, 27, false, 2], [36, 27, true, 0]] },
  "E-compact-taiman": { items: [[-20, -17, 40, 5, 4, true, true], [-24, 16, 8, 3, 5, true, true], [-16, 16, 8, 3, 5, true, true], [-8, 16, 8, 3, 5, true, true], [0, 16, 8, 3, 5, true, true], [8, 16, 8, 3, 5, true, true], [16, 16, 8, 3, 5, true, true], [-18, 12, 36, 2, 5, true, true], [-28, -11, 8, 24, 2, false, true], [20, -11, 8, 24, 2, false, true], [-29, -18, 58, 39, 1, true, true]], roomMarkers: [], scenes: [] },
  "F-vertical-free": { items: [[-36, -40, 10, 36, 4, true, true], [-24, 36, 8, 3, 5, true, true], [-16, 36, 8, 3, 5, true, true], [-8, 36, 8, 3, 5, true, true], [0, 36, 8, 3, 5, true, true], [8, 36, 8, 3, 5, true, true], [16, 36, 8, 3, 5, true, true], [-22, -29, 44, 3, 5, true, true], [-22, -40, 44, 10, 4, true, true], [-24, 12, 48, 20, 2, true, true], [-37, -44, 75, 88, 1, true, true]], roomMarkers: [], scenes: [] },
};

let seq = 0;
const nextId = () => {
  seq += 1;
  return `e${seq}`;
};

function assemble(d: Doc, plan: ZipPlan) {
  return roomDataFrom(d, plan, (job) => `file-${job}`, nextId);
}

describe('和原作比對：面板、共用標記、場景', () => {
  for (const [name, c] of Object.entries(CASES)) {
    it(name, () => {
      const d = docFor(c);
      const data = assemble(d, planRoomZip(d, { format: 'webp', hiDpi: true }));
      const want = ORIGINAL[name];
      const items = Object.values(data.entities.items).sort((a, b) => a.order - b.order);
      expect(items.map((i) => [i.x, i.y, i.width, i.height, i.z, i.locked, i.active])).toEqual(
        want.items,
      );
      expect(
        Object.values(data.entities.room.markers).map((m) => [
          m.x,
          m.y,
          m.width,
          m.height,
          m.z,
          m.locked,
        ]),
      ).toEqual(want.roomMarkers);
      const scenes = Object.values(data.entities.scenes).sort((a, b) => a.order - b.order);
      expect(
        scenes.map((s) => [
          s.fieldWidth,
          s.fieldHeight,
          s.displayGrid,
          Object.keys(s.markers).length,
        ]),
      ).toEqual(want.scenes);
    });
  }
});

describe('只用本站驗證過的欄位值', () => {
  it('type object、cover、沒有 imageUrl null；order 從 1、場景 order 從 1', () => {
    const d = docFor(CASES['D-wide-4p-standby-map']);
    const data = assemble(d, planRoomZip(d, { format: 'webp', hiDpi: true }));
    const json = JSON.stringify(data);
    expect(json).not.toContain('"plane"');
    expect(json).not.toContain('"contain"');
    for (const it of Object.values(data.entities.items)) {
      expect(it.type).toBe('object');
      expect(it.imageUrl).toMatch(/^file-/);
    }
    const markers = [
      ...Object.values(data.entities.room.markers),
      ...Object.values(data.entities.scenes).flatMap((s) => Object.values(s.markers)),
    ];
    for (const m of markers) expect(m.imageUrl).toMatch(/^file-/);
    expect(
      Object.values(data.entities.items)
        .map((i) => i.order)
        .sort((a, b) => a - b),
    ).toEqual(Array.from({ length: 11 }, (_, i) => i + 1));
    expect(Object.values(data.entities.scenes).map((s) => [s.order, s.fieldObjectFit])).toEqual([
      [1, 'cover'],
      [2, 'cover'],
      [3, 'cover'],
    ]);
  });

  it('鎖定（D26）：裝飾固定＝locked、只固定大小＝freezed、不鎖＝都不設', () => {
    expect(lockFlags('decor')).toEqual({ locked: true, freezed: false });
    expect(lockFlags('moveOnly')).toEqual({ locked: false, freezed: true });
    expect(lockFlags('free')).toEqual({ locked: false, freezed: false });
  });

  it('鎖定寫進螢幕面板與共用標記：立繪位（只固定大小）freezed、外框與標題（裝飾固定）locked', () => {
    const d = docFor(CASES['C-map-2p-fg-map']);
    const i = d.items.findIndex((it) => it.kind === 'rules');
    d.items[i] = { ...d.items[i], lock: 'free' };
    const data = assemble(d, planRoomZip(d, { format: 'webp', hiDpi: true }));
    const flags = (m: { locked: boolean; freezed: boolean; width: number; height: number }) => [
      m.width,
      m.height,
      m.locked,
      m.freezed,
    ];
    /* 房間的共用標記：標題、立繪位 ×2、地圖窗、外框 */
    expect(Object.values(data.entities.room.markers).map(flags)).toEqual([
      [40, 6, true, false],
      [11, 24, false, true],
      [11, 24, false, true],
      [24, 24, true, false],
      [80, 45, true, false],
    ]);
    const freePanels = Object.values(data.entities.items).filter((p) => !p.locked && !p.freezed);
    /* 不鎖的規則帶：6 項都兩個都不設 */
    expect(freePanels).toHaveLength(6);
    expect(freePanels.every((p) => p.y === d.items[i].y)).toBe(true);
  });
});

describe('場景', () => {
  it('時間帶：封面＋勾選的時段；一開始的場景＝房間的前景與 sceneId', () => {
    const d = docFor(CASES['B-wide-2p-fg-bands']);
    const plan = planRoomZip(d, { format: 'webp', hiDpi: true });
    expect(plan.scenes.map((s) => [s.key, s.name, s.fg])).toEqual([
      ['cover', '封面', 'fg:none'],
      ['dusk', '黃昏', 'fg:dusk'],
      ['midnight', '深夜', 'fg:midnight'],
    ]);
    const data = assemble(d, plan);
    const room = data.entities.room;
    expect(room.foregroundUrl).toBe('file-fg:midnight');
    expect(data.entities.scenes[room.sceneId as string].name).toBe('深夜');
    expect(room.backgroundUrl).toBe('file-bg');
  });

  it('一開始的時段沒勾也做成場景；沒有前景圖就沒有時間帶的場景', () => {
    const d = docFor({ skeleton: 'wide', mode: 'two', fg: true, start: 'eerie' });
    expect(planRoomZip(d, { format: 'png', hiDpi: false }).scenes.map((s) => s.key)).toEqual([
      'cover',
      'eerie',
    ]);
    const noFg = docFor({ skeleton: 'wide', mode: 'two', bands: ['dusk'], start: 'dusk' });
    const plan = planRoomZip(noFg, { format: 'png', hiDpi: false });
    expect(plan.scenes).toEqual([]);
    expect(plan.start).toBe('cover');
    expect(plan.notes.join()).toContain('時間帶的場景沒有做');
    const data = assemble(noFg, plan);
    expect(data.entities.room.sceneId).toBeNull();
    expect(data.entities.room.foregroundUrl).toBeNull();
  });

  it('地圖場景：盤面換成地圖的格數、顯示格線、只放「只在地圖」的部件；封面的裝飾在其他場景', () => {
    const d = docFor(CASES['C-map-2p-fg-map']);
    const legend = { ...d.items.find((it) => it.kind === 'title'), id: 'legend', name: '圖例' };
    d.items.push({ ...(legend as Doc['items'][number]), sceneScope: 'map' });
    const plan = planRoomZip(d, { format: 'webp', hiDpi: true });
    const data = assemble(d, plan);
    const scenes = Object.values(data.entities.scenes).sort((a, b) => a.order - b.order);
    expect(scenes.map((s) => s.name)).toEqual(['封面', '探索地圖']);
    expect(scenes[1].foregroundUrl).toBe('file-map');
    expect(Object.values(scenes[1].markers).map((m) => m.imageUrl)).toEqual(['file-part:legend']);
    /* 同一個部件在每個場景用同一個 id，房間的標記＝封面的 */
    expect(Object.keys(scenes[0].markers)).toEqual(Object.keys(data.entities.room.markers));
    expect(plan.jobs.get('map')).toEqual({
      kind: 'map',
      image: d.mapScene.image,
      width: 1600,
      height: 1200,
    });
  });

  it('沒有地圖場景時：「只在地圖場景」的部件不匯出；其他一律螢幕面板', () => {
    const d = docFor({ skeleton: 'wide', mode: 'two' });
    d.items[1] = { ...d.items[1], sceneScope: 'map' };
    const plan = planRoomZip(d, { format: 'webp', hiDpi: true });
    expect(plan.panels.some((p) => p.itemId === d.items[1].id)).toBe(false);
    expect(plan.notes.some((n) => n.includes('只在地圖場景'))).toBe(true);
    expect(plan.panels.every((p) => p.placement === 'all')).toBe(true);
  });

  it('隱藏待機的部件不能當共用標記：放在所有場景（有說明）', () => {
    const d = docFor(CASES['D-wide-4p-standby-map']);
    const plan = planRoomZip(d, { format: 'webp', hiDpi: true });
    const standees = plan.panels.filter((p) => p.label.startsWith('立繪位'));
    expect(standees.map((p) => [p.placement, p.active])).toEqual([
      ['all', false],
      ['all', false],
      ['all', false],
      ['all', false],
    ]);
    expect(plan.notes.filter((n) => n.includes('一開始不顯示'))).toHaveLength(4);
  });
});

describe('部件', () => {
  it('透明備忘：1 × 1 的透明圖（所有備忘共用一張）；沒有內容的不匯出', () => {
    const d = docFor({ skeleton: 'wide', mode: 'two' });
    const memo = d.items.find((it) => it.kind === 'memo');
    if (!memo) throw new Error('no memo');
    d.items.push({ ...memo, id: 'memo2', memo: '' });
    d.items.push({ ...memo, id: 'memo3', memo: '第三個' });
    const plan = planRoomZip(d, { format: 'webp', hiDpi: true });
    expect(plan.panels.filter((p) => p.job === 'clear').map((p) => p.itemId)).toEqual([
      memo.id,
      'memo3',
    ]);
    expect([...plan.jobs.values()].filter((j) => j.kind === 'clear')).toHaveLength(1);
    expect(plan.notes.some((n) => n.includes('沒有備忘的內容'))).toBe(true);
  });

  it('規則帶：一項一張面板（整格、整排置中），備忘是那一項的；左右翻轉時位置跟著畫面', () => {
    const base = docFor({ skeleton: 'wide', mode: 'two' }).items.find(
      (it) => it.kind === 'rules',
    ) as RulesItem;
    expect(ruleGrid({ ...base, width: 50 }).map((c) => [c.x, c.width])).toEqual([
      [1, 8],
      [9, 8],
      [17, 8],
      [25, 8],
      [33, 8],
      [41, 8],
    ]);
    expect(ruleGrid({ ...base, vertical: true, height: 20 }).map((c) => [c.y, c.height])).toEqual([
      [0, 3],
      [3, 3],
      [6, 3],
      [9, 3],
      [12, 3],
      [15, 3],
    ]);
    const d = docFor({ skeleton: 'wide', mode: 'two' });
    const i = d.items.findIndex((it) => it.kind === 'rules');
    d.items[i] = { ...(d.items[i] as RulesItem), flipH: true };
    const plan = planRoomZip(d, { format: 'webp', hiDpi: true });
    const cells = plan.panels.filter((p) => p.itemId === d.items[i].id);
    const rules = (d.items[i] as RulesItem).rules;
    expect(cells[0].x).toBe(-24 + 40);
    expect(cells[0].memo).toBe(rules[0].memo);
    expect(cells[5].x).toBe(-24);
  });

  it('動態 PNG 原樣；挖過洞的照畫', () => {
    const d = docFor({ skeleton: 'wide', mode: 'two' });
    const base = d.items[0];
    d.items.push({
      ...base,
      id: 'anim',
      kind: 'image',
      image: { ...ref('a', 96, 96), apng: true },
      edited: null,
      opacity: 1,
    } as Doc['items'][number]);
    d.items.push({
      ...base,
      id: 'cut',
      kind: 'image',
      image: { ...ref('b', 96, 96), apng: true },
      edited: ref('b2', 96, 96),
      opacity: 1,
    } as Doc['items'][number]);
    const plan = planRoomZip(d, { format: 'webp', hiDpi: true });
    expect(plan.jobs.get('raw:anim')?.kind).toBe('raw');
    expect(plan.jobs.get('part:cut')?.kind).toBe('part');
  });

  it('每格 px：外框與大部件 24、文字與介面 48（2 倍關掉時 24）、放了圖的地圖窗一律 48', () => {
    const d = docFor({ skeleton: 'mapMix', mode: 'two' });
    const of = (kind: string) => d.items.find((it) => it.kind === kind) as Doc['items'][number];
    expect(partCellPx(of('frame'), true)).toBe(24);
    expect(partCellPx(of('title'), true)).toBe(48);
    expect(partCellPx(of('title'), false)).toBe(24);
    expect(partCellPx(of('rules'), true)).toBe(48);
    expect(partCellPx(of('mapSlot'), false)).toBe(24);
    expect(
      partCellPx({ ...of('mapSlot'), image: ref('m', 10, 10) } as Doc['items'][number], false),
    ).toBe(48);
  });

  it('壓到 1 MB 以下的部件：放了圖的地圖窗、原圖比格數大的圖片部件（不分每格 24 或 48 px）', () => {
    const d = docFor({ skeleton: 'mapMix', mode: 'two' });
    const base = d.items[0];
    const image = (id: string, w: number, h: number, cells: [number, number]) =>
      ({
        ...base,
        id,
        kind: 'image',
        width: cells[0],
        height: cells[1],
        image: ref(id, w, h),
        edited: null,
        opacity: 1,
      }) as Doc['items'][number];
    /* 驗證 M-1 的例子：2400 × 1600、80 × 54 格（50 格以上 → 每格 24 px） */
    const big = image('big', 2400, 1600, [80, 54]);
    const small = image('small', 96, 72, [4, 3]);
    d.items.push(big, small);
    for (const hiDpi of [true, false]) {
      const plan = planRoomZip(d, { format: 'webp', hiDpi });
      expect(plan.jobs.get('part:big')).toMatchObject({ cellPx: 24, fit: true });
      expect(plan.jobs.get('part:small')).toMatchObject({ cellPx: 24, fit: false });
      const slot = d.items.find((it) => it.kind === 'mapSlot') as Doc['items'][number];
      expect(plan.jobs.get(`part:${slot.id}`)).toMatchObject({ fit: false });
      for (const job of plan.jobs.values())
        if (job.kind === 'part' && job.cell) expect(job.fit).toBe(false);
    }
    expect(partNeedsFit(big)).toBe(true);
    expect(partNeedsFit({ ...big, width: 100, height: 67 } as Doc['items'][number])).toBe(false);
    const slot = d.items.find((it) => it.kind === 'mapSlot') as Doc['items'][number];
    expect(partNeedsFit({ ...slot, image: ref('m', 10, 10) } as Doc['items'][number])).toBe(true);
  });

  it('圖的大小：前景照格數與原圖（最多每格 48、長邊 2400）；地圖補邊到盤面比例；放地圖時寬 36 格', () => {
    expect(fgPixels(48, 27, { width: 1920, height: 1080 }, true)).toEqual({
      width: 1920,
      height: 1080,
      cellPx: 40,
    });
    expect(fgPixels(48, 27, { width: 4000, height: 2250 }, true)).toEqual({
      width: 2304,
      height: 1296,
      cellPx: 48,
    });
    expect(fgPixels(48, 27, { width: 4000, height: 2250 }, false).width).toBe(1152);
    expect(fgPixels(24, 16, { width: 1920, height: 1080 }, true)).toEqual({
      width: 1152,
      height: 768,
      cellPx: 48,
    });
    expect(mapPixels(36, 27, { width: 1600, height: 1200 })).toEqual({ width: 1600, height: 1200 });
    expect(mapPixels(36, 27, { width: 400, height: 1200 })).toEqual({ width: 1600, height: 1200 });
    expect(mapPixels(40, 30, { width: 200, height: 150 })).toEqual({ width: 960, height: 720 });
    expect(mapFieldFor({ width: 1600, height: 1200 })).toEqual({ fieldWidth: 36, fieldHeight: 27 });
    expect(mapFieldFor({ width: 3000, height: 300 })).toEqual({ fieldWidth: 36, fieldHeight: 8 });
  });
});

describe('組出 ZIP 讀回來', () => {
  it('buildRoomZip → checkRoomZip 通過；readRoomZip 讀得到場景與面板', async () => {
    const d = docFor(CASES['D-wide-4p-standby-map']);
    const plan = planRoomZip(d, { format: 'png', hiDpi: true });
    const files = new Map<string, RoomImageFile>();
    let n = 0;
    for (const key of plan.jobs.keys()) {
      n += 1;
      /* 每張圖用不同的假內容（PNG 的檔頭＋編號） */
      const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, n]);
      files.set(key, await packRoomImage(bytes, 'image/png'));
    }
    const data = roomDataFrom(d, plan, (job) => (files.get(job) as RoomImageFile).name, nextId);
    const built = buildRoomZip(data, files.values());
    expect(built.missing).toEqual([]);
    const check = await checkRoomZip(built.bytes);
    expect(check.ok).toBe(true);
    expect(check.sceneCount).toBe(3);
    expect(check.imageCount).toBe(plan.jobs.size);
    const back = readRoomZip(built.bytes);
    expect(back.dataPath).toBe('__data.json');
    expect(back.isRoom).toBe(true);
    expect(back.images).toHaveLength(plan.jobs.size);
  });
});
