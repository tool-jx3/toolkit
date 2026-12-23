/** 蠟筆插圖（docs/refactor/specs/crayon-art.md）：存檔、每個零件都畫得出來、範本、選取框與座標換算、散落的塗鴉 */
import { describe, expect, it } from 'vitest';
import * as A from '@/tools/crayon-art/animal';
import { DOODLE_IDS, drawDoodle } from '@/tools/crayon-art/doodles';
import { drawItem, ITEM_IDS, itemSpec } from '@/tools/crayon-art/items';
import type { Mark } from '@/tools/crayon-art/marks';
import * as m from '@/tools/crayon-art/model';
import { markBox } from '@/tools/crayon-art/paint';
import {
  CHARACTER_IDS,
  CHARACTERS,
  COATS,
  randomLook,
  SCENE_IDS,
  SCENES,
  sceneDoc,
} from '@/tools/crayon-art/presets';
import { scatterSpots } from '@/tools/crayon-art/scene';

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
/** 座標正常、路徑只用引擎認得的指令、放得進合理的範圍 */
function sane(marks: readonly Mark[], label: string, most = 900) {
  expect(marks.length, label).toBeGreaterThan(0);
  const text = JSON.stringify(marks, (_, v) => (typeof v === 'number' ? String(v) : v));
  expect(text, label).not.toMatch(/NaN|undefined|Infinity/);
  for (const d of text.match(/"d":"[^"]*"/g) ?? [])
    expect(d.slice(5, -1), label).toMatch(/^[MLCQZ\d\s.,-]*$/);
  const b = markBox(marks);
  expect(Math.max(b.w, b.h), label).toBeGreaterThan(4);
  expect(Math.max(b.w, b.h), label).toBeLessThan(most);
}

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = copy(m.initialDoc());
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    const first = m.initialDoc();
    for (const raw of [
      bad,
      Object.fromEntries(Object.keys(first).map((k) => [k, bad])),
      { objs: [bad, { kind: 'animal', look: bad }, { kind: 'draw', strokes: [bad, { p: [1] }] }] },
      { objs: ['item', 'doodle', 'text'].map((kind) => ({ kind, x: bad, scale: bad, text: bad })) },
    ]) {
      const d = m.normalize(raw);
      expect(m.normalize(copy(d))).toEqual(copy(d));
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      for (const o of d.objs) expect(JSON.stringify(m.placementOf(o))).not.toMatch(/null/);
    }
  });
  it('太多東西、太多筆畫會被擋下來，重複的 id 會換掉', () => {
    const o = copy(m.initialDoc().objs[0]!);
    const many = m.normalize({ objs: Array.from({ length: 99 }, () => o) });
    expect(many.objs).toHaveLength(m.MAX_OBJS);
    expect(new Set(many.objs.map((v) => v.id)).size).toBe(m.MAX_OBJS);
    const stroke = { b: 'crayon', c: '#112233', w: 9, p: Array(5001).fill(3) };
    const [d] = m.normalize({
      objs: [{ kind: 'draw', strokes: Array.from({ length: 999 }, () => stroke) }],
    }).objs;
    if (d?.kind !== 'draw') throw new Error('應該是自己畫的');
    expect(d.strokes).toHaveLength(m.MAX_STROKES);
    expect(d.strokes[0]!.p).toHaveLength(m.MAX_POINTS * 2);
  });
});

describe('零件', () => {
  const PARTS = {
    body: A.BODY_IDS,
    ears: A.EAR_IDS,
    tail: A.TAIL_IDS,
    back: A.BACK_IDS,
    pattern: A.PATTERN_IDS,
    hair: A.HAIR_IDS,
    hat: A.HAT_IDS,
    eyes: A.EYE_IDS,
    mouth: A.MOUTH_IDS,
    nose: A.NOSE_IDS,
    blush: A.BLUSH_IDS,
    neck: A.NECK_IDS,
    wear: A.WEAR_IDS,
    hands: A.HAND_IDS,
    hold: A.HOLD_IDS,
  } as const;
  it.each(Object.entries(PARTS))('%s：每一種都畫得出來，而且都不一樣', (key, ids) => {
    const look: A.Look = { ...m.BASE_LOOK, hands: 'side', blush: 'none' };
    const seen = new Set<string>();
    for (const id of ids) {
      const marks = A.drawAnimal({ ...look, [key]: id } as A.Look);
      sane(marks, `${key}=${id}`);
      seen.add(JSON.stringify(marks));
    }
    expect(seen.size).toBe(ids.length);
  });
  it('小物與塗鴉都畫得出來，名稱不重複', () => {
    for (const id of ITEM_IDS) sane(drawItem(id, itemSpec(id).a, itemSpec(id).b), id, 500);
    for (const id of DOODLE_IDS) sane(drawDoodle(id, '#ffffff'), id, 260);
    expect(new Set(ITEM_IDS.map((id) => itemSpec(id).name)).size).toBe(ITEM_IDS.length);
    expect([ITEM_IDS.length, DOODLE_IDS.length]).toEqual([63, 43]);
  });
});

describe('範本與角色', () => {
  it('20 張範本：讀回來一樣、名稱不重複、東西的中心在圖裡、檔名不動', () => {
    expect(SCENE_IDS).toHaveLength(20);
    expect(new Set(SCENE_IDS.map((id) => SCENES[id].name)).size).toBe(20);
    for (const id of SCENE_IDS) {
      const d = sceneDoc(id, '別動我');
      expect(d.name).toBe('別動我');
      expect(m.normalize(copy(d)), id).toEqual(copy(d));
      const [w, h] = m.sizeOf(d);
      for (const o of d.objs) {
        const p = m.placementOf(o);
        expect(p.cx > 0 && p.cx < w && p.cy > 0 && p.cy < h, `${id} ${o.name}`).toBe(true);
      }
    }
  });
  it('45 隻現成的角色都不一樣、都合法', () => {
    expect(CHARACTER_IDS).toHaveLength(45);
    const looks = CHARACTER_IDS.map((id) => CHARACTERS[id][1]);
    for (const l of looks) expect(m.asLook(copy(l))).toEqual(l);
    expect(new Set(looks.map((l) => JSON.stringify(l))).size).toBe(45);
    expect(new Set(COATS.map((c) => c[0])).size).toBe(COATS.length);
  });
  it('隨機：同一個種子結果一樣，每一隻都合法', () => {
    expect(randomLook(7)).toEqual(randomLook(7));
    const all = new Set<string>();
    for (let i = 1; i <= 200; i++) {
      const l = randomLook(i);
      expect(m.asLook(copy(l))).toEqual(l);
      sane(A.drawAnimal(l), `seed ${i}`);
      all.add(JSON.stringify(l));
    }
    expect(all.size).toBeGreaterThan(195);
  });
});

describe('位置', () => {
  const OBJS = [
    m.make(m.newItem(ITEM_IDS[5]!), 'a', { turn: 33, scale: 70 }),
    m.make({ kind: 'animal', look: { ...m.BASE_LOOK, tail: 'puff' } }, 'b', {
      flip: true,
      turn: -80,
    }),
    m.make(m.newText('你好\n再見'), 'c', { x: 100, y: 200, scale: 140 }),
    m.make(
      {
        kind: 'draw',
        solid: true,
        strokes: [{ b: 'crayon', c: '#123456', w: 10, p: [50, 60, 200, 90] }],
      },
      'd',
      { flip: true, turn: 45, scale: 60 },
    ),
  ];
  it.each(OBJS)('選取框 → 位置 → 選取框不會跑掉（$name）', (o) => {
    const p = m.placementOf(o);
    const back = structuredClone(o);
    m.applyPlacement(back, p);
    for (const k of ['x', 'y', 'scale', 'turn'] as const) expect(back[k]).toBeCloseTo(o[k], 0);
    m.applyPlacement(back, { ...p, cx: p.cx + 40, width: p.width * 2, height: p.height * 2 });
    const q = m.placementOf(back);
    expect(q.cx).toBeCloseTo(p.cx + 40, 0);
    expect(q.width / p.width).toBeCloseTo(2, 1);
  });
  it('接著畫：圖上的點換成東西自己的座標，再放回去是同一點', () => {
    const o = { x: 300, y: 200, scale: 50, turn: 90, flip: false };
    const [x, y] = m.toLocal(o, 300, 250);
    expect(x).toBeCloseTo(100);
    expect(y).toBeCloseTo(0);
    expect(m.toLocal({ ...o, flip: true }, 300, 250)[0]).toBeCloseTo(-100);
  });
  it('換尺寸：中間的還在中間，大小跟著短邊', () => {
    const d = m.emptyDoc();
    d.objs = [m.make(m.newText(), 't', { x: 500, y: 500 })];
    m.resize(d, 'icon');
    expect(d.objs[0]).toMatchObject({ x: 300, y: 300, scale: 60 });
    m.resize(d, 'wide');
    expect(d.objs[0]).toMatchObject({ x: 800, y: 450, scale: 90 });
  });
});

describe('四周的小塗鴉', () => {
  it('不超出框、不碰到東西、同一份結果一樣', () => {
    for (const id of SCENE_IDS) {
      const d = { ...sceneDoc(id, ''), scatter: true, scatterAmount: 30, scatterSpread: 100 };
      const [w, h] = m.sizeOf(d);
      const list = scatterSpots(d);
      expect(scatterSpots(d)).toEqual(list);
      for (const s of list) {
        expect(s.x > 0 && s.x < w && s.y > 0 && s.y < h).toBe(true);
        for (const o of d.objs) {
          const p = m.placementOf(o);
          const inside =
            p.rotation === 0 &&
            Math.abs(s.x - p.cx) < p.width * 0.35 &&
            Math.abs(s.y - p.cy) < p.height * 0.35;
          expect(inside, `${id} 疊在「${o.name}」上`).toBe(false);
        }
      }
    }
    expect(scatterSpots({ ...m.initialDoc(), scatter: false })).toEqual([]);
    const a = m.initialDoc();
    expect(scatterSpots({ ...a, seed: 2 })).not.toEqual(scatterSpots(a));
  });
});
