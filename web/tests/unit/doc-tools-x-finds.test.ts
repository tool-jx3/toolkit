/** 2026-12-23 從 X 上找到的九個工具，與併進現有工具的寶石抽選、裝飾條碼：規則、讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import { createRandom } from '@/core/vector/kit';
import * as cardArt from '@/tools/holo-card/art';
import { maskShapes } from '@/tools/holo-card/foil';
import * as card from '@/tools/holo-card/model';
import * as houseArt from '@/tools/house-listing/art';
import { BUILDINGS, buildingShapes, LIGHTS } from '@/tools/house-listing/buildings';
import * as house from '@/tools/house-listing/model';
import { LAYOUTS, ODDS, planPicture, roomSizes } from '@/tools/house-listing/plan';
import { houseText } from '@/tools/house-listing/strings';
import {
  barRow,
  CODE_EDGES,
  CODE_KINDS,
  codePicture,
  initialCode,
  normalizeCode,
} from '@/tools/id-ticket/decorCode';
import { avatarPicture } from '@/tools/magic-gem/art';
import * as gem from '@/tools/magic-gem/model';
import * as schoolArt from '@/tools/magic-school/art';
import * as school from '@/tools/magic-school/model';
import { type Choice, judge, shares } from '@/tools/magic-school/rules';
import { quizText } from '@/tools/magic-school/strings';
import * as crestArt from '@/tools/number-crest/art';
import * as crest from '@/tools/number-crest/model';
import { FOLDS, fieldOf, lookalikes, toDigits, walk } from '@/tools/number-crest/walk';
import * as panelArt from '@/tools/panel-reveal/art';
import { area, CUTS, type CutSpec, cutPolys, inside, panelsOf } from '@/tools/panel-reveal/cuts';
import * as panel from '@/tools/panel-reveal/model';
import * as rosterArt from '@/tools/pc-roster/art';
import * as roster from '@/tools/pc-roster/model';
import { guessEdition, readAny, readCcfolia, readTable, rowsOf } from '@/tools/pc-roster/read';
import { type Person, sorted, statOf, summary } from '@/tools/pc-roster/stats';
import * as quoteArt from '@/tools/quote-wall/art';
import * as quote from '@/tools/quote-wall/model';
import { type Block, pack } from '@/tools/quote-wall/pack';
import * as sortArt from '@/tools/sort-reveal/art';
import * as sortDoc from '@/tools/sort-reveal/model';
import {
  createReplay,
  SHUFFLES,
  SORTS,
  shuffleOps,
  sortOps,
  stateAt,
} from '@/tools/sort-reveal/sorts';
import { sortAudio } from '@/tools/sort-reveal/sound';
import * as bookArt from '@/tools/spell-book/art';
import * as book from '@/tools/spell-book/model';
import { planOf } from '@/tools/spell-book/scene';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [
  quote,
  panel,
  house,
  crest,
  sortDoc,
  roster,
  school,
  card,
  book,
  gem,
  { TOOL_ID: 'id-ticket 的裝飾條碼', initialDoc: initialCode, normalize: normalizeCode },
] as unknown as Model[];
const spoil = (v: unknown, bad: unknown): unknown =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).map((k) => [k, bad]))
    : bad;
const spoilDeep = (v: unknown, bad: unknown): unknown => {
  if (Array.isArray(v)) return [...v.map((x) => spoilDeep(x, bad)), bad];
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoilDeep(x, bad)]));
  return bad;
};
const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

describe.each(MODELS.map((m) => [m.TOOL_ID, m] as const))('%s 的內容', (_, m) => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, Number.NaN, [], {}, { id: 3 }, [null, 3, 'x', {}]])(
    '壞資料 %j 也整理成可以用的',
    (bad) => {
      for (const raw of [spoil(m.initialDoc(), bad), spoilDeep(m.initialDoc(), bad)]) {
        const d = m.normalize(raw);
        expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
        expect(Object.keys(d as object).sort()).toEqual(
          Object.keys(m.initialDoc() as object).sort(),
        );
      }
    },
  );
});

describe('語錄拼貼圖', () => {
  it('一行一句；★ 是大聲、名字照設定拆開；空行不算', () => {
    const t = '★★ 澪：末班車到站了。\n\n  我沒有看到門  \n★★★★★大成功！\n「鑰匙：在這裡」';
    expect(quote.parseQuotes(t, 'show')).toEqual([
      { text: '末班車到站了。', name: '澪', loud: 2 },
      { text: '我沒有看到門', name: '', loud: 0 },
      { text: '大成功！', name: '', loud: 3 },
      { text: '「鑰匙：在這裡」', name: '', loud: 0 },
    ]);
    expect(quote.parseQuotes(t, 'off')[0]).toEqual({
      text: '澪：末班車到站了。',
      name: '',
      loud: 2,
    });
    expect(quote.parseQuotes('字'.repeat(300), 'off')[0]!.text).toHaveLength(quote.MAX_QUOTE);
    expect(quote.parseQuotes('句\n'.repeat(300), 'off')).toHaveLength(quote.MAX_QUOTES);
  });
  it('排版：每一句都在、不重疊、不超出範圍；同一個號碼排出來一樣', () => {
    for (const n of [1, 2, 5, 17, 60])
      for (const height of [null, 900, 2600]) {
        const r = createRandom(`n${n}`);
        const blocks: Block[] = Array.from({ length: n }, (_, id) => ({
          id,
          ratios: [r.range(2, 14), r.range(1, 5)],
          want: r.pick([1, 1, 1.6, 2.4]),
        }));
        const run = () => pack(blocks, 1500, height, 12, createRandom('a'), (_, w) => w + 1, 60);
        const p = run();
        expect(p.items.map((v) => v.id).sort((a, b) => a - b)).toEqual(blocks.map((b) => b.id));
        expect(run()).toEqual(p);
        for (const [i, v] of p.items.entries()) {
          expect(v.w).toBeGreaterThan(0);
          expect(v.x).toBeGreaterThan(-0.01);
          expect(v.x + v.w).toBeLessThan(p.width + 0.01);
          expect(v.y + v.h).toBeLessThan(p.height + 0.01);
          expect(v.w / v.h).toBeCloseTo(blocks[v.id]!.ratios[v.wrap]!, 4);
          for (const o of p.items.slice(i + 1))
            expect(
              v.x + v.w <= o.x + 0.01 ||
                o.x + o.w <= v.x + 0.01 ||
                v.y + v.h <= o.y + 0.01 ||
                o.y + o.h <= v.y + 0.01,
            ).toBe(true);
        }
      }
  });
});

describe('格子揭圖', () => {
  const spec = (p: Partial<CutSpec> = {}): CutSpec => ({
    cut: 'grid',
    cols: 5,
    rows: 4,
    count: 14,
    angle: 25,
    seed: 3,
    lines: [
      { x1: 0, y1: 300, x2: 1000, y2: 620 },
      { x1: 420, y1: 0, x2: 610, y2: 1000 },
    ],
    ...p,
  });
  it.each(CUTS)('%s：每一塊加起來剛好蓋住整張圖，而且不重疊', (cut) => {
    for (const [w, h] of [
      [1200, 800],
      [500, 1400],
    ] as const) {
      const polys = cutPolys(w, h, spec({ cut }));
      expect(polys.length).toBeGreaterThan(2);
      const total = sum(polys.map(area));
      expect(total / (w * h)).toBeGreaterThan(0.995);
      expect(total / (w * h)).toBeLessThan(1.0001);
      const r = createRandom(cut);
      for (let i = 0; i < 400; i++) {
        const [x, y] = [r.range(1, w - 1), r.range(1, h - 1)];
        const n = polys.filter((p) => inside(p, x, y)).length;
        /* 剛好踩在線上的時候可以算兩塊 */
        expect(n).toBeLessThan(3);
      }
    }
  });
  it('格子、磚塊、三角的塊數', () => {
    expect(cutPolys(900, 600, spec())).toHaveLength(20);
    expect(cutPolys(900, 600, spec({ cut: 'triangle' }))).toHaveLength(40);
    expect(cutPolys(900, 600, spec({ cut: 'brick' }))).toHaveLength(22);
    expect(cutPolys(900, 600, spec({ cut: 'custom' }))).toHaveLength(4);
    expect(cutPolys(900, 600, spec({ cut: 'custom', lines: [] }))).toHaveLength(1);
  });
  it('去背的圖：沒有東西的那幾塊不要；編號放在看得見的地方', () => {
    /* 只有左上角四分之一有圖 */
    const grid = {
      cols: 40,
      rows: 40,
      data: Array.from({ length: 1600 }, (_, i) => (i % 40 < 20 && i < 800 ? 255 : 0)),
    };
    const polys = cutPolys(800, 800, spec({ cols: 4, rows: 4 }));
    const list = panelsOf(800, 800, polys, grid);
    expect(list).toHaveLength(4);
    for (const p of list) {
      expect(p.at[0]).toBeLessThan(400);
      expect(p.at[1]).toBeLessThan(400);
      expect(inside(p.poly, ...(p.at as [number, number]))).toBe(true);
    }
    expect(panelsOf(800, 800, polys, null)).toHaveLength(16);
  });
  it('打開的順序：每一塊剛好一次', () => {
    const d = panel.initialDoc();
    const list = panel.panels(d, null);
    for (const o of panel.ORDERS) {
      const got = panelArt.openOrder(list.length, o, list, 5);
      expect([...got].sort((a, b) => a - b)).toEqual(list.map((_, i) => i));
    }
    expect(panelArt.openOrder(4, 'back', list, 1)).toEqual([3, 2, 1, 0]);
  });
});

describe('架空租屋網', () => {
  it('同一個號碼永遠同一間；整理過還是一樣（沒有超過上限的）', () => {
    for (let seed = 1; seed < 160; seed++)
      for (const mood of house.MOODS) {
        const want = { mood, building: 'any', layout: 'any' } as const;
        const h = house.generate(seed, want);
        expect(house.generate(seed, want)).toEqual(h);
        const d = { ...house.initialDoc(), ...h };
        expect(house.normalize(d)).toEqual(d);
        expect(h.rent).toBeGreaterThanOrEqual(1800);
        expect(h.rent % 100).toBe(0);
        expect(h.odd.length > 0).toBe(mood === 'haunted');
        expect(h.notice !== '').toBe(mood === 'haunted');
      }
  });
  it('指定的建築與格局會照做', () => {
    for (const building of BUILDINGS)
      for (const layout of LAYOUTS) {
        const h = house.generate(9, { mood: 'plain', building, layout });
        expect([h.building, h.layout]).toEqual([building, layout]);
      }
  });
  it('格局圖：房間的坪數加起來就是全部的坪數，房間不重疊', () => {
    for (const layout of LAYOUTS) {
      const list = roomSizes({ layout, area: 20 });
      expect(sum(list.filter((r) => r.room.kind !== 'balcony').map((r) => r.ping))).toBeCloseTo(20);
      const rooms = list.map((r) => r.room);
      for (const [i, a] of rooms.entries())
        for (const b of rooms.slice(i + 1))
          expect(
            a.x + a.w <= b.x + 1e-6 ||
              b.x + b.w <= a.x + 1e-6 ||
              a.y + a.h <= b.y + 1e-6 ||
              b.y + b.h <= a.y + 1e-6,
          ).toBe(true);
    }
  });
  it('文字版有名字、租金與告知事項；沒有告知事項就不寫', () => {
    const d = { ...house.initialDoc(), rent: 12300, notice: '前一位房客沒有退租。' };
    expect(houseText(d)).toContain(d.name);
    expect(houseText(d)).toContain('12,300');
    expect(houseText(d)).toContain('前一位房客沒有退租。');
    expect(houseText({ ...d, notice: '' })).not.toContain('告知');
  });
  it('附近的物件：不同的建築', () => {
    const near = house.neighbours(house.initialDoc(), 4);
    expect(new Set(near.map((h) => h.building)).size).toBe(4);
  });
});

describe('數字家紋', () => {
  it('永遠在範圍裡；每一步只走一格；解答的位置和數字一樣多', () => {
    const r = createRandom('walk');
    for (const f of FOLDS)
      for (let i = 0; i < 40; i++) {
        const digits = Array.from({ length: 24 }, () => r.int(0, 9)).join('');
        const w = walk(digits, f);
        const { x0, x1, y0, y1 } = fieldOf(f);
        expect(w.at).toHaveLength(24);
        for (const [x, y] of w.at) {
          expect(x).toBeGreaterThanOrEqual(x0);
          expect(x).toBeLessThanOrEqual(x1);
          expect(y).toBeGreaterThanOrEqual(y0);
          expect(y).toBeLessThanOrEqual(y1);
        }
        for (const s of w.segments)
          expect(Math.max(Math.abs(s.a[0] - s.b[0]), Math.abs(s.a[1] - s.b[1]))).toBe(1);
        expect(w.dots).toHaveLength(digits.split('5').length - 1);
        expect(w.rings).toHaveLength(digits.split('0').length - 1);
      }
  });
  it('走法：4、6 左右走，5 畫點、0 回到起點', () => {
    const w = walk('6450', 'd6');
    expect(w.at).toEqual([
      [2, -3],
      [1, -3],
      [1, -3],
      [1, -3],
    ]);
    expect(w.segments.map((s) => s.pass)).toEqual([1, 2]);
  });
  it('文字也能變成數字：分隔不算、全形數字照樣', () => {
    expect(toDigits('２０１８-12/23')).toBe('20181223');
    expect(toDigits('A')).toBe('065');
    expect(toDigits('')).toBe('');
    expect(toDigits('9'.repeat(99))).toHaveLength(24);
  });
  it('出題的選項：都不一樣，也不是答案', () => {
    const l = lookalikes('20181223', 5, createRandom('q').next);
    expect(new Set(l).size).toBe(5);
    expect(l).not.toContain('20181223');
    expect(lookalikes('', 3, () => 0.5)).toEqual([]);
  });
});

describe('排序演出', () => {
  it.each(SORTS)('%s：四種打散、各種數量都排得好', (kind) => {
    for (const n of [2, 3, 7, 24, 60])
      for (const s of SHUFFLES) {
        const r = createRandom(`${kind}-${n}-${s}`);
        const tidy = Array.from({ length: n }, (_, i) => i);
        const mess = createReplay(tidy, shuffleOps(n, s, r));
        const from = stateAt(mess, mess.ops.length);
        expect([...from].sort((a, b) => a - b)).toEqual(tidy);
        const ops = sortOps(from, kind, r);
        const p = createReplay(from, ops);
        expect(stateAt(p, ops.length)).toEqual(tidy);
        expect(stateAt(p, 0)).toEqual(from);
        const { compared, moved } = p.tally(ops.length);
        expect(compared + moved).toBe(ops.length);
      }
  });
  it('跳到中間和一步一步走一樣', () => {
    const r = createRandom('jump');
    const from = Array.from({ length: 40 }, (_, i) => (i * 17) % 40);
    const p = createReplay(from, sortOps(from, 'heap', r));
    const slow = createReplay(from, p.ops);
    for (const at of [1, 199, 200, 201, 333]) {
      const a = [...from];
      for (const o of slow.ops.slice(0, at)) {
        if (o[0] === 's') [a[o[1]], a[o[2]]] = [a[o[2]]!, a[o[1]]!];
        if (o[0] === 'w') a[o[1]] = o[2];
      }
      expect(stateAt(p, at)).toEqual(a);
    }
  });
  it('聲音和動畫一樣長，不會爆音', () => {
    const d = { ...sortDoc.initialDoc(), time: 2 };
    const s = sortArt.planShow(d);
    const a = sortAudio(d, s, 8000);
    const all = a.channels.flatMap((c) => [...c]);
    expect(a.channels[0]!.length).toBe(Math.ceil(s.duration * 8000));
    expect(all.every((v) => Number.isFinite(v) && Math.abs(v) <= 1)).toBe(true);
    expect(all.some((v) => Math.abs(v) > 0.02)).toBe(true);
  });
});

describe('角色名冊', () => {
  const clip = (name: string, memo: string, params: [string, string][], hp = 12) =>
    JSON.stringify({
      kind: 'character',
      data: {
        name,
        memo,
        params: params.map(([label, value]) => ({ label, value })),
        status: [
          { label: 'HP', value: 5, max: hp },
          { label: 'SAN', value: 48, max: 99 },
        ],
        color: '#336699',
      },
    });
  it('一次貼好幾個 CCFOLIA 角色：名字、能力值、備註裡的職業年齡身高；看不懂的算進去', () => {
    const t = `${clip('霧原澪', '職業：記者\n年齡: 27\n身高 163cm', [
      ['STR', '50'],
      ['敏捷', '70'],
    ])}\n\n${clip('角{色}"二', '', [['STR', '11']], 9)} 雜訊 {"kind":"壞掉"}`;
    const { people, bad } = readCcfolia(t);
    expect(bad).toBe(1);
    expect(people).toHaveLength(2);
    expect(people[0]).toMatchObject({
      name: '霧原澪',
      job: '記者',
      age: 27,
      height: 163,
      edition: '7',
      color: '#336699',
      values: { STR: 50, DEX: 70, HP: 12, SAN: 48 },
    });
    expect(people[1]).toMatchObject({ name: '角{色}"二', edition: '6', age: null, height: null });
    expect(new Set(people.map((p) => p.id)).size).toBe(2);
    expect(readAny(t).people).toHaveLength(2);
  });
  it('表格存出去再讀回來一樣；沒有名字欄就說看不懂', () => {
    const people = roster.initialDoc().people;
    const csv = rowsOf(people)
      .map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const back = readTable(csv).people;
    const strip = (l: readonly Person[]) =>
      l.map(({ name, job, age, height, edition, values }) => ({
        name,
        job,
        age,
        height,
        edition,
        values,
      }));
    expect(strip(back)).toEqual(strip(people));
    expect(readTable('甲,乙\n1,2')).toEqual({ people: [], bad: 1 });
    expect(readTable('')).toMatchObject({ people: [] });
  });
  it('六版、七版的換算；沒填的排最後', () => {
    const p = (id: string, edition: '6' | '7', dex?: number): Person => ({
      id,
      name: id,
      job: '',
      age: null,
      height: null,
      edition,
      color: '#000000',
      values: dex === undefined ? {} : { DEX: dex, HP: 11 },
    });
    const list = [p('無', '7'), p('六', '6', 15), p('七', '7', 60)];
    expect(statOf(list[1]!, 'DEX', '7')).toBe(75);
    expect(statOf(list[2]!, 'DEX', '6')).toBe(12);
    expect(statOf(list[1]!, 'HP', '7')).toBe(11);
    expect(sorted(list, 'DEX', true, '7').map((v) => v.id)).toEqual(['六', '七', '無']);
    expect(sorted(list, 'DEX', false, '7').map((v) => v.id)).toEqual(['七', '六', '無']);
    expect(summary(list, 'DEX', '7')).toMatchObject({ mean: 67.5, max: 75, min: 60, count: 2 });
    expect(summary([list[0]!], 'DEX', '7')).toBeNull();
    expect(guessEdition({ STR: 13, POW: 18 })).toBe('6');
    expect(guessEdition({ STR: 45 })).toBe('7');
  });
});

describe('魔法學院入學測驗', () => {
  const o = (main: number, side = -1, gain = [0, 0, 0]): Choice => ({ main, side, gain });
  it('計分：主要加 2、順便加 1；同分時先被選到的贏', () => {
    const quiz = [[o(0), o(1)], [o(1, 2), o(2)], [o(0)]];
    expect(judge(quiz, [0, 0, -1], 3)).toMatchObject({ house: 0, scores: [2, 2, 1] });
    expect(judge(quiz, [1, 1, 0], 3)).toMatchObject({ house: 1, scores: [2, 2, 2] });
    expect(judge(quiz, [], 3)).toMatchObject({ house: 0, scores: [0, 0, 0], talents: [0, 0, 0] });
  });
  it('資質是「拿到的 ÷ 最多能拿的」', () => {
    const quiz = [
      [o(0, -1, [2, 0, 0]), o(0, -1, [1, 1, 0])],
      [o(0, -1, [2, 0, 0]), o(0)],
    ];
    expect(judge(quiz, [0, 0], 1).talents).toEqual([100, 0, 0]);
    expect(judge(quiz, [1, 1], 1).talents).toEqual([25, 100, 0]);
  });
  it('範例：每個學院都分得到，機會加起來是 1', () => {
    const d = school.initialDoc();
    const quiz = d.questions.map((q) => q.options);
    const s = shares(quiz, d.houses.length, createRandom('s').next);
    expect(sum(s)).toBeCloseTo(1);
    for (const v of s) expect(v).toBeGreaterThan(0.12);
  });
  it('計分的函式可以單獨放進網頁（不靠外面的東西）', () => {
    const alone = new Function(`return ${judge.toString()}`)() as typeof judge;
    expect(alone([[o(1)]], [0], 2)).toEqual(judge([[o(1)]], [0], 2));
  });
  it('題目的文字版有每一題', () => {
    const d = school.initialDoc();
    for (const q of d.questions) expect(quizText(d)).toContain(q.text);
  });
});

describe('翻開的魔法書', () => {
  it('時間照順序；速度快一倍就短一半；最後闔上會比較長', () => {
    for (const pages of [1, 3, 12])
      for (const speed of [40, 100, 250]) {
        const p = planOf({ ...book.initialDoc(), pages, speed, end: 'stay' });
        const at = [0, p.open, p.flip, p.show, p.done, p.close];
        expect([...at].sort((a, b) => a - b)).toEqual(at);
        expect(p.total).toBe(p.close);
      }
    const [a, b] = [100, 200].map((speed) =>
      planOf({ ...book.initialDoc(), hold: 0, speed, end: 'close' }),
    );
    expect(a!.total / b!.total).toBeCloseTo(2);
    expect(a!.total).toBeGreaterThan(a!.close);
  });
});

describe('魔法寶石：抽一顆與頭像', () => {
  it('同一個號碼同一顆；抽出來的都合規則；每種形狀都抽得到', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const g = gem.drawGem(i);
      expect(gem.drawGem(i)).toEqual(g);
      const d = { ...gem.initialDoc(), ...g };
      expect(gem.normalize(d)).toEqual(d);
      seen.add(g.cut);
    }
    expect(seen.size).toBe(gem.CUTS.length);
  });
  it('以前存的內容沒有頭像的設定，也讀得進來', () => {
    const { scene: _s, ring: _r, label: _l, ...old } = gem.initialDoc();
    expect(gem.normalize(old)).toEqual(gem.initialDoc());
  });
});

describe('證件的裝飾條碼', () => {
  it('直條：不重疊、剛好到兩邊；密度越高越黑', () => {
    const r = createRandom('bars');
    const black = (density: number) => {
      let n = 0;
      for (let i = 0; i < 40; i++) {
        const row = barRow(80, density, r.next);
        let x = 0;
        for (const [at, w] of row) {
          expect(at).toBeGreaterThanOrEqual(x);
          expect(w).toBeGreaterThan(0);
          x = at + w;
          n += w;
        }
        expect(row[0]![0]).toBe(0);
        expect(x).toBe(80);
      }
      return n;
    };
    expect(black(80)).toBeGreaterThan(black(50));
    expect(black(50)).toBeGreaterThan(black(20));
  });
  it('同一個號碼同一張；一次多張時每張不同', () => {
    for (const kind of CODE_KINDS) {
      const d = { ...initialCode(), kind };
      expect(codePicture(d)).toEqual(codePicture(d));
      expect(codePicture(d, 1)).not.toEqual(codePicture(d, 0));
      expect(codePicture(d, 1)).toEqual(codePicture({ ...d, seed: d.seed + 1 }));
    }
  });
});

const PICTURES: [string, () => Picture[]][] = [
  [
    '語錄拼貼圖',
    () =>
      ['', '一句', quote.initialDoc().lines, '長'.repeat(80), '★★★短\n'.repeat(80)].flatMap(
        (lines) =>
          quote.LOOKS.flatMap((look) =>
            (['auto', '9:16'] as const).map((ratio) =>
              quoteArt.wallPicture({ ...quote.initialDoc(), lines, look, ratio }),
            ),
          ),
      ),
  ],
  [
    '格子揭圖',
    () =>
      panel.COVERS.flatMap((cover) =>
        panel.FX.flatMap((fx) => {
          const d = { ...panel.initialDoc(), cover, fx };
          const a = { list: panel.panels(d, null), image: null, cover: null };
          const clip = panelArt.revealClip(d, a);
          return [
            ...[0, 0.4, 0.9, 1].map((k) => clip.frame(clip.duration * k)),
            panelArt.keyPicture(d, a),
            panelArt.linesPicture(d, a),
          ];
        }),
      ),
  ],
  [
    '架空租屋網',
    () =>
      [
        ...BUILDINGS.flatMap((building, i) =>
          LAYOUTS.map((layout) => ({
            ...house.initialDoc(),
            ...house.generate(i + 1, { mood: 'haunted', building, layout }),
            odd: [...ODDS],
          })),
        ),
        { ...house.initialDoc(), name: '', tags: '', agent: '', notice: '', rent: 0, area: 1 },
      ].flatMap((d) => [
        houseArt.pagePicture(d, null),
        houseArt.searchPicture(d, null),
        houseArt.flyerPicture(d, null),
        houseArt.outsidePicture(d, null),
        planPicture({ ...d, flipX: true, flipY: true }),
      ]),
  ],
  [
    '數字家紋',
    () =>
      crest.STYLES.flatMap((style) =>
        FOLDS.flatMap((fold) =>
          ['', '5', '0', '20181223', '9'.repeat(24)].flatMap((digits) => {
            const d = { ...crest.initialDoc(), style, fold, text: digits };
            const clip = crestArt.crestClip(d);
            return [
              crestArt.crestPicture(d),
              clip.frame(clip.duration * 0.4),
              crestArt.rulePicture(d),
              crestArt.routePicture(d),
              crestArt.quizPicture(d, true),
              crestArt.listPicture(d),
            ];
          }),
        ),
      ),
  ],
  [
    '數字家紋的外框',
    () =>
      crest.FRAMES.flatMap((frame) =>
        crest.CORES.map((core) => crestArt.crestPicture({ ...crest.initialDoc(), frame, core })),
      ),
  ],
  [
    '排序演出',
    () =>
      sortDoc.CUTS.flatMap((cut) =>
        sortDoc.PANELS.flatMap((p) => {
          const d = { ...sortDoc.initialDoc(), cut, panel: p };
          const s = sortArt.planShow(d);
          return [0, 0.2, 0.5, 0.8, 1].map((k) => sortArt.sortPicture(d, s, null, s.duration * k));
        }),
      ),
  ],
  [
    '角色名冊',
    () =>
      [
        roster.initialDoc(),
        { ...roster.initialDoc(), people: [] },
        { ...roster.initialDoc(), people: [roster.blankPc()], dark: true },
      ].flatMap((d) =>
        [
          rosterArt.tablePicture,
          rosterArt.heightPicture,
          rosterArt.rankPicture,
          rosterArt.bestPicture,
          rosterArt.radarPicture,
        ].map((f) => f(d, new Map())),
      ),
  ],
  [
    '魔法學院入學測驗',
    () =>
      school.PAPERS.flatMap((paper) => {
        const d = { ...school.initialDoc(), paper };
        const bare = { ...d, questions: [], houses: [school.newHouse()] };
        return [
          ...d.houses.map((_, i) => schoolArt.letterPicture(d, i, null)),
          schoolArt.letterPicture(d, 0, { name: '霧原澪', talents: [10, 50, 100] }),
          schoolArt.badgesPicture(d),
          schoolArt.quizPicture(d),
          schoolArt.scorePicture(d, [0.25, 0.25, 0.25, 0.25]),
          schoolArt.letterPicture(bare, 0, null),
          schoolArt.quizPicture(bare),
          schoolArt.scorePicture(bare, [1]),
        ];
      }),
  ],
  [
    '角色閃卡',
    () => [
      ...card.FRAMES.flatMap((frame) => {
        const d = { ...card.initialDoc(), frame };
        const bare = { ...d, name: '', sub: '', hp: '', flavor: '', moves: [], stars: 0 };
        return [
          cardArt.frontPicture(d, null),
          cardArt.backPicture(d),
          cardArt.frontPicture(bare as never, null),
        ];
      }),
      ...card.FOILS.flatMap((foil) =>
        [40, 250].flatMap((size) =>
          maskShapes({ foil, size, seed: 7 }).map((items) => ({
            width: 750,
            height: 1050,
            /* 不閃的時候沒有東西 */
            items: [{ type: 'path', d: 'M0 0' } as never, ...items],
          })),
        ),
      ),
    ],
  ],
  [
    '翻開的魔法書',
    () =>
      book.COVERS.flatMap((cover) =>
        book.SHOWS.flatMap((show) => {
          const d = { ...book.initialDoc(), cover, show };
          return [
            bookArt.flatPicture(d, null),
            {
              width: 500,
              height: 700,
              items: [...bookArt.coverShapes(d), ...bookArt.insideShapes(d)],
            },
          ];
        }),
      ),
  ],
  [
    '寶石的頭像',
    () =>
      gem.SCENES.flatMap((scene) =>
        gem.CUTS.flatMap((cut) =>
          [true, false].map((v) =>
            avatarPicture({ ...gem.initialDoc(), scene, cut, ring: v, label: v }),
          ),
        ),
      ),
  ],
  [
    '證件的裝飾條碼',
    () =>
      CODE_KINDS.flatMap((kind) =>
        CODE_EDGES.flatMap((edge) =>
          [8, 100].map((detail) =>
            codePicture({ ...initialCode(), kind, edge, detail, caption: 'No.{n}' }),
          ),
        ),
      ),
  ],
  [
    '房子的外觀',
    () =>
      BUILDINGS.flatMap((building) =>
        LIGHTS.map((light) => ({
          width: 1200,
          height: 800,
          items: buildingShapes({ building, light, wall: '#c9b79c', figure: true, seed: 3 }),
        })),
      ),
  ],
];
describe('畫出來的圖', () => {
  it.each(PICTURES)('%s：大小正常，沒有 NaN、Infinity、undefined', (_, make) => {
    for (const p of make()) {
      expect(p.width).toBeGreaterThan(10);
      expect(p.height).toBeGreaterThan(10);
      expect(p.items.length).toBeGreaterThan(0);
      const s = JSON.stringify(p, (k, v) => {
        if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${k} 是 ${v}`);
        return v;
      });
      expect(s).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});
