/** 2026-12-23 《Limbus Company》相關的五個新工具：規則、讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import * as fileArt from '@/tools/anomaly-file/art';
import * as anomaly from '@/tools/anomaly-file/model';
import { barWidths, inkOut, parseFacts, tidyCode } from '@/tools/anomaly-file/rules';
import * as branchArt from '@/tools/branch-map/art';
import * as branch from '@/tools/branch-map/model';
import { type MapNode, makeMap, reachable, tidyWalk } from '@/tools/branch-map/rules';
import * as clashArt from '@/tools/coin-clash/art';
import * as clash from '@/tools/coin-clash/model';
import {
  clashOdds,
  type Fighter,
  findClash,
  headsChance,
  percent,
  playClash,
  powerOf,
} from '@/tools/coin-clash/rules';
import { clashLog } from '@/tools/coin-clash/strings';
import * as sheetArt from '@/tools/limbus-sheet/art';
import * as sheet from '@/tools/limbus-sheet/model';
import { ccfoliaSinner, diceIn, palette } from '@/tools/limbus-sheet/strings';
import * as pagerArt from '@/tools/prescript-pager/art';
import * as pager from '@/tools/prescript-pager/model';
import {
  clipSeconds,
  GLYPH_SETS,
  GLYPHS,
  NOISE,
  scramble,
  shownAt,
  WAIT,
} from '@/tools/prescript-pager/rules';
import { drawOrder, MOODS } from '@/tools/prescript-pager/tables';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [pager, clash, anomaly, branch, sheet] as unknown as Model[];

/** 每一個欄位都換成別的型別 */
const spoil = (v: unknown, bad: unknown): unknown =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).map((k) => [k, bad]))
    : bad;
/** 每一層的陣列裡都換成壞東西 */
const spoilDeep = (v: unknown, bad: unknown): unknown => {
  if (Array.isArray(v)) return [...v.map((x) => spoilDeep(x, bad)), bad];
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoilDeep(x, bad)]));
  return bad;
};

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

describe('指令呼叫器', () => {
  const text = '於 3 分鐘內，向見到的第一個人道歉。\nOK?';
  it.each(GLYPH_SETS)('%s：亂碼和原文一樣長，全形、半形、換行的位置不變', (set) => {
    for (let tick = 0; tick < 12; tick++) {
      const s = Array.from(scramble(text, 0, tick, GLYPHS[set]));
      expect(s).toHaveLength(Array.from(text).length);
      Array.from(text).forEach((c, i) => {
        if (/\s/.test(c)) expect(s[i]).toBe(c);
        else expect(GLYPHS[set][c.codePointAt(0)! > 0x2e7f ? 0 : 1]).toContain(s[i]);
      });
    }
  });
  it('定下來的字不再變，全部定下來就是原文；同一刻的亂碼固定、不同刻會換', () => {
    expect(scramble(text, 5, 3, GLYPHS.ruin).startsWith(text.slice(0, 5))).toBe(true);
    expect(scramble(text, 99, 3, GLYPHS.ruin)).toBe(text);
    expect(scramble(text, 0, 3, GLYPHS.kana)).toBe(scramble(text, 0, 3, GLYPHS.kana));
    expect(scramble(text, 0, 3, GLYPHS.kana)).not.toBe(scramble(text, 0, 4, GLYPHS.kana));
  });
  it('時間表：先等、全是亂碼、一個一個定下來、最後停住', () => {
    expect(shownAt(0, 2, 10)).toBeNull();
    expect(shownAt(WAIT, 2, 10)).toBe(0);
    expect(shownAt(WAIT + NOISE + 1, 2, 10)).toBe(5);
    expect(shownAt(clipSeconds(2), 2, 10)).toBe(10);
  });
  it.each(MOODS)('抽指令（%s）：號碼一樣就一樣，抽得出很多種，格子都填滿', (mood) => {
    const all = Array.from({ length: 200 }, (_, i) => drawOrder(mood, i));
    expect(drawOrder(mood, 7)).toBe(all[7]);
    expect(new Set(all).size).toBeGreaterThan(80);
    for (const t of all) {
      expect(t.length).toBeLessThanOrEqual(120);
      expect(t).not.toMatch(/[{}]|undefined/);
    }
  });
});

describe('硬幣拼點', () => {
  const f = (p: Partial<Fighter>): Fighter => ({
    base: 4,
    op: '+',
    coin: 4,
    coins: 3,
    sanity: 0,
    bonus: 0,
    ...p,
  });
  it('正面的機率是 50＋理智，最低 5%、最高 95%', () => {
    expect([-80, -45, 0, 20, 45, 80].map(headsChance)).toEqual([0.05, 0.05, 0.5, 0.7, 0.95, 0.95]);
  });
  it('威力：加、減、乘；不會變成負的；拼點加成只在拼點時算', () => {
    expect(powerOf(f({ base: 3, coin: 5, bonus: 2 }), 2)).toBe(15);
    expect(powerOf(f({ base: 3, coin: 5, bonus: 2 }), 2, false)).toBe(13);
    expect(powerOf(f({ base: 10, op: '-', coin: 6 }), 3)).toBe(0);
    expect(powerOf(f({ base: 3, op: '×', coin: 1.5 }), 2)).toBe(6);
  });
  it('一枚對一枚：和手算的一樣', () => {
    /* 甲 4 或 8，乙 6 或 7：甲正面就贏、反面就輸，沒有平手 */
    const o = clashOdds(f({ coins: 1, sanity: 20 }), f({ base: 6, coin: 1, coins: 1 }));
    expect(o.a).toBeCloseTo(0.7, 12);
    expect(o.rounds).toBeCloseTo(1, 12);
    expect(o.leftA).toEqual([0, expect.closeTo(0.7, 12)]);
    /* 平均傷害：剩一枚，正面 8、反面 4 */
    expect(o.damageA).toBeCloseTo(0.7 * 8 + 0.3 * 4, 12);
  });
  it('兩邊一樣就是一半一半；左右對調結果對調；加起來是 1', () => {
    const [a, b] = [f({ sanity: 15, coins: 4 }), f({ base: 7, coin: 3, coins: 2 })];
    const same = clashOdds(a, a);
    expect(same.a).toBeCloseTo(0.5, 12);
    const [x, y] = [clashOdds(a, b), clashOdds(b, a)];
    expect(x.a).toBeCloseTo(y.b, 12);
    expect(x.damageA).toBeCloseTo(y.damageB, 10);
    expect(x.a + x.b + x.stuck).toBeCloseTo(1, 12);
    expect(x.leftA.reduce((s, v) => s + v, 0)).toBeCloseTo(x.a, 12);
  });
  it('怎麼丟都平手：說分不出來，不會一直算', () => {
    const z = f({ base: 5, coin: 0 });
    expect(clashOdds(z, z)).toMatchObject({ a: 0, b: 0, stuck: 1, rounds: null });
    expect(playClash(z, z, 1).winner).toBeNull();
  });
  it('算出來的勝率、回合數和真的丟兩萬次差不多', () => {
    const [a, b] = [
      f({ coins: 4, sanity: 20, bonus: 1 }),
      f({ base: 12, op: '-', coin: 2, coins: 3, sanity: -10 }),
    ];
    const o = clashOdds(a, b);
    const n = 20_000;
    let [win, rounds, hurt] = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const c = playClash(a, b, i);
      rounds += c.rounds.length;
      if (c.winner === 'a') {
        win++;
        hurt += c.hits.reduce((s, v) => s + v, 0);
      }
    }
    /* 標準差最多 0.0036，留 4 倍 */
    expect(Math.abs(win / n - o.a)).toBeLessThan(0.015);
    expect(Math.abs(rounds / n - o.rounds!)).toBeLessThan(0.06);
    expect(Math.abs(hurt / win - o.damageA) / o.damageA).toBeLessThan(0.03);
  });
  it('指定哪邊贏就找得到；同一個號碼永遠一樣；輸的那邊一枚不剩', () => {
    const [a, b] = [f({}), f({ base: 6 })];
    for (let i = 1; i < 20; i++) {
      const c = findClash(a, b, i, 'a');
      expect(c.winner).toBe('a');
      expect(c.left.b).toBe(0);
      expect(c.hits).toHaveLength(c.left.a);
      expect(findClash(a, b, i, 'a')).toEqual(c);
    }
  });
  it('百分比不會把「幾乎」寫成 0% 或 100%', () => {
    expect([0, 0.0001, 0.5, 0.73456, 0.99999, 1].map(percent)).toEqual([
      '0%',
      '<0.1%',
      '50%',
      '73.5%',
      '>99.9%',
      '100%',
    ]);
  });
  it('文字紀錄一回合一行', () => {
    const d = clash.initialDoc();
    const c = playClash(d.a, d.b, d.seed);
    expect(clashLog(d, c).split('\n').length).toBeGreaterThanOrEqual(c.rounds.length);
  });
  it('讀技能卡存的技能：被動不算、減的硬幣、壞掉的存檔', () => {
    const skill = { kind: 'attack', name: '斬', basePower: 4, coinPower: -2, coins: 3 };
    const saved = {
      state: {
        data: { cards: [{ name: '甲\n乙', skills: [skill, { ...skill, kind: 'passive' }] }] },
      },
    };
    expect(clash.readSkillCards(JSON.stringify(saved))).toEqual([
      { card: '甲', name: '斬', base: 4, op: '-', coin: 2, coins: 3 },
    ]);
    for (const bad of [null, '', '{', '[]', '{"state":{"data":{"cards":3}}}'])
      expect(clash.readSkillCards(bad)).toEqual([]);
  });
});

describe('收容檔案', () => {
  it('授權碼：大小寫、全形、空白、連字號都不計較', () => {
    expect(tidyCode(' ａb-12 ３')).toBe('AB123');
    expect(tidyCode('回 家')).toBe('回家');
  });
  it('永遠塗黑的字：玩家看到一樣長的黑條，主持人看得到', () => {
    expect(inkOut('他叫||王小明||。', false)).toBe('他叫███。');
    expect(inkOut('他叫||王小明||。', true)).toBe('他叫王小明。');
  });
  it('黑條看得出長短、不超過上限；基本資料的寫法', () => {
    expect(barWidths('字'.repeat(10), 30)).toHaveLength(1);
    expect(barWidths('字'.repeat(900), 30)).toHaveLength(6);
    expect(parseFacts('高度：2 公尺\n\n沒有標籤')).toEqual([
      { label: '高度', value: '2 公尺' },
      { label: '', value: '沒有標籤' },
    ]);
  });
  it('授權碼空的、重複的會提醒', () => {
    const d = anomaly.initialDoc();
    expect(d.stages.map((_, i) => anomaly.codeProblem(d, i))).toEqual(d.stages.map(() => null));
    d.stages[0]!.code = '';
    d.stages[2]!.code = d.stages[1]!.code.toLowerCase();
    expect(anomaly.codeProblem(d, 0)).toBeTruthy();
    expect(anomaly.codeProblem(d, 2)).toBeTruthy();
  });
});

describe('分岔路線圖', () => {
  const weights = { battle: 45, elite: 8, event: 22, shop: 5, rest: 12, treasure: 8 };
  const specs = [2, 7, 15].flatMap((layers) =>
    [2, 4, 6].flatMap((lanes) =>
      [1, 3, 8].flatMap((paths) =>
        [1, 2, 3, 4].map((seed) => ({
          layers,
          lanes,
          paths: Math.min(paths, 8),
          weights,
          restBefore: seed % 2 === 0,
          seed,
        })),
      ),
    ),
  );
  it('每一種大小：一層接一層、從起點每一格都走得到、每一格都走得到頭目', () => {
    for (const s of specs) {
      const nodes = makeMap(s);
      const by = new Map(nodes.map((n) => [n.id, n]));
      const boss = nodes.find((n) => n.kind === 'boss')!;
      const start = nodes.find((n) => n.kind === 'start')!;
      expect(boss.layer).toBe(s.layers + 1);
      expect(reachable(nodes, start.id).size).toBe(nodes.length - 1);
      for (const n of nodes) {
        if (n !== boss) expect(n.next.length).toBeGreaterThan(0);
        for (const id of n.next) expect(by.get(id)!.layer).toBe(n.layer + 1);
        if (n.layer === s.layers && s.restBefore) expect(n.kind).toBe('rest');
      }
    }
  });
  it('路線不會交叉', () => {
    for (const s of specs) {
      const nodes = makeMap(s);
      const by = new Map(nodes.map((n) => [n.id, n]));
      for (let l = 1; l < s.layers; l++) {
        const lines = nodes
          .filter((n) => n.layer === l)
          .flatMap((n) => n.next.map((id) => [n.lane, by.get(id)!.lane] as const));
        for (const [a, b] of lines)
          for (const [c, d] of lines) expect((a - c) * (b - d)).toBeGreaterThanOrEqual(0);
      }
    }
  });
  it('編號一樣圖就一樣；比例是 0 的不會出現', () => {
    expect(makeMap(specs[20]!)).toEqual(makeMap(specs[20]!));
    const only = { ...specs.at(-1)!, weights: { ...weights, elite: 0, shop: 0 } };
    expect(makeMap(only).map((n) => n.kind)).not.toContain('elite');
    expect(makeMap(only).map((n) => n.kind)).not.toContain('shop');
  });
  it('走過的路接不起來時，留下接得起來的那一段', () => {
    const nodes: MapNode[] = makeMap(specs[20]!);
    const start = nodes[0]!;
    const a = start.next[0]!;
    expect(tidyWalk(nodes, [start.id, a, '不存在'])).toEqual([start.id, a]);
    expect(tidyWalk(nodes, ['亂寫'])).toEqual([start.id]);
  });
  it('文字清單寫到每一格的內容', () => {
    const d = branch.initialDoc();
    const spots = branch.spotsOf(d);
    const list = branch.listText(d, spots);
    for (const s of spots) if (s.text) expect(list).toContain(s.text);
  });
});

describe('LimbusTRPG 角色卡', () => {
  it('找出文字裡的骰子', () => {
    expect(diceIn('威力 4＋2d6，再擲 1D4；Ｄ８ 也算，2d6-1、19-1d9')).toEqual([
      '4+2d6',
      '1d4',
      '1d8',
      '2d6-1',
      '19-1d9',
    ]);
    expect(diceIn('沒有骰子，HP 30')).toEqual([]);
  });
  it('CCFOLIA 棋子：格式、狀態、指令', () => {
    const d = sheet.initialDoc();
    const c = d.chars[0]!;
    const piece = JSON.parse(ccfoliaSinner(c, d));
    expect(piece.kind).toBe('character');
    expect(piece.data.status).toEqual([
      { label: 'HP', value: c.hp, max: c.hp },
      { label: 'SAN', value: c.san, max: c.san },
    ]);
    expect(piece.data.commands).toBe(palette(c, d.withText));
    expect(piece.data.commands.split('\n')[0]).toContain('【速度】');
    for (const t of c.tactics.filter((v) => v.effect.trim()))
      expect(piece.data.commands).toContain(t.name.trim());
    expect(
      palette(c, false)
        .split('\n')
        .every((l) => /\dd\d/.test(l)),
    ).toBe(true);
  });
});

const LONG = '很長的字'.repeat(40);
const PICTURES: [string, () => Picture[]][] = [
  [
    'prescript-pager',
    () =>
      pager.BODIES.flatMap((body) =>
        GLYPH_SETS.flatMap((glyphs) => {
          const d = { ...pager.initialDoc(), body, glyphs };
          const clip = pagerArt.pagerClip(d, d.orders[0]!.text);
          return [
            pagerArt.pagerPicture(d, LONG.slice(0, 120), { shown: 9, tick: 3, lit: true }),
            pagerArt.pagerPicture(d, '', { shown: null, tick: 0, lit: false }),
            clip.frame(0),
            clip.frame(clip.duration / 2),
            pagerArt.listPicture(d),
          ];
        }),
      ),
  ],
  [
    'coin-clash',
    () =>
      [1, 5].flatMap((seed) =>
        [1, 10].flatMap((coins) => {
          const doc = clash.initialDoc();
          const d = { ...doc, a: { ...doc.a, coins, name: LONG.slice(0, 20) }, seed };
          const show = clashArt.schedule(playClash(d.a, d.b, seed), true);
          return [
            ...Array.from({ length: 60 }, (_, i) =>
              clashArt.clashPicture(d, show, new Map(), (show.duration * i) / 59),
            ),
            clashArt.oddsPicture(d, clashOdds(d.a, d.b)),
          ];
        }),
      ),
  ],
  [
    'anomaly-file',
    () =>
      anomaly.LOOKS.flatMap((look) =>
        anomaly.TIERS.flatMap((tier) => {
          const doc = anomaly.initialDoc();
          const d = { ...doc, look, tier, titles: tier !== '1' };
          d.parts.push({ id: 'long', title: '', text: LONG, stage: 2 });
          return [
            ...[0, 1, 2, 3, 'all' as const].map((s) => fileArt.filePicture(d, s, new Map())),
            fileArt.filePicture({ ...d, parts: [], facts: '' }, 0, new Map()),
          ];
        }),
      ),
  ],
  [
    'branch-map',
    () =>
      branch.LOOKS.flatMap((look) =>
        branch.FOGS.flatMap((fog) =>
          [true, false].flatMap((upright) =>
            [2, 15].flatMap((layers) => {
              const d = { ...branch.initialDoc(), look, fog, upright, layers, lanes: 6 };
              const spots = branch.spotsOf(d);
              const walk = branch.walkOf(d, spots);
              return [true, false].map((host) => branchArt.mapPicture(d, spots, { walk, host }));
            }),
          ),
        ),
      ),
  ],
  [
    'limbus-sheet',
    () =>
      (['dark', 'paper'] as const).flatMap((look) => {
        const d = { ...sheet.initialDoc(), look };
        const full = {
          ...d.chars[0]!,
          tactics: Array.from({ length: 12 }, (_, i) => ({
            ...sheet.newTactic(String(i)),
            name: LONG.slice(0, 30),
            effect: LONG,
          })),
          egos: sheet.EGO_TIERS.map((tier) => ({ ...sheet.newEgo(), tier, effect: LONG })),
        };
        return [d.chars[0]!, sheet.newSinner(), full].flatMap((c) => [
          sheetArt.frontPicture(d, c, new Map()),
          sheetArt.backPicture(d, c),
        ]);
      }),
  ],
];
describe('畫出來的圖', () => {
  it.each(PICTURES)('%s：大小正常，沒有 NaN、Infinity、undefined', (_, make) => {
    for (const p of make()) {
      expect(p.width).toBeGreaterThan(10);
      expect(p.height).toBeGreaterThan(10);
      expect(p.items.length).toBeGreaterThan(0);
      /* JSON 會把 NaN、Infinity 變成 null；路徑裡的會是字 */
      const s = JSON.stringify(p, (k, v) => {
        if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${k} 是 ${v}`);
        return v;
      });
      expect(s).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});
