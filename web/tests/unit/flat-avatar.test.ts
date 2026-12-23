/** 扁平風頭像：每一種零件都畫得出來、讀回來一樣、壞資料不會壞、隨機時留著的不換 */
import { describe, expect, it } from 'vitest';
import { type Picture, pictureSvg, type Shape } from '@/core/vector';
import { avatarPicture, figure, shapePath } from '@/tools/flat-avatar/art';
import { silhouette } from '@/tools/flat-avatar/draw';
import {
  type Avatar,
  type AvatarDoc,
  FACE_KEYS,
  HAIR_KEYS,
  initialDoc,
  LOCKS,
  type LockId,
  MAX_KEPT,
  MAX_STICKERS,
  makeHand,
  makeLook,
  makeSticker,
  normalize,
  rollAvatar,
  sampleAvatar,
  WEAR_KEYS,
} from '@/tools/flat-avatar/model';
import * as P from '@/tools/flat-avatar/parts';
import { PALETTES, SAMPLES } from '@/tools/flat-avatar/presets';

const base = initialDoc();
const svg = (a: Avatar, style = base.style): string => pictureSvg(avatarPicture(a, style));
const ok = (text: string): void => expect(text).not.toMatch(/NaN|undefined|Infinity/);
const LISTS = {
  face: P.FACES,
  ear: P.EARS,
  lash: P.LASHES,
  eyeL: P.EYES,
  eyeR: P.EYES,
  pupil: P.PUPILS,
  brow: P.BROWS,
  mouth: P.MOUTHS,
  bangs: P.BANGS,
  side: P.SIDES,
  backHair: P.BACKS,
  top: P.TOPS,
  hat: P.HATS,
  horn: P.HORNS,
  gear: P.GEARS,
  wear: P.FACEWEAR,
  clothes: P.CLOTHES,
  neck: P.NECKS,
  earring: P.EARRINGS,
  behind: P.BEHINDS,
} as const;

describe('零件', () => {
  for (const [key, list] of Object.entries(LISTS))
    it(`${key}：每一種都畫得出來，而且互不相同`, () => {
      const seen = new Set(
        list.map((id) => {
          const out = svg({
            ...base.now,
            look: { ...makeLook(), [key]: id } as P.Look,
            stickers: [],
          });
          ok(out);
          return out;
        }),
      );
      expect(seen.size).toBe(list.length);
    });
  it('臉上的東西、手勢、貼圖、框、配色也是', () => {
    const plain = svg({ ...base.now, look: makeLook(), stickers: [] });
    const all = [
      ...P.MARKS.map((m) => svg({ ...base.now, look: makeLook({ marks: [m] }), stickers: [] })),
      ...P.HANDS.slice(1).map((kind) =>
        svg({ ...base.now, look: makeLook(), hand: makeHand({ kind }), stickers: [] }),
      ),
      ...P.STICKERS.filter((k) => k !== 'image').map((k) =>
        svg({ ...base.now, look: makeLook(), stickers: [makeSticker(k)] }),
      ),
      ...PALETTES.slice(1).map((p) =>
        svg({ ...base.now, look: makeLook(), colors: p.colors, stickers: [] }),
      ),
    ];
    for (const s of all) ok(s);
    expect(new Set([plain, ...all]).size).toBe(all.length + 1);
    for (const shape of P.SHAPES) for (const inset of [0, 28, 80]) ok(shapePath(shape, inset));
  });
  it('還沒放圖的「自己的圖」不會畫出東西', () => {
    const a = { ...base.now, stickers: [] };
    expect(svg({ ...a, stickers: [makeSticker('image')] })).toBe(svg(a));
  });
});

const flat = (items: readonly Shape[]): Shape[] =>
  items.flatMap((s) => (s.type === 'group' ? [s, ...flat(s.items)] : [s]));
describe('貼紙白邊與網點', () => {
  const person = figure(base.now, true);
  it('白邊是單色的剪影，沒有裁切的群組（網點）', () => {
    expect(flat(person).some((s) => s.type === 'group' && s.clip)).toBe(true);
    const out = flat(silhouette(person, '#abcdef', 10));
    expect(out.some((s) => s.type === 'group' && s.clip)).toBe(false);
    for (const s of out)
      if (s.type !== 'group' && s.type !== 'image') {
        expect(s.stroke).toBe('#abcdef');
        expect(s.fill === undefined || s.fill === '#abcdef').toBe(true);
      }
  });
  it('放大人物時白邊不會跟著變粗', () => {
    const width = (zoom: number): number => {
      const pic: Picture = avatarPicture(
        { ...base.now, frame: { ...base.now.frame, zoom }, stickers: [] },
        base.style,
      );
      const face = flat(pic.items).find(
        (s) => s.type === 'path' && s.stroke === base.now.colors.edge && s.fill && !s.dash,
      );
      return ((face as { width: number }).width * zoom) / 100;
    };
    /* 零件本身的線（最多 8）會跟著放大，扣掉之後一樣粗 */
    expect(Math.abs(width(200) - width(100))).toBeLessThanOrEqual(8);
  });
  it('關掉網點、白邊、底色', () => {
    const on = svg(base.now);
    const off = svg(base.now, { ...base.style, dots: false, edge: 0 });
    expect(off.length).toBeLessThan(on.length / 2);
    const clear = svg(base.now, { ...base.style, clear: true });
    expect(clear).not.toContain(`fill="${base.now.colors.back}"`);
    expect(clear).toContain(`stroke="${base.now.colors.ring}"`);
  });
});

describe('隨機', () => {
  it('抽很多個都畫得出來，同一個種子一樣', () => {
    for (let i = 0; i < 60; i++) ok(svg(rollAvatar(i)));
    expect(rollAvatar('a')).toEqual(rollAvatar('a'));
    expect(rollAvatar('a')).not.toEqual(rollAvatar('b'));
  });
  const parts: Record<LockId, (a: Avatar) => unknown> = {
    face: (a) => FACE_KEYS.map((k) => a.look[k]),
    hair: (a) => HAIR_KEYS.map((k) => a.look[k]),
    wear: (a) => [WEAR_KEYS.map((k) => a.look[k]), a.hand],
    colors: (a) => a.colors,
    frame: (a) => a.frame,
    stickers: (a) => a.stickers,
  };
  for (const lock of LOCKS)
    it(`留著 ${lock} 時只有它不換`, () => {
      const now = sampleAvatar(4);
      const rolls = Array.from({ length: 12 }, (_, i) => rollAvatar(i, { now, locks: [lock] }));
      for (const r of rolls) expect(parts[lock](r)).toEqual(parts[lock](now));
      for (const other of LOCKS.filter((k) => k !== lock))
        expect(
          rolls.some((r) => JSON.stringify(parts[other](r)) !== JSON.stringify(parts[other](now))),
        ).toBe(true);
    });
  it('自己取的名字留著，範例的名字不留', () => {
    const now = sampleAvatar(0);
    expect(rollAvatar(1, { now, locks: [] }).name).toBe('');
    expect(rollAvatar(1, { now: { ...now, name: '小明' }, locks: [] }).name).toBe('小明');
  });
});

describe('存檔', () => {
  const full: AvatarDoc = {
    ...base,
    locks: ['hair'],
    kept: SAMPLES.map((_, i) => sampleAvatar(i)),
    now: { ...sampleAvatar(8), hand: makeHand({ kind: 'peace', glove: true, rotate: -40 }) },
  };
  it('讀回來一模一樣', () => {
    expect(normalize(structuredClone(base))).toEqual(base);
    expect(normalize(structuredClone(full))).toEqual(full);
  });
  it('加零件之前存的檔照樣能開，新的兩類是「沒有」', () => {
    const old = structuredClone(base) as { now: { look: Record<string, unknown> } } & AvatarDoc;
    const look = old.now.look as Record<string, unknown>;
    delete look.earring;
    delete look.behind;
    expect(normalize(old)).toEqual(base);
  });
  it('壞資料整理成畫得出來的樣子', () => {
    const spoil = (v: unknown, bad: unknown): unknown =>
      Array.isArray(v)
        ? [...v.map((x) => spoil(x, bad)), bad]
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoil(x, bad)]))
          : bad;
    for (const bad of [null, 'x', -1e12, Number.NaN, [], {}, true]) {
      const d = normalize(spoil(full, bad));
      ok(svg(d.now, d.style));
      for (const k of d.kept) ok(svg(k, d.style));
      expect(normalize(d)).toEqual(d);
      expect(normalize(bad)).toEqual(base);
    }
  });
  it('數量有上限，貼圖的 id 不重複', () => {
    const d = normalize({
      now: { stickers: Array.from({ length: 40 }, () => ({ id: 'a', kind: 'star' })) },
      kept: Array.from({ length: 60 }, () => ({})),
    });
    expect(d.now.stickers).toHaveLength(MAX_STICKERS);
    expect(new Set(d.now.stickers.map((s) => s.id)).size).toBe(MAX_STICKERS);
    expect(d.kept).toHaveLength(MAX_KEPT);
  });
});
