/**
 * 雙時代地圖謎題第三批修正（規格 3.20、D52）：室內平面圖產生器的每一個範本照「送到雙時代地圖謎題」的寫法送過來
 * （PL 用、每格 48 px、預設的匯出設定；有事件前後時用事件後的、兩種狀態合起來的範圍），
 * 每一層與「所有樓層排成一張」、兩種牌的高度（紋章、時之痕跡），擺完牌都沒有檢算錯誤（牌不疊、不出地圖）。
 * 房間的範圍用 floor-plan 自己的 `handoffRoomsOf`（和實際送出去的同一個函式）。
 */
import { describe, expect, it } from 'vitest';
import { placeFromPlan, planRooms, setPlanImages } from '@/tools/era-map-puzzle/fromPlan';
import { arrangeForImages, checkPuzzle } from '@/tools/era-map-puzzle/puzzle';
import { firstSample } from '@/tools/era-map-puzzle/samples';
import { exportLayout } from '@/tools/floor-plan/draw/export';
import {
  type ExportSettings,
  exportJobs,
  exportOptions,
  handoffRoomsOf,
} from '@/tools/floor-plan/model/exportPlan';
import { usesMoments } from '@/tools/floor-plan/model/moment';
import { groundFloorIndex } from '@/tools/floor-plan/model/ops';
import type { Project } from '@/tools/floor-plan/model/types';
import { instantiateTemplate, TEMPLATES } from '@/tools/floor-plan/templates';

/** 匯出對話框的預設（floor-plan 的 editor/store.ts） */
const EXP: ExportSettings = {
  range: 'current',
  view: 'pl',
  clues: 'show',
  px: 48,
  grid: false,
  transparent: false,
  mode: 'image',
  vttPx: 100,
  noise: true,
};

function projectOf(id: string): Project {
  const tpl = TEMPLATES.find((t) => t.id === id);
  const floors = instantiateTemplate(id, { structureOnly: false, clues: false }) ?? [];
  return {
    name: tpl?.name ?? id,
    theme: 'clean',
    showSize: 'none',
    showNames: true,
    floors,
    active: groundFloorIndex(floors),
    ...(tpl?.blackout ? { blackout: true } : {}),
  } as Project;
}

describe('floor-plan 的範本送過來擺牌（3.20、D52）', () => {
  it('範本 60 個（不算空白地圖），事件前後的範本有老鋪町家', () => {
    expect(TEMPLATES.length).toBe(60);
    expect(TEMPLATES.filter((t) => usesMoments(projectOf(t.id))).map((t) => t.id)).toEqual([
      'machiya',
    ]);
  });

  for (const tpl of TEMPLATES)
    it(`${tpl.name}：每一層與所有樓層排成一張，擺完沒有重疊、出界的錯誤`, () => {
      const p = projectOf(tpl.id);
      const moments = usesMoments(p);
      const variants: { range: 'current' | 'all'; active: number }[] = [
        ...p.floors.map((_, active) => ({ range: 'current' as const, active })),
        ...(p.floors.length > 1 ? [{ range: 'all' as const, active: p.active }] : []),
      ];
      const problems: string[] = [];
      for (const v of variants)
        for (const clue of ['emblem', 'trace'] as const) {
          const q = { ...p, active: v.active };
          const e: ExportSettings = {
            ...EXP,
            range: v.range,
            ...(moments ? { moment: 'after' as const, momentPair: true } : {}),
          };
          const job = exportJobs(q, e)[0];
          const opts = exportOptions(q, e, 'clean', EXP.px);
          const L = exportLayout(job.floors, opts);
          const rooms = handoffRoomsOf(job.floors, L, opts);
          const img = { width: L.pxWidth, height: L.pxHeight };
          const d = firstSample();
          d.clue = clue;
          d.traces = [
            ['甲', '乙', '丙', '丁', '戊', '己'],
            ['子', '丑', '寅', '卯', '辰', '巳'],
          ];
          setPlanImages(d, { id: 'a', name: 'after', ...img }, { id: 'b', name: 'before', ...img });
          arrangeForImages(d);
          const list = planRooms(rooms, img);
          const res = placeFromPlan(d, [list, list]);
          const errors = checkPuzzle(d).issues.filter((x) => x.level === 'error');
          if (errors.length || res.overlapping.length)
            problems.push(
              `${v.range}${v.active} ${clue}：${errors.map((x) => x.message).join(' ')} ${res.overlapping}`,
            );
          if (list.length) expect(res.placed).toBe(Math.min(6, list.length));
        }
      expect(problems).toEqual([]);
    });
});
