/** 動物玩偶拍貼機：零件的形狀、姿勢、成套造型、版面、範例、存檔 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANIMAL_LIST,
  ANIMALS,
  COATS,
  EARS,
  earInk,
  FUR_MARKS,
  HORNS,
  MUZZLES,
  TAILS,
} from '@/tools/animal-booth/animals';
import { BACKS } from '@/tools/animal-booth/backdrop';
import { itemOf, makeAll, WEAR } from '@/tools/animal-booth/catalog';
import { EYES, MOODS } from '@/tools/animal-booth/face';
import { keysOf } from '@/tools/animal-booth/figure';
import { cellAt, MAX_MARKS, MAX_POINTS, ownerOf, PENS } from '@/tools/animal-booth/marks';
import { PRINTS } from '@/tools/animal-booth/materials';
import { fromSample, imageIds, MAX_KEPT, normalize } from '@/tools/animal-booth/model';
import { DANCES, type Frame, isPose, POSES, poseOf } from '@/tools/animal-booth/poses';
import {
  backOf,
  playScript,
  rollDoll,
  rollPoses,
  SAMPLES,
  SCRIPT_LIST,
  SCRIPTS,
  THEMES,
  wearTheme,
} from '@/tools/animal-booth/scripts';
import { newAct, newDoll, outfit, SETS } from '@/tools/animal-booth/sets';
import { cellsOf, LAYOUTS, layoutOf, MAX_CUTS } from '@/tools/animal-booth/sheet';
import { STICKERS } from '@/tools/animal-booth/stickers';
import { LIGHTS, MAX_DOLLS } from '@/tools/animal-booth/types';

/** 固定的亂數 */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe('零件', () => {
  const plain = [
    ...FUR_MARKS.map((k) => `fur:${k}`),
    ...EARS.filter((k) => k !== 'none').map((k) => `ears:${k}:a`),
    ...HORNS.filter((k) => k !== 'none').map((k) => `horns:${k}`),
    ...COATS.filter((k) => k !== 'none').flatMap((k) => [`coat:${k}`, `coat:${k}:low`]),
    ...TAILS.filter((k) => k !== 'none').map((k) => `tail:${k}`),
  ];
  const worn = Object.entries(WEAR).flatMap(([slot, list]) =>
    Object.keys(list).map((id) => `${slot}:${id}`),
  );
  const groups: [string, string[]][] = [
    ['身體', plain],
    ...Object.keys(WEAR).map((s): [string, string[]] => [
      s,
      worn.filter((k) => k.startsWith(`${s}:`)),
    ]),
  ];
  it.each(groups)('%s：每一種都做得出形狀，沒有跑到很遠的地方', (_, keys) => {
    for (const key of keys) {
      /* 格子放大，只看有沒有形狀 */
      const made = makeAll(key, 1.7);
      const count = made.reduce((n, m) => n + m.index.length, 0);
      expect(count, key).toBeGreaterThan(30);
      for (const m of made) {
        let far = 0;
        for (const v of m.position) far = Math.max(far, Math.abs(v));
        expect(Number.isFinite(far) && far < 30, `${key} ${far}`).toBe(true);
      }
    }
  });
  it('44 種動物的零件都找得到，不會多出沒有的', () => {
    expect(ANIMALS).toHaveLength(44);
    for (const id of ANIMALS) {
      const a = ANIMAL_LIST[id];
      expect(EARS, id).toContain(a.ears);
      expect(HORNS, id).toContain(a.horns);
      expect(COATS, id).toContain(a.coat);
      expect(MUZZLES, id).toContain(a.muzzle);
      expect(TAILS, id).toContain(a.tail);
      expect(FUR_MARKS, id).toContain(a.mark);
      expect(earInk(a.mark)).toMatch(/^[abc]$/);
      for (const c of Object.values(a.fur)) expect(c, id).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
  it('68 套成套造型，每一件都有；手上的東西也有', () => {
    expect(SETS).toHaveLength(68);
    for (const id of SETS) {
      const { wear, prop } = outfit(id);
      expect(Object.values(wear).filter(Boolean).length, id).toBeGreaterThan(0);
      for (const [slot, w] of Object.entries(wear))
        if (w) expect(itemOf(slot, w.id), `${id} ${slot} ${w.id}`).not.toBeNull();
      if (prop) expect(itemOf('prop', prop.id), id).not.toBeNull();
    }
  });
  it('蓋住整個頭的帽子把耳朵收起來；連身的衣服不再穿褲子', () => {
    const d = newDoll('cat');
    const act = newAct();
    expect(keysOf(d, act).has('ears')).toBe(true);
    const wearOne = (slot: string, test: (x: Record<string, unknown>) => boolean) => {
      const id = Object.keys(WEAR[slot] as object).find((k) =>
        test(itemOf(slot, k) as unknown as Record<string, unknown>),
      ) as string;
      return { id, a: '#ffffff', b: '#ffffff', c: '#ffffff', print: 'plain' as const, size: 1 };
    };
    d.wear.head = wearOne('head', (x) => !!x.hideEars);
    expect(keysOf(d, act).has('ears')).toBe(false);
    d.wear.bottom = wearOne('bottom', () => true);
    d.wear.top = wearOne('top', (x) => !!x.whole);
    expect(keysOf(d, act).has('bottom')).toBe(false);
  });
  it('每一種零件都有縮圖', () => {
    const dir = resolve(__dirname, '../../src/tools/animal-booth/thumbs');
    const order: Record<string, string[]> = JSON.parse(readFileSync(`${dir}/sheets.json`, 'utf8'));
    const all: Record<string, readonly string[]> = {
      animal: ANIMALS,
      ears: EARS,
      horns: HORNS,
      coat: COATS,
      tail: TAILS,
      muzzle: MUZZLES,
      mark: FUR_MARKS,
      set: SETS,
      pose: POSES,
      dance: DANCES,
      sample: SAMPLES,
      ...Object.fromEntries(Object.entries(WEAR).map(([k, v]) => [k, Object.keys(v)])),
    };
    for (const [kind, ids] of Object.entries(all)) {
      expect(existsSync(`${dir}/${kind}.webp`), kind).toBe(true);
      expect(
        ids.filter((x) => x !== 'none' && !order[kind]?.includes(x)),
        kind,
      ).toEqual([]);
    }
  });
});

describe('姿勢與舞蹈', () => {
  const flat = (f: Frame): number[] =>
    Object.values(f).flatMap((v) =>
      typeof v === 'number' ? [v] : Array.isArray(v) ? (v as number[]) : [],
    );
  it('每一種在一圈裡都是正常的數字，手到得了臉的附近', () => {
    expect([POSES.length, DANCES.length]).toEqual([46, 14]);
    for (const id of [...POSES, ...DANCES])
      for (let i = 0; i <= 12; i++) {
        const f = poseOf(id).at(i / 12);
        expect(flat(f).every(Number.isFinite), `${id} ${i}`).toBe(true);
        for (const h of [f.L, f.R])
          if (h) expect(Math.hypot(h[0], h[1] - 4.35, h[2]), id).toBeLessThan(12);
      }
  });
  it('舞蹈頭尾接得起來', () => {
    for (const id of DANCES) {
      const [a, b] = [flat(poseOf(id).at(0)), flat(poseOf(id).at(0.99999))];
      for (const [i, v] of a.entries()) {
        /* 轉一圈：0 和 360 度一樣 */
        const gap = Math.abs(v - (b[i] ?? 0)) % 360;
        expect(Math.min(gap, 360 - gap), id).toBeLessThan(0.02);
      }
    }
  });
});

describe('相紙', () => {
  it('10 種版面：格子都在相紙裡，不會疊在一起', () => {
    expect(LAYOUTS).toHaveLength(10);
    for (const layout of LAYOUTS)
      for (const thick of [-16, 0, 40]) {
        const l = layoutOf(layout);
        const cells = cellsOf({ layout, thick });
        expect(cells.length, layout).toBeLessThanOrEqual(MAX_CUTS);
        for (const [i, [x, y, w, h]] of cells.entries()) {
          expect(w > 40 && h > 40, layout).toBe(true);
          expect(x >= -0.01 && y >= -0.01, `${layout} ${thick}`).toBe(true);
          expect(x + w <= l.w + 0.01 && y + h <= l.h + 0.01, `${layout} ${thick}`).toBe(true);
          for (const [a, b, c, d] of cells.slice(i + 1))
            expect(
              x + w <= a + 0.01 || a + c <= x + 0.01 || y + h <= b + 0.01 || b + d <= y + 0.01,
              layout,
            ).toBe(true);
        }
      }
  });
  it('畫上去的東西跟著它那一格：換版面還在同一格', () => {
    const { paper } = fromSample('friends');
    for (const layout of LAYOUTS) {
      const p = { ...paper, layout };
      for (const i of cellsOf(p).keys()) {
        const o = ownerOf(p, i);
        expect(o && cellAt(p, o.cx, o.cy), layout).toBe(i);
      }
    }
    expect(ownerOf({ ...paper, layout: 'square' }, 5)).toBeNull();
  });
});

describe('劇本、配色、範例', () => {
  it('劇本的姿勢與表情都有', () => {
    for (const id of SCRIPTS) {
      expect(SCRIPT_LIST[id].beats).toHaveLength(MAX_CUTS);
      const d = fromSample('friends');
      playScript(d.cuts, id, d.dolls.length);
      for (const cut of d.cuts)
        for (const a of cut.acts) {
          expect(isPose(a.pose), `${id} ${a.pose}`).toBe(true);
          expect(MOODS, id).toContain(a.mood);
        }
      expect(normalize(structuredClone(d)), id).toEqual(d);
    }
  });
  it('配色：背景、燈光、濾鏡都有；玩偶不變', () => {
    for (const id of THEMES) {
      const d = fromSample('friends');
      const before = JSON.stringify(d.dolls);
      wearTheme(d, id);
      expect(JSON.stringify(d.dolls)).toBe(before);
      for (const c of d.cuts) {
        expect(BACKS, id).toContain(c.back.id);
        expect(LIGHTS, id).toContain(c.light);
      }
      expect(normalize(structuredClone(d)), id).toEqual(d);
    }
    expect(BACKS).toContain(backOf('plain:#ffffff').id);
  });
  it('範例都是 1～4 隻，每一格都有每一隻，存了讀回來一模一樣', () => {
    for (const id of SAMPLES) {
      const d = fromSample(id);
      expect(d.dolls.length >= 1 && d.dolls.length <= MAX_DOLLS, id).toBe(true);
      expect(d.cuts, id).toHaveLength(MAX_CUTS);
      for (const c of d.cuts) expect(c.acts.length, id).toBe(MAX_DOLLS);
      expect(normalize(JSON.parse(JSON.stringify(d))), id).toEqual(d);
    }
  });
  it('換範例時，留下來的玩偶、字型、秒數還在', () => {
    const old = fromSample('friends');
    old.kept = [{ doll: newDoll('fox', '阿狐'), prop: null }];
    old.seconds = 5;
    const d = fromSample('table', old);
    expect([d.kept[0]?.doll.name, d.seconds]).toEqual(['阿狐', 5]);
  });
  it('隨機的玩偶與姿勢都合規則', () => {
    for (let i = 1; i <= 40; i++) {
      const d = fromSample('friends');
      const { doll, prop } = rollDoll(dice(i * 991));
      d.dolls[0] = doll;
      for (const c of d.cuts) if (c.acts[0]) c.acts[0].prop = prop;
      rollPoses(d.cuts, dice(i * 77));
      expect(normalize(structuredClone(d))).toEqual(d);
    }
  });
});

describe('存檔', () => {
  it('壞掉的資料整理成可以用的', () => {
    const d = normalize({
      dolls: Array.from({ length: 9 }, () => ({
        animal: 'constructor',
        name: 'あ'.repeat(99),
        fur: { a: 'red' },
        wear: { top: { id: 'toString' }, head: { id: 'crown', a: 7, print: '?' } },
        size: Number.POSITIVE_INFINITY,
      })),
      cuts: [{ acts: [{ pose: 'd-constructor', mood: '?', x: 9e9 }], shot: { zoom: -4 } }],
      paper: { layout: '?', caption: 5, corner: 999 },
      marks: [
        ...Array.from({ length: 400 }, () => ({ kind: 'pen', pen: '?', p: Array(5001).fill('1') })),
      ],
      kept: Array.from({ length: 99 }, () => ({})),
      seconds: 'x',
    });
    expect(d.dolls).toHaveLength(MAX_DOLLS);
    expect(d.dolls[0]?.name).toHaveLength(20);
    expect(ANIMALS).toContain(d.dolls[0]?.animal);
    expect(d.dolls[0]?.wear.top).toBeNull();
    expect(d.dolls[0]?.wear.head?.a).toMatch(/^#/);
    expect(PRINTS).toContain(d.dolls[0]?.wear.head?.print);
    expect(d.cuts).toHaveLength(MAX_CUTS);
    expect(d.cuts[0]?.acts[0]?.pose).toBe('stand');
    expect(d.marks).toHaveLength(MAX_MARKS);
    for (const m of d.marks)
      if (m.kind === 'pen') {
        expect(PENS).toContain(m.pen);
        expect(m.p).toHaveLength(MAX_POINTS * 2);
      }
    expect(d.kept).toHaveLength(MAX_KEPT);
    expect(normalize(structuredClone(d))).toEqual(d);
    expect(normalize(null).dolls.length).toBeGreaterThan(0);
  });
  it('背景與貼紙用到的圖都算進去；沒用到的不留', () => {
    const d = fromSample('friends');
    const ref = (id: string) => ({ id, name: 'a.png', width: 10, height: 10 }) as never;
    d.images = [ref('back-1'), ref('pic-1'), ref('gone')];
    Object.assign((d.cuts[0] as (typeof d.cuts)[0]).back, { id: 'image', image: 'back-1' });
    d.marks.push({
      kind: 'pic',
      id: 'z',
      on: 0,
      pic: 'image',
      image: ref('pic-1'),
      x: 0,
      y: 0,
      size: 200,
      turn: 0,
      flip: false,
      c: '#ff6f91',
    });
    expect(imageIds(d).filter(Boolean)).toEqual(['back-1', 'pic-1']);
    const back = normalize(structuredClone(d));
    expect(back.cuts[0]?.back.id).toBe('image');
    expect(back.images.map((i) => i.id)).toEqual(['back-1', 'pic-1']);
  });
  it('說明文件寫的數量是對的', () => {
    const items = Object.values(WEAR).reduce((n, l) => n + Object.keys(l).length, 0);
    expect(items).toBeGreaterThan(200);
    expect([EYES.length, MOODS.length, BACKS.length, STICKERS.length, PRINTS.length]).toEqual([
      14, 28, 32, 46, 16,
    ]);
    expect([PENS.length, THEMES.length, SCRIPTS.length, SAMPLES.length]).toEqual([13, 16, 12, 9]);
  });
});
