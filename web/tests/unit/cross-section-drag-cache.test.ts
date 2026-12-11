/**
 * 斷面圖產生器：拖曳設備時的快取把整張拆成三段（規格 D26 2026-12-10，draw/dragCache.ts）。這裡逐個指令比對拆法：
 * - under（畫到拖的那件之前）＋rest（接著畫剩下的、不畫那件）＝沒有那件的整張，只多了接縫的「restore → save → 裁切地圖本體」；
 * - over（從那件開始畫、之後的區域全部畫）＝整張（有那件）從那件開始的後半段。
 * 像素的比對（拖曳中每一格和整張重畫逐像素相同）在 e2e（cross-section.spec.ts）。
 */
import { describe, expect, it } from 'vitest';
import { drawScene, type SceneOpts, type ScenePart } from '@/tools/cross-section/draw/render';
import { layoutOf } from '@/tools/cross-section/model/layout';
import { SAMPLE_IDS, sampleDoc } from '@/tools/cross-section/model/samples';
import type { EnvId, SectionDoc } from '@/tools/cross-section/model/types';
import { recordCanvas } from '../helpers/canvasRecorder';

type Entry = unknown[];

/** 漸層的編號照出現的順序重編（不同的記錄畫布從 1 數起） */
function renumber(log: readonly Entry[]): string[] {
  const ids = new Map<string, string>();
  return log.map((e) =>
    JSON.stringify(e, (_k, v) => {
      if (typeof v === 'string' && /^(linear|radial|conic)#\d+$/.test(v)) {
        if (!ids.has(v)) ids.set(v, `g${ids.size}`);
        return ids.get(v);
      }
      return v;
    }),
  );
}

function record(doc: SectionDoc, o: SceneOpts, parts: (ScenePart | undefined)[]): Entry[] {
  const { ctx, log } = recordCanvas(1280, 900);
  ctx.setTransform(18, 0, 0, 18, 200, 150);
  const L = layoutOf(doc);
  for (const part of parts) drawScene(ctx, doc, L, { ...o, part });
  return log.slice(1) as Entry[];
}

const opts = (item: string, env: EnvId, audience: 'gm' | 'player', flood: number): SceneOpts => ({
  audience,
  env,
  flood,
  crop: 'sheet',
  edit: { sel: audience === 'gm' ? { kind: 'item', id: item } : null, handles: audience === 'gm' },
});

describe('拖曳中的快取：整張拆成三段，指令和整張一致', () => {
  for (const id of SAMPLE_IDS)
    it(`範例 ${id}`, () => {
      const base = sampleDoc(id);
      const doc: SectionDoc = { ...base, grid: true, elevation: true };
      let checked = 0;
      doc.items.forEach((it, i) => {
        if (i % 4) return;
        for (const env of ['blackout', 'after'] as const)
          for (const audience of ['gm', 'player'] as const) {
            const o = opts(it.id, env, audience, i % 2 ? 40 : 0);
            const without = { ...doc, items: doc.items.filter((v) => v !== it) };
            const full = renumber(record(without, o, [undefined]));
            const under = record(doc, o, [{ item: it.id, part: 'under' }]);
            const split = renumber(
              record(doc, o, [
                { item: it.id, part: 'under' },
                { item: it.id, part: 'rest' },
              ]),
            );
            /* 接縫：under 的最後一個 restore、rest 開頭的 save、beginPath、rect、clip */
            const seam = split.splice(under.length - 1, 5).map((s) => JSON.parse(s)[0]);
            expect(seam, `${id} ${i} ${env} ${audience}`).toEqual([
              'restore',
              'save',
              'beginPath',
              'rect',
              'clip',
            ]);
            expect(split, `${id} ${i} ${env} ${audience}：under＋rest`).toEqual(full);

            const whole = record(doc, o, [undefined]);
            const tail = renumber(whole.slice(under.length - 1));
            const over = record(doc, o, [{ item: it.id, part: 'over' }]);
            expect(over.slice(0, 4).map((e) => e[0])).toEqual([
              'save',
              'beginPath',
              'rect',
              'clip',
            ]);
            expect(renumber(over.slice(4)), `${id} ${i} ${env} ${audience}：over`).toEqual(tail);
            checked++;
          }
      });
      expect(checked).toBeGreaterThan(10);
    });

  it('over 的 focus：碰不到的區域、名字、備註、把手、光不畫', () => {
    const doc: SectionDoc = { ...sampleDoc('sanatorium'), env: 'night' };
    const it0 = doc.items[0];
    const o = opts(it0.id, 'night', 'gm', 0);
    const all = record(doc, o, [{ item: it0.id, part: 'over' }]);
    const none = record(doc, o, [
      {
        item: it0.id,
        part: 'over',
        focus: { within: () => false, px: { x: 0, y: 0, w: 1, h: 1 } },
      },
    ]);
    const count = (log: Entry[], name: string) => log.filter((e) => e[0] === name).length;
    expect(none.length).toBeLessThan(all.length);
    /* 區域名、備註的字不畫（圖框的字照畫）；光暈（放射狀漸層）不畫 */
    expect(count(none, 'fillText')).toBeLessThan(count(all, 'fillText'));
    expect(count(none, 'radial')).toBeLessThan(count(all, 'radial'));
  });
});
