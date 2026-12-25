/** 2026-12-23 魔法少女題材第二批的六個工具：讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN、各自的規則 */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import { METALS } from '@/core/vector/charms';
import { HAIRS } from '@/core/vector/heroine';
import { ITEM_FRAMES, ITEM_KINDS, ITEM_WINGS } from '@/core/vector/magicItems';
import * as finisher from '@/tools/henshin/finisher/model';
import {
  charged,
  fadeAt,
  fired,
  flashAt,
  opened,
  PHASE,
  shakeAt,
} from '@/tools/henshin/finisher/timeline';
import * as loopArt from '@/tools/loop-timeline/art';
import * as loop from '@/tools/loop-timeline/model';
import { HIDDEN, loopText } from '@/tools/loop-timeline/strings';
import * as outfitArt from '@/tools/magic-outfit/art';
import * as outfit from '@/tools/magic-outfit/model';
import * as wandArt from '@/tools/magic-wand/art';
import * as wand from '@/tools/magic-wand/model';
import { wandText } from '@/tools/magic-wand/strings';
import * as toyArt from '@/tools/magic-wand/toy-box/art';
import * as toy from '@/tools/magic-wand/toy-box/model';
import { toyText } from '@/tools/magic-wand/toy-box/strings';
import * as mascotArt from '@/tools/mascot-maker/art';
import * as mascot from '@/tools/mascot-maker/model';
import { ccfoliaMascot, withEnding } from '@/tools/mascot-maker/strings';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [finisher, loop, mascot, outfit, toy, wand] as unknown as Model[];
const spoil = (v: unknown, bad: unknown): unknown => {
  if (Array.isArray(v)) return [...v.map((x) => spoil(x, bad)), bad];
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoil(x, bad)]));
  return bad;
};
describe.each(MODELS.map((m) => [m.TOOL_ID, m] as const))('%s 的內容', (_, m) => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }, [null, 3, 'x', {}]])(
    '壞資料 %j 也整理成可以用的',
    (bad) => {
      const first = m.initialDoc() as object;
      const flat = Object.fromEntries(Object.keys(first).map((k) => [k, bad]));
      for (const raw of [flat, spoil(first, bad), bad]) {
        const d = m.normalize(raw);
        expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
        expect(Object.keys(d as object).sort()).toEqual(Object.keys(first).sort());
      }
    },
  );
});

/** 每個選項都輪到一次：第 i 份用每一欄的第 i 個（用完從頭） */
function sweep<T extends object>(base: T, lists: { [K in keyof T]?: readonly T[K][] }): T[] {
  const keys = Object.keys(lists) as (keyof T)[];
  const most = Math.max(...keys.map((k) => lists[k]!.length));
  return Array.from({ length: most }, (_, i) => ({
    ...base,
    ...Object.fromEntries(keys.map((k) => [k, lists[k]![i % lists[k]!.length]])),
  }));
}
const mascots = () =>
  mascot.BODIES.flatMap((body) =>
    sweep(
      { ...mascot.initialDoc(), body },
      {
        ears: mascot.EARS,
        tail: mascot.TAILS,
        wings: mascot.WINGS,
        eyes: mascot.EYES,
        pattern: mascot.PATTERNS,
        wear: mascot.WEARS,
        hat: mascot.HATS,
        mark: mascot.MARKS,
        outline: [true, false],
      },
    ),
  );
const outfits = () =>
  sweep(outfit.initialDoc(), {
    hair: HAIRS,
    collar: outfit.COLLARS,
    sleeve: outfit.SLEEVES,
    top: outfit.TOPS,
    bottom: outfit.BOTTOMS,
    legs: outfit.LEGS,
    gloves: outfit.GLOVES,
    back: outfit.BACKS,
    head: outfit.HEADS,
    aside: [true, false],
  });
/** 一輪一輪塞到滿 */
const busyLoops = (): loop.LoopDoc => ({
  ...loop.initialDoc(),
  stages: Array.from({ length: loop.MAX_STAGES }, (_, i) => `第 ${i + 1} 天的早上`).join('\n'),
  loops: Array.from({ length: loop.MAX_LOOPS }, (_, i) => ({
    ...loop.newLoop(loop.MAX_STAGES),
    from: i % 3,
    fork: 4,
    result: loop.RESULTS[i % loop.RESULTS.length]!,
    ending: '這一輪結束的那句話很長很長，長到一定要換行才放得下',
    keeps: '所有人',
    events: Array.from({ length: loop.MAX_EVENTS }, (_, k) => ({
      at: k % loop.MAX_STAGES,
      text: `第 ${k + 1} 件很長的事情，長到要換行`,
      secret: k % 2 === 0,
    })),
  })),
});
const NO_PICS = { item: null, hero: null };
const FAKE = { source: {} as CanvasImageSource, width: 300, height: 500 };
const PICTURES: [string, () => Picture[]][] = [
  [
    'magic-wand',
    () =>
      ITEM_KINDS.flatMap((kind) =>
        ITEM_FRAMES.flatMap((frame) =>
          ITEM_WINGS.flatMap((wings, i) =>
            [true, false].map((lit) =>
              wandArt.itemPicture({
                ...wand.initialDoc(),
                kind,
                frame,
                wings,
                lit,
                crown: lit,
                ribbon: !lit,
                metal: METALS[i]!,
              }),
            ),
          ),
        ),
      ).concat(
        [true, false].flatMap((dark) => [
          wandArt.cardPicture({ ...wand.initialDoc(), dark }),
          wandArt.cardPicture({
            ...wand.initialDoc(),
            dark,
            name: '',
            owner: '',
            phrase: '',
            notes: [],
          }),
        ]),
        wandArt.setPicture(wand.initialDoc()),
      ),
  ],
  [
    'mascot-maker',
    () =>
      mascots()
        .map((d) => mascotArt.onePicture(d))
        .concat(
          mascot.FACES.flatMap((f) =>
            mascot.EYES.map((eyes) => mascotArt.onePicture({ ...mascot.initialDoc(), eyes }, f)),
          ),
          mascotArt.sheetPicture(mascot.initialDoc()),
        ),
  ],
  [
    'magic-outfit',
    () =>
      outfits()
        .flatMap((d) => [
          outfitArt.sidePicture(d, false),
          outfitArt.sidePicture(d, true),
          outfitArt.sheetPicture(d),
        ])
        .concat(
          outfitArt.teamPicture(outfit.initialDoc()),
          outfitArt.sheetPicture({ ...outfit.initialDoc(), title: '', name: '', notes: [] }),
        ),
  ],
  [
    'loop-timeline',
    () =>
      loop.STYLES.flatMap((style) =>
        [
          loop.initialDoc(),
          busyLoops(),
          { ...loop.initialDoc(), title: '', stages: '', loops: [loop.newLoop(2)] },
        ].flatMap((d) => [
          loopArt.linesPicture({ ...d, style }),
          loopArt.clockPicture({ ...d, style }, true),
        ]),
      ),
  ],
  [
    'toy-box',
    () => [
      ...toy.FORMS.flatMap((form) =>
        sweep(
          { ...toy.initialDoc(), form },
          {
            kind: ITEM_KINDS,
            frame: ITEM_FRAMES,
            wings: ITEM_WINGS,
            hero: toy.HEROES,
            source: toy.SOURCES,
            empty: [false, true],
          },
        ).flatMap((d) => [
          toyArt.frontPicture(d, NO_PICS),
          toyArt.frontPicture(d, { item: FAKE, hero: FAKE }),
          toyArt.backPicture(d, NO_PICS),
        ]),
      ),
      ...(() => {
        const blank = Object.fromEntries(
          Object.entries(toy.initialDoc()).map(([k, v]) => [
            k,
            typeof v === 'string' && !v.startsWith('#') ? '' : v,
          ]),
        );
        const d = { ...toy.normalize(blank) };
        return [toyArt.frontPicture(d, NO_PICS), toyArt.backPicture(d, NO_PICS)];
      })(),
    ],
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

describe('finisher 的流程', () => {
  it('第一格什麼都還沒有，最後一格全部淡掉（疊在場景上不會留一塊）', () => {
    expect(opened(0, 0)).toBe(0);
    expect(charged(0)).toBe(0);
    expect(fired(0)).toBe(0);
    expect(flashAt(0)).toBe(0);
    expect(fadeAt(0)).toBe(1);
    expect(fadeAt(1)).toBe(0);
  });
  it('集氣一路變強，發射的瞬間換成攻擊；攻擊在淡出前收掉', () => {
    let last = 0;
    for (let u = PHASE.charge; u < PHASE.fire; u += 0.01) {
      expect(charged(u)).toBeGreaterThanOrEqual(last);
      expect(fired(u)).toBe(0);
      last = charged(u);
    }
    expect(charged(PHASE.fire)).toBe(0);
    expect(fired(0.65)).toBeCloseTo(1, 5);
    expect(fired(PHASE.fade)).toBeCloseTo(0, 5);
  });
  it('強度、閃白、震動都在 0～1 之間', () => {
    for (let i = 0; i <= 200; i++)
      for (const f of [charged, fired, flashAt, shakeAt, fadeAt]) {
        expect(f(i / 200)).toBeGreaterThanOrEqual(0);
        expect(f(i / 200)).toBeLessThanOrEqual(1);
      }
  });
});

describe('mascot-maker', () => {
  it('語尾加在標點前面；本來就有的不重複；沒有標點就補句號', () => {
    expect(withEnding('簽約吧！', '莫')).toBe('簽約吧莫！');
    expect(withEnding('真的嗎？！', '莫')).toBe('真的嗎莫？！');
    expect(withEnding('簽約莫！', '莫')).toBe('簽約莫！');
    expect(withEnding('簽約', '莫')).toBe('簽約莫。');
    expect(withEnding('簽約！', '')).toBe('簽約！');
    expect(withEnding('  ', '莫')).toBe('');
  });
  it('棋子的資料：台詞加了語尾、列出九種差分', () => {
    const token = JSON.parse(ccfoliaMascot(mascot.initialDoc()));
    expect(token.kind).toBe('character');
    expect(token.data.commands).toContain('和我簽下契約吧莫！');
    expect(token.data.memo.match(/@/g)).toHaveLength(9);
  });
  it('隨機來一隻：同一個種子一樣，名字與台詞不動', () => {
    const [a, b] = [mascot.initialDoc(), mascot.initialDoc()];
    mascot.shuffle(a);
    mascot.shuffle(b);
    expect(a).toEqual(b);
    expect([a.name, a.lines]).toEqual([mascot.initialDoc().name, mascot.initialDoc().lines]);
    expect(mascot.normalize(a)).toEqual(a);
  });
});

describe('magic-wand', () => {
  it('隨機配一個：種類與文字不動', () => {
    const d = { ...wand.initialDoc(), kind: 'mirror' as const };
    wand.shuffle(d);
    expect([d.kind, d.name, d.notes]).toEqual(['mirror', wand.initialDoc().name, d.notes]);
    expect(wand.normalize(d)).toEqual(d);
  });
  it('文字版：空的不寫', () => {
    const d = wand.initialDoc();
    expect(wandText(d)).toContain('用法：');
    expect(wandText({ ...d, phrase: '', notes: [{ label: '用法', text: ' ' }] })).toBe(
      `【${d.name}】持有者：${d.owner}`,
    );
  });
});

describe('magic-outfit', () => {
  it('正面和背面是不同的圖；撥開長髮只影響背面', () => {
    const d = { ...outfit.initialDoc(), hair: 'long' as const };
    expect(outfitArt.sidePicture(d, true)).not.toEqual(outfitArt.sidePicture(d, false));
    const down = { ...d, aside: false };
    expect(outfitArt.sidePicture(down, false)).toEqual(outfitArt.sidePicture(d, false));
    expect(outfitArt.sidePicture(down, true)).not.toEqual(outfitArt.sidePicture(d, true));
  });
  it('現成的配色認得出來，改掉一個顏色就是自訂', () => {
    for (const [name, c] of outfit.PALETTES) expect(outfit.paletteOf(c)).toBe(name);
    expect(outfit.paletteOf({ ...outfit.PALETTES[0]![1], main: '#010203' })).toBe('custom');
  });
  it('隊伍配色有五組不同的主色', () => {
    const team = JSON.stringify(outfitArt.teamPicture(outfit.initialDoc()));
    for (const [, c] of outfit.PALETTES.slice(0, 5)) expect(team).toContain(c.main);
  });
});

describe('loop-timeline', () => {
  const words = (p: Picture) => JSON.stringify(p);
  it('階段：空行不算、最多 10 個、不到兩個會補', () => {
    expect(loop.stagesOf({ stages: '\n 甲 \n\n乙\n' })).toEqual(['甲', '乙']);
    expect(loop.stagesOf({ stages: '' })).toEqual(['開始', '結束']);
    expect(loop.stagesOf({ stages: '甲' })).toEqual(['甲', '結束']);
    expect(loop.stagesOf({ stages: '甲\n'.repeat(30) })).toHaveLength(loop.MAX_STAGES);
  });
  it('階段變少時收回最後一個；岔開的地方不在這一輪就不標；事件照時間排', () => {
    const l: loop.Loop = {
      ...loop.newLoop(6),
      from: 1,
      to: 5,
      fork: 4,
      events: [
        { at: 5, text: '乙', secret: false },
        { at: 0, text: '甲', secret: false },
      ],
    };
    const f = loop.fitted(l, 3);
    expect([f.from, f.to, f.fork]).toEqual([1, 2, -1]);
    expect(f.events.map((e) => [e.at, e.text])).toEqual([
      [1, '甲'],
      [2, '乙'],
    ]);
    expect(l.events[0]!.at).toBe(5);
    expect(loop.fitted({ ...l, fork: 2 }, 3).fork).toBe(2);
  });
  it('照上一輪再來：事件照抄、結局清掉，改新的不會動到舊的', () => {
    const old = loop.initialDoc().loops[1]!;
    const next = loop.repeatLoop(old);
    expect(next.events).toEqual(old.events);
    expect([next.ending, next.result, next.fork, next.name]).toEqual(['', 'now', -1, '']);
    next.events[0]!.text = '不一樣了';
    expect(old.events[0]!.text).not.toBe('不一樣了');
  });
  it('玩家版的圖和文字都找不到秘密的事件；主持人版都有', () => {
    const d = loop.initialDoc();
    const secrets = d.loops.flatMap((l) => l.events).filter((e) => e.secret);
    expect(secrets.length).toBeGreaterThan(0);
    for (const { text } of secrets) {
      for (const make of [loopArt.linesPicture, loopArt.clockPicture]) {
        expect(words(make(d, false))).toContain(text);
        expect(words(make(d, true))).not.toContain(text);
        expect(words(make(d, true))).toContain(HIDDEN);
      }
      expect(loopText(d)).toContain(text);
      expect(loopText({ ...d, player: true })).not.toContain(text);
    }
  });
  it('誰還記得、結局、岔開都寫在圖上', () => {
    const s = words(loopArt.linesPicture(loop.initialDoc()));
    for (const w of ['記得', '岔開', '全滅', '壞結局', '重來', '進行中']) expect(s).toContain(w);
  });
});

describe('toy-box', () => {
  const words = (p: Picture) => JSON.stringify(p);
  it('空的盒子裡沒有道具，其他一樣；背面不受影響', () => {
    const d = toy.initialDoc();
    const [full, empty] = [false, true].map((v) => toyArt.frontPicture(d, NO_PICS, v));
    expect(words(empty!).length).toBeLessThan(words(full!).length);
    expect(words(empty!)).toContain(d.slogan);
    expect(toyArt.backPicture({ ...d, empty: true }, NO_PICS)).toEqual(
      toyArt.backPicture(d, NO_PICS),
    );
  });
  it('背面寫著玩法與注意事項，超過的不放', () => {
    const d = { ...toy.initialDoc(), steps: '一\n二\n\n三\n四\n五', warns: '甲\n乙' };
    expect(toy.linesOf(d.steps, 4)).toEqual(['一', '二', '三', '四']);
    const s = words(toyArt.backPicture(d, NO_PICS));
    for (const w of ['"一"', '"四"', '"甲"', '"乙"']) expect(s).toContain(w);
    expect(s).not.toContain('"五"');
  });
  it('字填到最長，背面也不會超出盒子', () => {
    const long = (n: number, each: number) =>
      Array.from({ length: n }, () => '很'.repeat(each)).join('\n');
    const d = toy.normalize({
      ...toy.initialDoc(),
      steps: long(4, 39),
      warns: long(5, 39),
      contents: '物'.repeat(60),
    });
    const bottoms = toyArt
      .backPicture({ ...d, form: 'card' }, NO_PICS)
      .items.flatMap((s) => (s.type === 'group' ? s.items : []))
      .flatMap((s) => (s.type === 'text' && s.text.startsWith('很') ? [s.y + s.size / 2] : []));
    expect(bottoms.length).toBeGreaterThan(8);
    expect(Math.max(...bottoms)).toBeLessThan(1340);
  });
  it('文字版有品名、玩法、注意事項', () => {
    const s = toyText(toy.initialDoc());
    for (const w of ['流星權杖', '1. ', '注意事項', '內容物：', '售價：']) expect(s).toContain(w);
    expect(s).not.toMatch(/\n\n\n/);
  });
});
