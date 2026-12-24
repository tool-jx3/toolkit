// @vitest-environment jsdom
/** 立體芭菲調製：配料的形狀、擺盤、存檔、聊天 AI 的配方、角色特調、動畫頭尾 */
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { spreadOut } from '@/tools/parfait-maker/cards';
import { CUPS, type CupShape, cupShape } from '@/tools/parfait-maker/cups';
import { buildAt, turnAt, viewSize } from '@/tools/parfait-maker/exporting';
import { makeForm } from '@/tools/parfait-maker/kitchen';
import { bedOf, type Level, levels, settle } from '@/tools/parfait-maker/layout';
import {
  imageIds,
  initialDoc,
  MAX_LAYERS,
  MAX_SHELF,
  MAX_TOPS,
  makeLayer,
  makeTop,
  normalize,
  type Recipe,
  type Top,
} from '@/tools/parfait-maker/model';
import type { Form } from '@/tools/parfait-maker/mold';
import {
  BIT_KINDS,
  FLAVORS,
  LAYER_KINDS,
  TOPPING_KINDS,
  toppingOf,
} from '@/tools/parfait-maker/pantry';
import {
  askText,
  cook,
  fromCharacter,
  MOODS,
  nearestFlavor,
  randomOrder,
  readAnswer,
  SAMPLES,
} from '@/tools/parfait-maker/recipes';

const forms = new Map<string, Form>();
/* 這裡沒有畫布：畫什麼都不出錯，字的寬度照字數估 */
const pen: unknown = new Proxy(() => pen, {
  get: (_, k) => (k === 'width' ? 40 : k === Symbol.toPrimitive ? () => 0 : pen),
  set: () => true,
});
HTMLCanvasElement.prototype.getContext = (() => pen) as never;
const formOf = (t: Top): Form => {
  const key = `${t.kind}${t.emblem}`;
  let f = forms.get(key);
  if (!f) {
    f = makeForm({ ...t, image: null }, () => null);
    forms.set(key, f);
  }
  return f;
};
const seeded = (n: number) => () => {
  n = (n * 16807) % 2147483647;
  return n / 2147483647;
};

describe('配料與杯子', () => {
  it('每一種配料都做得出形狀：數字正常、大小合理、不會太細', () => {
    expect(TOPPING_KINDS.length).toBe(119);
    for (const kind of TOPPING_KINDS) {
      const f = formOf(makeTop(kind));
      expect(f.parts.length, kind).toBeGreaterThan(0);
      expect(f.balls.length, kind).toBeGreaterThan(0);
      let triangles = 0;
      for (const { geo } of f.parts) {
        const pos = geo.getAttribute('position').array;
        expect(
          pos.every((v) => Number.isFinite(v) && Math.abs(v) < 12),
          kind,
        ).toBe(true);
        triangles += (geo.index?.count ?? pos.length / 3) / 3;
      }
      expect(triangles, kind).toBeGreaterThan(10);
      expect(triangles, kind).toBeLessThan(60_000);
    }
  });
  it('每個配料、杯子、菜單都有小圖，沒有多的', () => {
    const dir = resolve(import.meta.dirname, '../../src/tools/parfait-maker/thumbs');
    const names = [
      ...SAMPLES.map((s) => `s-${s.id}`),
      ...CUPS.map((c) => `cup-${c}`),
      ...TOPPING_KINDS.map((t) => `t-${t}`),
    ];
    for (const n of names) expect(existsSync(`${dir}/${n}.webp`), n).toBe(true);
    expect(readdirSync(dir)).toHaveLength(names.length);
  });
  it('夾層照份量分，裝在杯子裡面', () => {
    for (const cup of CUPS) {
      const shape = cupShape(cup);
      const layers = [
        makeLayer('jelly', 'lemon', { thick: 10 }),
        makeLayer('whip', 'milk', { thick: 30 }),
      ];
      const [a, b] = levels({ layers, fill: 100 }, shape) as [Level, Level];
      expect(a.low, cup).toBeCloseTo(shape.low);
      expect((b.high - b.low) / (a.high - a.low), cup).toBeCloseTo(3);
      expect(b.high, cup).toBeLessThanOrEqual(shape.rim + 1e-6);
      expect(shape.radius(a.high), cup).toBeGreaterThan(0.5);
    }
  });
});

describe('擺盤', () => {
  type Plate = {
    s: (typeof SAMPLES)[number];
    r: Recipe;
    cup: CupShape;
    placed: ReturnType<typeof settle>;
  };
  let heights: Plate[] = [];
  beforeAll(() => {
    heights = SAMPLES.map((s) => {
      const r = cook(s.order, formOf);
      const cup = cupShape(r.cup);
      return { s, r, cup, placed: settle(r.tops, formOf, bedOf(r, cup)) };
    });
  });
  it('26 份菜單：配料都放得上去，不會疊得太高，也不會掉到杯子外面', () => {
    expect(SAMPLES).toHaveLength(26);
    for (const { s, r, cup, placed } of heights) {
      expect(r.tops, s.id).toHaveLength(s.order.tops.length);
      for (const p of placed) {
        expect(p.at.every(Number.isFinite), s.id).toBe(true);
        expect(p.at[1], `${s.id} ${p.top.kind}`).toBeLessThan(cup.rim + 13);
        expect(Math.min(...p.balls.map((b) => b[1])), `${s.id} ${p.top.kind}`).toBeGreaterThan(
          cup.low - 1,
        );
      }
    }
  });
  it('菜單整理之後不會變（文字沒有超過長度、數字都在範圍裡）', () => {
    for (const { r, s } of heights) {
      const d = { ...initialDoc(), ...s.order.scene, recipe: r };
      expect(normalize(structuredClone(d)), s.id).toEqual(d);
    }
  });
  it('配料拿掉一個，壓在上面的會落下來', () => {
    const { recipe } = initialDoc();
    const bed = bedOf(recipe, cupShape(recipe.cup));
    const y = (tops: readonly Top[]) =>
      settle(tops, formOf, bed).find((p) => p.top.kind === 'cherry')?.at[1] as number;
    expect(y(recipe.tops)).toBeGreaterThan(
      y(recipe.tops.filter((t) => !/scoop|cream/.test(t.kind))) + 3,
    );
  });
});

describe('存檔', () => {
  it('存了讀回來一模一樣', () => {
    const d = initialDoc();
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('壞掉的資料整理成可以用的', () => {
    const d = normalize({
      recipe: {
        name: 'あ'.repeat(99),
        cup: 'bucket',
        fill: 9999,
        layers: Array.from({ length: 40 }, () => ({ id: 'x', kind: '?', thick: Number.NaN })),
        tops: Array.from({ length: 200 }, () => ({ id: 'y', kind: 'cherry', strokes: [[1], 'a'] })),
      },
      shelf: Array.from({ length: 99 }, () => ({})),
      lamp: 7,
      seconds: -3,
    });
    expect(d.recipe.name).toHaveLength(24);
    expect(d.recipe.cup).toBe('tulip');
    expect(d.recipe.fill).toBe(100);
    expect(d.recipe.layers).toHaveLength(MAX_LAYERS);
    expect(d.recipe.tops).toHaveLength(MAX_TOPS);
    expect(new Set(d.recipe.tops.map((t) => t.id)).size).toBe(MAX_TOPS);
    expect(d.shelf).toHaveLength(MAX_SHELF);
    expect(d.seconds).toBe(2);
    expect(normalize(null)).toEqual(initialDoc());
  });
  it('展示架上的圖片也算用到的', () => {
    const d = initialDoc();
    const image = { id: 'pic-1', width: 10, height: 10 } as unknown as Top['image'];
    d.shelf = [{ ...structuredClone(d.recipe), id: 's1', tops: [makeTop('picCookie', { image })] }];
    expect(imageIds(d)).toEqual(['pic-1']);
  });
});

describe('聊天 AI 的配方', () => {
  it('提示詞寫了每一種可以用的代號', () => {
    const text = askText('吸血鬼的下午茶');
    expect(text).toContain('吸血鬼的下午茶');
    for (const id of [...CUPS, ...LAYER_KINDS, ...TOPPING_KINDS, ...FLAVORS])
      expect(text, id).toContain(id);
  });
  it('讀得懂多餘的字、程式碼框、多的逗號與中文名稱；看不懂的列出來', () => {
    const { order, problems } = readAnswer(`好的！這是你的配方：
\`\`\`json
{ "name": "午夜", "cup": "聖杯", "note": "別回頭",
  "layers": [{ "kind": "jelly", "flavor": "藍莓", "thick": 999, }, { "kind": "岩漿" }],
  "tops": [{ "kind": "${toppingOf('cherry').name}" }, { "kind": "龍" }], }
\`\`\` 希望你喜歡`);
    expect(order?.cup).toBe('chalice');
    expect(order?.layers).toMatchObject([{ kind: 'jelly', flavor: 'blueberry', thick: 100 }]);
    expect(order?.tops).toMatchObject([{ kind: 'cherry' }]);
    expect(problems.join()).toContain('岩漿');
    expect(problems.join()).toContain('龍');
    expect(cook(order as never, formOf).tops).toHaveLength(1);
  });
  it('沒有配方時說原因，不會動到現在這杯', () => {
    for (const bad of ['', '不好意思，我不會', '{ "layers": [', '{}'])
      expect(readAnswer(bad)).toMatchObject({ order: null, problems: [expect.any(String)] });
  });
});

describe('角色特調與隨機', () => {
  it('六種感覺都調得出來，顏色來自角色', () => {
    for (const mood of MOODS)
      for (let i = 1; i <= 4; i++) {
        const o = fromCharacter(
          { name: '艾琳', color: '#3a5fd0', color2: '#f0c36a', mood },
          seeded(i * 97),
        );
        expect(o.name).toContain('艾琳');
        expect(o.layers[0]?.color).toBe('#3a5fd0');
        const r = cook(o, formOf);
        expect(r.layers.length).toBeGreaterThan(3);
        expect(r.tops.length).toBeGreaterThan(5);
      }
  });
  it('隨機三十杯都能用', () => {
    for (let i = 1; i <= 30; i++) {
      const r = cook(randomOrder(seeded(i * 131)), formOf);
      const d = { ...initialDoc(), recipe: r };
      expect(normalize(structuredClone(d)).recipe).toEqual(r);
    }
  });
  it('顏色找得到相近的口味', () => {
    for (const f of [nearestFlavor('#e8486a'), nearestFlavor('#7a4a2a'), nearestFlavor('#9ac84a')])
      expect(FLAVORS).toContain(f);
    expect(nearestFlavor('#e8486a')).not.toBe(nearestFlavor('#9ac84a'));
  });
  it('代號不重複', () => {
    for (const list of [
      CUPS,
      LAYER_KINDS,
      BIT_KINDS,
      FLAVORS,
      TOPPING_KINDS,
      SAMPLES.map((s) => s.id),
    ])
      expect(new Set(list).size).toBe(list.length);
  });
});

describe('匯出', () => {
  it('轉一圈與左右擺的頭尾接得起來；調製過程最後停在做好的', () => {
    expect(turnAt({ move: 'turn' }, 1)).toBe(360);
    expect(turnAt({ move: 'sway' }, 0)).toBeCloseTo(turnAt({ move: 'sway' }, 1));
    expect(buildAt({ move: 'build' }, 0)).toBeLessThan(0.05);
    expect(buildAt({ move: 'build' }, 0.95)).toBeNull();
    expect(buildAt({ move: 'turn' }, 0.5)).toBeNull();
    expect(viewSize({ aspect: '3:4' }, 'png')).toEqual({ width: 1200, height: 1600 });
  });
  it('圖解卡的標籤不會疊在一起', () => {
    const marks = [50, 52, 53, 54, 300, 301, 995].map((y) => ({ text: '', x: 0, y }));
    const list = spreadOut(marks, 40, 0, 1000).map((m) => m.at);
    for (let i = 1; i < list.length; i++)
      expect((list[i] as number) - (list[i - 1] as number)).toBeGreaterThanOrEqual(39);
    expect(list.at(-1)).toBeLessThanOrEqual(1000);
  });
});
