/** Q 版貼圖：每一種零件都畫得出來、讀回來一樣、壞資料不會壞、動畫接得起來 */
import { describe, expect, it } from 'vitest';
import { CHARACTERS, PALETTES } from '@/core/chibi/cast';
import {
  CAPTION_STYLES,
  FACE_KEYS,
  HAIR_KEYS,
  makeCaption,
  makeLook,
  makeMood,
  makeProp,
  type RollId,
  rollCharacter,
  sampleCharacter,
  WEAR_KEYS,
} from '@/core/chibi/character';
import { clipSeconds, MOTIONS, pulse, STILL } from '@/core/chibi/motion';
import * as P from '@/core/chibi/parts';
import { type Picture, pictureSvg, type Shape } from '@/core/vector';
import { cardClip, cardPicture, sheetPicture } from '@/tools/chibi-sticker/art';
import {
  type Card,
  type ChibiDoc,
  initialDoc,
  MAX_CARDS,
  MAX_PROPS,
  makeCard,
  normalize,
  SCENES,
} from '@/tools/chibi-sticker/model';
import { cardNames } from '@/tools/chibi-sticker/pack';
import { STARTERS, TEMPLATES } from '@/tools/chibi-sticker/presets';

const base = initialDoc();
const who = { look: makeLook(), colors: base.colors };
const plain: Card = makeCard({ name: '', mood: {}, frame: 'full' }, 'a');
const svg = (
  card: Card = plain,
  w: Pick<ChibiDoc, 'look' | 'colors'> = who,
  style = base.style,
): string => pictureSvg(cardPicture(w, card, style));
const ok = (text: string): void => expect(text).not.toMatch(/NaN|undefined|Infinity/);
/** 每一個都畫得出來、互不相同 */
const distinct = (list: readonly string[]): void => {
  for (const s of list) ok(s);
  expect(new Set(list).size).toBe(list.length);
};

describe('零件', () => {
  for (const k of P.PART_KEYS)
    it(`${k}：每一種都畫得出來，而且互不相同`, () =>
      distinct(
        (P.LISTS[k] as readonly string[]).map((v) =>
          svg(plain, { ...who, look: { ...makeLook(), [k]: v } as P.Look }),
        ),
      ));
  it('臉上的特徵、配色', () => {
    distinct([
      svg(),
      ...P.DETAILS.map((v) => svg(plain, { ...who, look: makeLook({ details: [v] }) })),
    ]);
    distinct(Object.values(PALETTES).map((p) => svg(plain, { ...who, colors: p.colors })));
  });
  it('表情、手勢、小東西', () => {
    const mood = (over: Partial<P.Mood>) => svg({ ...plain, mood: makeMood(over) });
    distinct(P.EYES.map((v) => mood({ eyeL: v, eyeR: v })));
    distinct([
      ...P.EYES.slice(1).map((v) => mood({ eyeL: v })),
      ...P.EYES.slice(1).map((v) => mood({ eyeR: v })),
    ]);
    distinct(P.MOUTHS.map((v) => mood({ mouth: v })));
    distinct(P.BROWS.map((v) => mood({ brow: v })));
    distinct(P.BLUSHES.map((v) => mood({ blush: v })));
    distinct([mood({}), ...P.MARKS.map((v) => mood({ marks: [v] }))]);
    distinct(P.POSES.map((pose) => svg({ ...plain, pose })));
    distinct([svg({ ...plain, pose: 'wave' }), svg({ ...plain, pose: 'wave', flip: true })]);
    distinct([svg(), ...P.PROPS.map((k) => svg({ ...plain, props: [makeProp(k, { id: 'p' })] }))]);
  });
  it('台詞的樣式、直書、換行；空的不畫', () => {
    const say = (over: object) =>
      svg({ ...plain, caption: makeCaption({ text: '大成功\n好耶', ...over }) });
    distinct([svg(), ...CAPTION_STYLES.map((style) => say({ style })), say({ vertical: true })]);
    expect(svg({ ...plain, caption: makeCaption({ text: ' \n ' }) })).toBe(svg());
  });
  it('每一種底、整組的圖', () => {
    distinct(SCENES.map((scene) => svg(plain, who, { ...base.style, scene })));
    for (const n of [1, 4, 9, 16, MAX_CARDS]) {
      const pic = sheetPicture({
        ...base,
        cards: Array.from({ length: n }, (_, i) => ({ ...plain, id: `${i}` })),
      });
      ok(pictureSvg(pic));
      expect(pic.items).toHaveLength(n);
      const cells = pic.items.map((s) => s as Extract<Shape, { type: 'group' }>);
      for (const c of cells) {
        expect((c.x ?? 0) + 320).toBeLessThanOrEqual(pic.width);
        expect((c.y ?? 0) + 320).toBeLessThanOrEqual(pic.height);
      }
    }
  });
});

const flat = (items: readonly Shape[], k = 1): { s: Shape; k: number }[] =>
  items.flatMap((s) => (s.type === 'group' ? flat(s.items, k * (s.scale ?? 1)) : [{ s, k }]));
describe('貼紙白邊', () => {
  it('放大人物時不會跟著變粗', () => {
    const edge = 20;
    const color = '#12ab34';
    const width = (zoom: number): number => {
      const card = { ...plain, frame: { ...plain.frame, zoom } };
      const style = { ...base.style, edge, edgeColor: color };
      const pic: Picture = cardPicture(who, card, style);
      const all = flat(pic.items).filter(({ s }) => 'stroke' in s && s.stroke === color);
      expect(all.length).toBeGreaterThan(10);
      /* 最細的那一條：線本身的粗細會放大，扣掉 */
      return Math.min(...all.map(({ s, k }) => (s as { width: number }).width * k));
    };
    for (const zoom of [40, 100, 200]) {
      expect(width(zoom)).toBeGreaterThanOrEqual(edge * 2 - 0.1);
      expect(width(zoom)).toBeLessThan(edge * 2 + (16 * zoom) / 100);
    }
  });
});

describe('動作', () => {
  it('頭尾接得起來，幅度 0 不動', () => {
    for (const m of MOTIONS) {
      const [a, b] = [pulse(m, 0, 1), pulse(m, 1, 1)];
      for (const k of ['x', 'y', 'rotate', 'scale', 'stretch'] as const) {
        /* 發抖與歪頭是一格一格跳的 */
        if (m !== 'shake' && m !== 'tilt')
          expect(Math.abs(a[k] - b[k]), `${m} ${k}`).toBeLessThan(1e-6);
        for (const p of [0, 0.2, 0.55])
          expect(pulse(m, p, 0)[k], `${m} ${k}`).toBeCloseTo(STILL[k], 9);
      }
    }
  });
  it('會動的每一格都畫得出來，時間超過一輪也一樣', () => {
    for (const motion of MOTIONS) {
      const clip = cardClip(
        who,
        {
          ...plain,
          motion,
          props: [makeProp('heart', { id: 'p' })],
          caption: makeCaption({ text: '嗨' }),
        },
        base.style,
      );
      const frames = [0, 0.3, 0.7, 1.86].map((t) => pictureSvg(clip.frame(t)));
      for (const f of frames) ok(f);
      expect(new Set(frames).size === 1).toBe(motion === 'none');
      expect(pictureSvg(clip.frame(0.3 + clip.duration))).toBe(frames[1]);
    }
  });
  it('最慢也在 Discord 的 5 秒以內', () => {
    for (const speed of [50, 100, 200]) expect(clipSeconds(speed)).toBeLessThanOrEqual(5);
  });
});

describe('角色與範本', () => {
  it('範例、範本都畫得出來，名字不重複', () => {
    distinct(CHARACTERS.map((_, i) => svg(plain, sampleCharacter(i))));
    distinct(TEMPLATES.map((t) => svg(makeCard(t, 'a'))));
    expect(new Set(TEMPLATES.map((t) => t.name)).size).toBe(TEMPLATES.length);
    expect(base.cards.map((c) => c.name)).toEqual([...STARTERS]);
  });
  it('抽很多個都畫得出來，同一個種子一樣', () => {
    for (let i = 0; i < 60; i++) ok(svg(plain, rollCharacter(i, base)));
    expect(rollCharacter('a', base)).toEqual(rollCharacter('a', base));
    expect(rollCharacter('a', base)).not.toEqual(rollCharacter('b', base));
  });
  it('只換一部分時，其他的不動', () => {
    const now = { ...sampleCharacter(4), name: '小明' };
    const keys = { face: FACE_KEYS, hair: HAIR_KEYS, wear: WEAR_KEYS } as const;
    for (const what of ['face', 'hair', 'wear', 'colors'] as const satisfies readonly RollId[]) {
      const rolls = Array.from({ length: 10 }, (_, i) => rollCharacter(i, now, what));
      const mine: readonly string[] = what === 'colors' ? [] : keys[what];
      for (const r of rolls) {
        expect(r.name).toBe('小明');
        if (what !== 'colors') expect(r.colors).toEqual(now.colors);
        for (const k of Object.keys(now.look) as (keyof P.Look)[])
          if (!mine.includes(k)) expect(r.look[k]).toEqual(now.look[k]);
      }
      expect(rolls.some((r) => JSON.stringify(r) !== JSON.stringify(now))).toBe(true);
    }
    expect(rollCharacter(1, now).name).toBe('小明');
    expect(rollCharacter(1, sampleCharacter(0)).name).toBe('');
  });
});

describe('存檔與檔名', () => {
  const full: ChibiDoc = {
    ...base,
    ...sampleCharacter(7),
    cards: TEMPLATES.slice(0, MAX_CARDS).map((t, i) => makeCard(t, `k${i}`)),
  };
  it('讀回來一模一樣', () => {
    expect(normalize(structuredClone(base))).toEqual(base);
    expect(normalize(structuredClone(full))).toEqual(full);
  });
  it('壞資料整理成畫得出來的樣子', () => {
    const spoil = (v: unknown, bad: unknown): unknown =>
      Array.isArray(v)
        ? [...v.map((x) => spoil(x, bad)), bad]
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoil(x, bad)]))
          : bad;
    const small = { ...full, cards: full.cards.slice(0, 4) };
    for (const bad of [null, 'x', -1e12, Number.NaN, [], {}, true]) {
      const d = normalize(spoil(small, bad));
      for (const c of d.cards) ok(svg(c, d, d.style));
      expect(normalize(d)).toEqual(d);
      expect(normalize(bad)).toEqual(base);
    }
  });
  it('數量有上限、id 不重複、至少一張', () => {
    const d = normalize({
      cards: Array.from({ length: 90 }, () => ({
        id: 'a',
        props: Array.from({ length: 30 }, () => ({ id: 'p' })),
      })),
    });
    expect(d.cards).toHaveLength(MAX_CARDS);
    expect(new Set(d.cards.map((c) => c.id)).size).toBe(MAX_CARDS);
    expect(d.cards[0]!.props).toHaveLength(MAX_PROPS);
    expect(new Set(d.cards[0]!.props.map((p) => p.id)).size).toBe(MAX_PROPS);
    expect(normalize({ cards: [] }).cards.length).toBeGreaterThan(0);
  });
  it('檔名是「角色_表情」，重複的加號碼', () => {
    const cards = ['開心', '開心', '', 'a/b'].map((name) => ({ ...plain, name }));
    const names = cardNames({ name: '小明', cards });
    expect(names.slice(0, 3)).toEqual(['小明_開心', '小明_開心_2', '小明_3']);
    expect(names[3]).not.toContain('/');
    expect(cardNames({ name: '', cards: cards.slice(0, 1) })).toEqual(['Q 版貼圖_開心']);
  });
});
