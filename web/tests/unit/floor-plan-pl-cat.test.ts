/**
 * 室內平面圖：PL 用分享連結裡 GM 專用房間的種類（2026-12-09，F216 修訂、D146）。
 *
 * 改版前非祕密樓層的 GM 專用房間在連結裡留著精確的種類（例如「特殊・儀式」）。PL 的牆框只看種類的「類」
 * （室內／戶外、戶外的外圍：欄杆、岩壁、不畫；建物外觀），所以換成同一類的中性種類，PL 看到的牆與畫面不變。
 *
 * 「畫面不變」用記錄畫布（tests/helpers/recordingCanvas.ts）逐指令比：同一張地圖照改版前的做法（GM 專用房間留著原本的種類）
 * 與改版後的做法各做一份 PL 用連結的地圖，打開之後的 PL 用匯出圖（平面圖所有樓層、立體樓層圖、樓層總覽）指令相同。
 */
import { describe, expect, it } from 'vitest';
import { renderImage } from '@/tools/floor-plan/draw/export';
import { renderStackImage } from '@/tools/floor-plan/draw/stack';
import { isAsset } from '@/tools/floor-plan/model/assets';
import { CAT, CATEGORIES, ROOF_CATEGORY, THEME_IDS } from '@/tools/floor-plan/model/catalog';
import {
  type ExportRange,
  type ExportSettings,
  exportFloors,
  exportOptions,
  stackExportOptions,
} from '@/tools/floor-plan/model/exportPlan';
import { emptyFloor } from '@/tools/floor-plan/model/geometry';
import { normalizeProject } from '@/tools/floor-plan/model/normalize';
import { groundFloorIndex } from '@/tools/floor-plan/model/ops';
import {
  encodeMapHash,
  maskedCat,
  packProject,
  playerProject,
  readMapHash,
  unpackProject,
} from '@/tools/floor-plan/model/share';
import type { Floor, Project, Room, RoomCategory, ThemeId } from '@/tools/floor-plan/model/types';
import { computeWalls } from '@/tools/floor-plan/model/walls';
import { instantiateTemplate, TEMPLATES } from '@/tools/floor-plan/templates';
import {
  installRecordingDocument,
  type RecordingCanvas,
  resetRecordingIds,
} from '../helpers/recordingCanvas';

/** 中性的種類（室內、戶外、甲板類、岩壁、建物外觀） */
const NEUTRAL: readonly RoomCategory[] = ['living', 'garden', 'balcony', 'cave', 'roof'];

/** 牆框看的「類」 */
const wallClass = (c: RoomCategory) =>
  c === ROOF_CATEGORY ? 'roof' : CAT[c].outdoor ? `out:${CAT[c].edge}` : 'in';

function projectOf(floors: Floor[], patch: Partial<Project> = {}): Project {
  return {
    name: '測試',
    theme: 'clean',
    showSize: 'none',
    showNames: true,
    floors,
    active: 0,
    ...patch,
  };
}

function templateProject(id: string, allGm: boolean): Project {
  const floors = instantiateTemplate(id, { structureOnly: false, clues: true }) ?? [];
  const p = normalizeProject(
    projectOf(floors, { name: id, active: groundFloorIndex(floors) }),
    isAsset,
  ) as Project;
  if (!allGm) return p;
  /* 全部的房間都 GM 專用：每一種用到的種類都變成牆框 */
  return {
    ...p,
    floors: p.floors.map((f) => ({ ...f, rooms: f.rooms.map((r) => ({ ...r, gm: true })) })),
  };
}

/** PL 用連結打開之後的地圖；`legacy`：照改版前的做法（GM 專用房間留著原本的種類） */
function openedPlLink(p: Project, legacy: boolean): Project {
  const { project } = playerProject(p);
  if (legacy) {
    const orig = new Map(p.floors.flatMap((f) => f.rooms.map((r) => [r.id, r.cat] as const)));
    for (const f of project.floors)
      if (!f.secret) for (const r of f.rooms) if (r.gm) r.cat = orig.get(r.id) ?? r.cat;
  }
  const data = packProject(project);
  data.pl = 1;
  return normalizeProject(unpackProject(JSON.parse(JSON.stringify(data))), isAsset) as Project;
}

const EXP: ExportSettings = {
  range: 'all',
  view: 'pl',
  clues: 'hide',
  px: 24,
  grid: false,
  transparent: false,
  mode: 'image',
  vttPx: 100,
  noise: true,
};

/**
 * 樣式的雜訊圖（黑色電影、監視終端）第一次畫的時候才做、之後重用：先每種樣式各畫一次，兩邊才都用同一張雜訊圖
 */
function warmUp(): void {
  const p = projectOf([
    { ...emptyFloor('1F'), rooms: [{ id: 'r', x: 0, y: 0, w: 4, h: 4, name: '', cat: 'living' }] },
  ]);
  for (const theme of THEME_IDS) plHash(p, 'all', theme);
}

/** PL 用匯出圖的指令雜湊 */
function plHash(p: Project, range: ExportRange, theme: ThemeId): string {
  resetRecordingIds();
  const exp = { ...EXP, range };
  const c = (range === 'stack' || range === 'board'
    ? renderStackImage(exportFloors(p, range), stackExportOptions(p, exp, theme, exp.px))
    : renderImage(
        exportFloors(p, range),
        exportOptions(p, exp, theme, exp.px),
      )) as unknown as RecordingCanvas;
  return `${c.width}x${c.height}:${c.calls}:${c.hash}`;
}

describe('中性的種類（maskedCat）', () => {
  it('每一種種類都換成同一「類」的中性種類（室內、戶外、甲板類、岩壁、建物外觀）', () => {
    for (const { id } of CATEGORIES) {
      const n = maskedCat(id);
      expect(NEUTRAL, id).toContain(n);
      expect(wallClass(n), id).toBe(wallClass(id));
    }
    expect(maskedCat('special')).toBe('living');
    expect(maskedCat('water')).toBe('garden');
    expect(maskedCat('shipdeck')).toBe('balcony');
    expect(maskedCat('cave')).toBe('cave');
    expect(maskedCat('roof')).toBe('roof');
    /* 中性的種類換過還是自己 */
    for (const c of NEUTRAL) expect(maskedCat(c)).toBe(c);
  });
});

describe('PL 用連結裡 GM 專用房間的種類（F216 修訂）', () => {
  it('「特殊・儀式」的 GM 專用房間：連結裡是「客廳・起居室」，解開連結的資料搜不到 special', () => {
    const room = (id: string, x: number, extra: Partial<Room> = {}): Room => ({
      id,
      x,
      y: 0,
      w: 6,
      h: 6,
      name: id,
      cat: 'living',
      ...extra,
    });
    const p = projectOf([
      {
        ...emptyFloor('1F'),
        rooms: [
          room('客廳', 0),
          room('儀式之間', 6, { gm: true, cat: 'special', wall: 'stone' }),
          room('密池', 12, { gm: true, cat: 'water' }),
        ],
      },
    ]);
    const r = readMapHash(encodeMapHash(p, 'pl').hash);
    if (r.kind !== 'ok') throw new Error('link');
    const text = JSON.stringify(r.raw);
    expect(text).not.toContain('"special"');
    expect(text).not.toContain('"water"');
    const rooms = (r.raw as { floors: { rooms: Room[] }[] }).floors[0].rooms;
    expect(rooms.map((x) => [x.cat, !!x.gm, x.wall])).toEqual([
      ['living', false, undefined],
      ['living', true, 'stone'],
      ['garden', true, undefined],
    ]);
    /* 完整連結照帶原本的種類 */
    const full = readMapHash(encodeMapHash(p, 'full').hash);
    expect(JSON.stringify(full.kind === 'ok' ? full.raw : null)).toContain('"special"');
    /* 原本的地圖不變 */
    expect(p.floors[0].rooms[1].cat).toBe('special');
  });

  for (const allGm of [false, true])
    it(`全部範本（${allGm ? '每一間都設成 GM 專用' : '範本原本的 GM 專用房間'}）：連結裡 GM 專用房間的種類都是中性的；牆與改版前相同`, () => {
      let masked = 0;
      let changed = 0;
      for (const t of TEMPLATES) {
        const p = templateProject(t.id, allGm);
        const now = openedPlLink(p, false);
        const old = openedPlLink(p, true);
        now.floors.forEach((f, i) => {
          for (const r of f.rooms.filter((x) => x.gm)) {
            masked++;
            expect(NEUTRAL, `${t.id} ${f.name}`).toContain(r.cat);
          }
          changed += f.rooms.filter((r, j) => r.cat !== old.floors[i].rooms[j].cat).length;
          /* 牆（自動牆的每一段、曲線的牆、門窗所在的牆的種類）逐項相同 */
          const a = computeWalls(f, { playerView: true });
          const b = computeWalls(old.floors[i], { playerView: true });
          /* 手畫的牆的 id 每次打開連結都換新（連結裡不放 id） */
          const runs = (w: typeof a) => w.runs.map(({ free, ...r }) => ({ ...r, free: !!free }));
          expect(runs(a), `${t.id} ${f.name}`).toEqual(runs(b));
          expect(a.curves, `${t.id} ${f.name}`).toEqual(b.curves);
          expect([...a.openingKind.values()]).toEqual([...b.openingKind.values()]);
        });
        if (allGm) {
          /* 每一間都是 GM 專用（祕密樓層之外）：連結裡沒有中性以外的種類 */
          const raw = JSON.stringify(packProject(playerProject(p).project));
          const cats = new Set([...raw.matchAll(/"cat":"(\w+)"/g)].map((m) => m[1]));
          for (const c of cats) expect(NEUTRAL, t.id).toContain(c);
        }
      }
      expect(masked).toBeGreaterThan(allGm ? 1000 : 20);
      expect(changed).toBeGreaterThan(allGm ? 500 : 10);
    });
});

describe('PL 用連結打開後的 PL 用圖和改版前逐指令相同', () => {
  for (const allGm of [false, true])
    it(`全部範本 × ${allGm ? '每一間都 GM 專用' : '範本原本的 GM 專用房間'}：所有樓層排成一張（彩色）、立體樓層圖、樓層總覽`, () => {
      const restore = installRecordingDocument();
      try {
        warmUp();
        for (const t of TEMPLATES) {
          const p = templateProject(t.id, allGm);
          const now = openedPlLink(p, false);
          const old = openedPlLink(p, true);
          const ranges: ExportRange[] = p.floors.length > 1 ? ['all', 'stack', 'board'] : ['all'];
          for (const range of ranges)
            expect(plHash(now, range, 'clean'), `${t.id} ${range}`).toBe(
              plHash(old, range, 'clean'),
            );
        }
      } finally {
        restore();
      }
    });

  it('7 種樣式（範本抽樣：洋館、古城、客輪、鐘錶行、洞窟，每一間都 GM 專用）', () => {
    const restore = installRecordingDocument();
    try {
      warmUp();
      for (const id of ['mansion', 'castle', 'steamliner', 'clockshop', 'cave']) {
        const p = templateProject(id, true);
        const now = openedPlLink(p, false);
        const old = openedPlLink(p, true);
        for (const theme of THEME_IDS)
          expect(plHash(now, 'all', theme), `${id} ${theme}`).toBe(plHash(old, 'all', theme));
      }
    } finally {
      restore();
    }
  });

  it('外觀層（建物外觀、GM 專用）打開「顯示內部」、疊放的甲板與段差線、岩壁、牆種類、不產生牆：PL 用圖相同', () => {
    const room = (id: string, x: number, y: number, w: number, h: number, extra: Partial<Room>) =>
      ({ id, x, y, w, h, name: id, cat: 'living', ...extra }) as Room;
    const outside: Floor = {
      ...emptyFloor('外觀'),
      id: 'out',
      rooms: [
        room('院子', 0, 0, 30, 20, { cat: 'garden' }),
        room('主屋', 4, 4, 12, 8, { cat: 'roof', gm: true }),
        room('倉庫', 18, 4, 6, 6, { cat: 'roof', gm: true }),
        room('露台', 18, 12, 6, 4, { cat: 'rooftop', gm: true, deck: true }),
        room('船首', 20, 13, 3, 2, { cat: 'shipdeck', gm: true, deck: true }),
        room('岩洞', 25, 2, 4, 6, { cat: 'cave', gm: true }),
        room('池', 25, 12, 4, 6, { cat: 'water', gm: true, noWall: true }),
      ],
      showInside: true,
      inside: 'in',
    };
    const inside: Floor = {
      ...emptyFloor('1F'),
      id: 'in',
      rooms: [
        room('客廳', 4, 4, 8, 8, {}),
        room('祭壇', 12, 4, 4, 8, { cat: 'special', gm: true, wall: 'stone' }),
        room('圓廳', 18, 4, 6, 6, { cat: 'danger', gm: true, shape: 'ellipse' }),
      ],
    };
    const p = normalizeProject(projectOf([outside, inside]), isAsset) as Project;
    expect(p.floors[0].showInside).toBe(true);
    const now = openedPlLink(p, false);
    const old = openedPlLink(p, true);
    expect(now.floors[0].rooms.filter((r) => r.gm).map((r) => r.cat)).toEqual([
      'roof',
      'roof',
      'balcony',
      'balcony',
      'cave',
      'garden',
    ]);
    expect(now.floors[0].rooms.filter((r) => r.gm).map((r) => !!r.deck)).toEqual([
      false,
      false,
      true,
      true,
      false,
      false,
    ]);
    const restore = installRecordingDocument();
    try {
      warmUp();
      for (const theme of THEME_IDS)
        for (const range of ['all', 'stack', 'board'] as const)
          expect(plHash(now, range, theme), `${theme} ${range}`).toBe(plHash(old, range, theme));
      /* 顯示內部時外觀層只畫疊好的樓層：建物外觀照舊拿掉 */
      for (const active of [0, 1]) {
        const a = { ...now, active };
        const b = { ...old, active };
        expect(plHash(a, 'current', 'clean')).toBe(plHash(b, 'current', 'clean'));
      }
    } finally {
      restore();
    }
  });
});
