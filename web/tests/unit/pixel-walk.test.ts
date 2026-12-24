/** 像素角色動畫：每種零件與動作都畫得出來、讀舊檔、每格的時間、連續圖的排法 */
import { describe, expect, it } from 'vitest';
import { frame } from '@/tools/pixel-walk/art/compose';
import { W } from '@/tools/pixel-walk/art/pen';
import { boxOf, frameAt, sheetInfo, sheetPlan, timing, total } from '@/tools/pixel-walk/clip';
import { initialDoc, normalize, ownSheet, type WalkDoc } from '@/tools/pixel-walk/model';
import * as P from '@/tools/pixel-walk/parts';
import { COLORS, LOOK, randomLook, SAMPLES } from '@/tools/pixel-walk/presets';
import * as L from '@/tools/pixel-walk/strings';

const NONE = new Map();
const print = (look: P.Look, action: P.ActionId = 'walk', i = 1, n = 6) =>
  frame(look, action, i, n).data.join();
const inked = (look: P.Look, action: P.ActionId = 'walk', i = 1) =>
  frame(look, action, i, 6).data.reduce((n, v) => n + (v >>> 24 ? 1 : 0), 0);
const doc = (over: Partial<WalkDoc> = {}): WalkDoc => ({ ...initialDoc(), ...over });

describe('零件', () => {
  const lists: [keyof P.Look, readonly string[]][] = [
    ['bangs', P.BANGS],
    ['hair', P.BACK_HAIRS],
    ['eyes', P.EYES],
    ['mouth', P.MOUTHS],
    ['extra', P.FACE_EXTRAS],
    ['ears', P.EARS],
    ['hat', P.HATS],
    ['top', P.TOPS],
    ['bottom', P.BOTTOMS],
    ['legs', P.LEGS],
    ['item', P.ITEMS],
    ['off', P.OFFHANDS],
    ['back', P.BACKS],
    ['tail', P.TAILS],
    ['height', P.HEIGHTS],
    ['tips', P.HAIR_TIPS],
  ];
  for (const [key, list] of lists)
    it(`${key}：每一種都和別種不一樣`, () => {
      const base: P.Look = { ...LOOK, hair: 'long', bottom: 'skirt' };
      const seen = new Map<string, string>();
      for (const v of list) {
        const p = print({ ...base, [key]: v });
        expect(seen.get(p), `${v} 和 ${seen.get(p)} 一樣`).toBeUndefined();
        seen.set(p, v);
      }
    });
  it('呆毛看得到；每個顏色都用得到', () => {
    expect(print({ ...LOOK, ahoge: true })).not.toBe(print(LOOK));
    const all: P.Look = {
      ...LOOK,
      tips: 'ends',
      hair: 'long',
      hat: 'cap',
      back: 'cape',
      item: 'sword',
      top: 'sailor',
      bottom: 'skirt',
    };
    const before = print(all);
    for (const k of P.COLOR_KEYS)
      expect(print({ ...all, colors: { ...COLORS, [k]: '#12e07a' } }), k).not.toBe(before);
  });
  it('每一種都有名字', () => {
    const named: [readonly string[], Record<string, string>][] = [
      [P.BANGS, L.BANGS_LABEL],
      [P.BACK_HAIRS, L.HAIR_LABEL],
      [P.HATS, L.HAT_LABEL],
      [P.TOPS, L.TOP_LABEL],
      [P.ITEMS, L.ITEM_LABEL],
      [P.OFFHANDS, L.OFF_LABEL],
      [P.BACKS, L.BACK_LABEL],
    ];
    for (const [ids, names] of named)
      expect(new Set(ids.map((v) => names[v])).size).toBe(ids.length);
  });
});

describe('動作與角色', () => {
  it('14 種動作每一格都畫得出來，而且會動', () => {
    for (const a of P.ACTIONS)
      for (const n of [4, 6, 8]) {
        const all = Array.from({ length: n }, (_, i) => print(LOOK, a, i, n));
        expect(new Set(all).size, `${a} ${n} 格`).toBeGreaterThan(1);
      }
  });
  it('腳不會踩到格子外面；走路時人沒有跑掉', () => {
    for (const a of ['walk', 'idle', 'run'] as const)
      for (let i = 0; i < 6; i++) {
        const { data } = frame(LOOK, a, i, 6, {
          rim: '#0b0710',
          edge: 0,
          edgeColor: '#ffffff',
          plain: true,
        });
        let low = 0;
        for (let p = 0; p < data.length; p++) if (data[p]! >>> 24) low = Math.floor(p / W);
        expect(low, `${a} ${i}`).toBeLessThanOrEqual(24 + 61);
        expect(low, `${a} ${i}`).toBeGreaterThanOrEqual(24 + 57);
      }
  });
  it('現成的角色都畫得出來，名字與編號不重複', () => {
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
    expect(new Set(SAMPLES.map((s) => s.name)).size).toBe(SAMPLES.length);
    for (const s of SAMPLES) expect(inked(s.look, s.action), s.id).toBeGreaterThan(700);
  });
  it('隨機的角色讀檔後不變', () => {
    let z = 7;
    const rnd = () => {
      z = (z * 16807) % 2147483647;
      return z / 2147483647;
    };
    for (let i = 0; i < 40; i++) {
      const look = randomLook(rnd);
      const d = normalize({ chars: [{ id: 'a', look }] });
      expect(d.chars[0]!.look).toEqual(look);
      expect(inked(look)).toBeGreaterThan(700);
    }
  });
});

describe('讀檔', () => {
  it('空的、亂寫的都讀得進來', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      frames: 5,
      zoom: 999,
      sheetActions: [],
      chars: [{ id: 'a' }, { id: 'a', look: { hat: '???', colors: { hair: 'red' } } }, 3],
      stroll: { acts: ['walk', 'jump', 'jump'], mode: 'x' },
    });
    expect(d.frames).toBe(6);
    expect(d.zoom).toBe(12);
    expect(d.sheetActions).toEqual(['walk']);
    expect(d.chars).toHaveLength(3);
    expect(new Set(d.chars.map((c) => c.id)).size).toBe(3);
    expect(d.chars[1]!.look.hat).toBe('none');
    expect(d.chars[1]!.look.colors.hair).toBe(COLORS.hair);
    expect(d.stroll.acts).toEqual(['jump']);
    expect(d.stroll.mode).toBe('wander');
  });
  it('讀兩次一樣；最多 8 個人', () => {
    const c = initialDoc().chars[0]!;
    const many = { ...doc(), chars: Array.from({ length: 12 }, (_, i) => ({ ...c, id: `c${i}` })) };
    const d = normalize(many);
    expect(d.chars).toHaveLength(8);
    expect(normalize(d)).toEqual(d);
  });
});

describe('時間與連續圖', () => {
  it('每一格都是「每秒整數格」的整數倍', () => {
    for (const speed of [25, 55, 100, 135, 250])
      for (const frames of [4, 6, 8])
        for (const a of P.ACTIONS) {
          const d = doc({ speed, frames });
          const t = timing(d, d.chars[0]!, a);
          expect(t).toHaveLength(frames);
          expect(1 / t[0]!).toBeCloseTo(Math.round(1 / t[0]!), 6);
          for (const v of t) expect(v / t[0]!).toBeCloseTo(Math.round(v / t[0]!), 6);
        }
  });
  it('第幾格：照時間往後，繞回來', () => {
    const t = [0.1, 0.1, 0.3];
    expect(total(t)).toBeCloseTo(0.5);
    expect([0, 0.09, 0.1, 0.2, 0.49, 0.5, 0.61].map((s) => frameAt(t, s))).toEqual([
      0, 0, 1, 2, 2, 0, 1,
    ]);
  });
  it('排法決定列數；太大時自動縮小', () => {
    const rows = (over: Partial<WalkDoc>) => {
      const d = doc(over);
      return sheetPlan(d, d.chars[0]!, NONE);
    };
    expect(rows({ sheet: 'one' }).rows).toEqual([{ action: 'walk', facing: 'right' }]);
    expect(rows({ sheet: 'both', facing: 'left' }).rows.map((r) => r.facing)).toEqual([
      'left',
      'right',
    ]);
    const all = rows({ sheet: 'allBoth', sheetActions: ['walk', 'idle', 'down'], sheetZoom: 8 });
    expect(all.rows).toHaveLength(6);
    expect(all.width).toBe(all.box.w * 6 * all.zoom);
    const huge = rows({ sheet: 'allBoth', sheetActions: [...P.ACTIONS], sheetZoom: 8 });
    expect(huge.zoom).toBeLessThan(8);
    expect(Math.max(huge.width, huge.height)).toBeLessThanOrEqual(8192);
  });
  it('格子：一般 64，大武器自動加大，也可以固定', () => {
    const d = doc();
    const c = d.chars[0]!;
    const plain = { ...c, look: { ...LOOK } };
    expect(boxOf(d, [plain], () => ['walk'], NONE)).toEqual({ w: 64, h: 64 });
    const big = { ...c, look: { ...LOOK, item: 'greatsword' as const } };
    const box = boxOf(d, [big], () => ['attack'], NONE);
    expect(box.w).toBeGreaterThan(64);
    expect(box.w % 8).toBe(0);
    expect(boxOf({ ...d, cell: '80' }, [big], () => ['attack'], NONE)).toEqual({ w: 80, h: 80 });
  });
  it('說明檔：每一列的動作、腳底在哪裡', () => {
    const d = doc({ sheet: 'all', sheetActions: ['walk', 'down'], sheetZoom: 2 });
    const c = d.chars[0]!;
    const plan = sheetPlan(d, c, NONE);
    const info = sheetInfo(d, c, plan, 'a.png');
    expect(info.rows.map((r) => r.action)).toEqual(['walk', 'down']);
    expect(info.frameWidth).toBe(plan.box.w * 2);
    expect(info.foot).toEqual({ x: plan.box.w, y: (plan.box.h - 4) * 2 });
    expect(info.rows[1]!.frameMs.at(-1)).toBeGreaterThan(info.rows[1]!.frameMs[0]!);
  });
  it('自己的連續圖：只有走路與站著，格數照圖', () => {
    const d = doc();
    const c = { ...d.chars[0]!, own: { ...ownSheet(), cols: 5 } };
    const plan = sheetPlan(
      { ...d, sheet: 'all', sheetActions: ['walk', 'run', 'attack'] },
      c,
      NONE,
    );
    expect(plan.rows.map((r) => r.action)).toEqual(['walk', 'idle']);
    expect(plan.frames).toBe(5);
  });
});
