/** 角色提示詞（chara-prompt）的計算：零件、現成角色、隨機、提示詞、設定圖、互送姿勢。規格第 6 節。 */
import { describe, expect, it } from 'vitest';
import { castEntry, POSES, poseOf } from '@/core/doll/library';
import { encodePacket, parsePacket } from '@/core/doll/share';
import { shapeBounds } from '@/core/vector/bounds';
import { path, rect } from '@/core/vector/kit';
import {
  AGE,
  AIM,
  BACKDROP,
  BANG,
  BUILD,
  EYE,
  keysOf,
  LIGHT,
  MOOD,
  PATTERN,
  RATIO,
  SEX,
  STUFF,
  STYLE,
  type Term,
  TONE,
} from '@/tools/chara-prompt/catalog';
import {
  EYE_TINTS,
  HAIR_TINTS,
  nearest,
  PALETTES,
  SKINS,
  TINTS,
} from '@/tools/chara-prompt/colors';
import { GARMENTS, SLOTS } from '@/tools/chara-prompt/figure/clothes';
import { EXTRA_GROUPS, EXTRAS } from '@/tools/chara-prompt/figure/extras';
import { BANGS, HAIRS, RACES } from '@/tools/chara-prompt/figure/head';
import {
  baseChara,
  baseShot,
  type Chara,
  charaOf,
  extra,
  initialDoc,
  LOCKS,
  MAX_EXTRAS,
  normalizeDoc,
  noWear,
  piece,
  putOn,
  type Shot,
  takeFrom,
  toggleExtra,
} from '@/tools/chara-prompt/model';
import { itemsOf } from '@/tools/chara-prompt/pieces';
import { PRESETS, THEMES } from '@/tools/chara-prompt/presets';
import { linesOf, negativeOf, promptOf, shortWho } from '@/tools/chara-prompt/prompt';
import { recolor, roll } from '@/tools/chara-prompt/random';
import { FACINGS, sheetPicture, turned, viewPicture } from '@/tools/chara-prompt/sheet';
import { swatchesOf } from '@/tools/chara-prompt/swatches';

const HAN = /[\u3400-\u9fff]/;
const CATALOGS: Record<string, Record<string, Term>> = {
  SEX,
  AGE,
  BUILD,
  BANG,
  EYE,
  MOOD,
  STUFF,
  PATTERN,
  AIM,
  STYLE,
  BACKDROP,
  LIGHT,
  TONE,
  RATIO,
};
const shot = (v: Partial<Shot> = {}): Shot => ({ ...baseShot(), ...v });
const chara = (v: Partial<Chara> = {}): Chara => ({ ...baseChara(), ...v });
/** 一串固定的亂數 */
const seeded = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
/** 排版壞掉的樣子：空的項目、重複的標點、漏掉的值 */
const BROKEN = /undefined|NaN|\[object|，，|、、|；；|。。|：。|, ,|\(\)|（）| {2}|，。|、。/;

describe('選項與零件', () => {
  it('編號不重複，每一種都有中文和英文，英文裡沒有中文字', () => {
    for (const list of [GARMENTS, EXTRAS, HAIRS, RACES])
      expect(new Set(list.map((v) => v.id)).size).toBe(list.length);
    const terms = [
      ...[...GARMENTS, ...EXTRAS, ...HAIRS, ...RACES].map((v) => [v.id, v.zh, v.en] as const),
      ...Object.entries(CATALOGS).flatMap(([k, o]) =>
        Object.entries(o).map(([id, t]) => [`${k}.${id}`, t.zh, t.en] as const),
      ),
      ...[...TINTS, ...HAIR_TINTS, ...EYE_TINTS, ...SKINS].map((t) => [t.hex, t.zh, t.en] as const),
    ];
    for (const [id, zh, en] of terms) {
      expect(zh, id).toBeTruthy();
      expect(HAN.test(en), `${id} ${en}`).toBe(false);
    }
  });
  it('每個部位、每一組都有得選', () => {
    for (const s of SLOTS) expect(GARMENTS.filter((g) => g.slot === s).length).toBeGreaterThan(5);
    for (const g of EXTRA_GROUPS)
      expect(EXTRAS.filter((e) => e.group === g).length).toBeGreaterThan(5);
  });
  it('每件衣服、每個配件、髮型、種族，正面、側面、背面都畫得出來', () => {
    const finite = (c: Chara, id: string) => {
      for (const v of FACINGS) {
        const b = shapeBounds(turned(c, v));
        expect(b, id).not.toBeNull();
        expect(Object.values(b!).every(Number.isFinite), id).toBe(true);
      }
    };
    for (const g of GARMENTS) finite(chara({ wear: { ...noWear(), [g.slot]: piece(g.id) } }), g.id);
    for (const e of EXTRAS) finite(chara({ extras: [extra(e.id)] }), e.id);
    for (const h of HAIRS) for (const bangs of BANGS) finite(chara({ hair: h.id, bangs }), h.id);
    for (const r of RACES) finite(chara({ race: r.id }), r.id);
    for (const sex of ['f', 'm', 'n'] as const)
      for (const build of keysOf(BUILD)) finite(chara({ sex, build }), build);
  });
});

describe('現成角色與隨機', () => {
  it('每一個都是能用的：編號、名字不重複，姿勢只有一個人，整理前後相同', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    expect(new Set(PRESETS.map((p) => p.chara.name)).size).toBe(PRESETS.length);
    for (const p of PRESETS) {
      expect(poseOf(p.pose)?.actors.length, p.id).toBe(1);
      expect(charaOf(structuredClone(p.chara)), p.id).toEqual(p.chara);
      expect(THEMES).toContain(p.theme);
    }
  });
  it('隨機：同樣的亂數同樣的結果，鎖住的不換，配件不會太多', () => {
    const { now, shot: s } = initialDoc();
    const first = roll({ chara: now, shot: s }, '', [], seeded(7));
    expect(roll({ chara: now, shot: s }, '', [], seeded(7))).toEqual(first);
    expect(first.chara).not.toEqual(now);
    expect(roll({ chara: now, shot: s }, '', [...LOCKS], seeded(3))).toEqual({
      chara: now,
      shot: s,
    });
    for (let i = 1; i < 60; i++) {
      const v = roll({ chara: now, shot: s }, THEMES[i % THEMES.length]!, [], seeded(i));
      expect(charaOf(structuredClone(v.chara))).toEqual(v.chara);
      expect(v.chara.wear.dress && (v.chara.wear.top || v.chara.wear.bottom)).toBeFalsy();
      const only = roll({ chara: now, shot: s }, '', ['wear', 'hair'], seeded(i));
      expect(only.chara.wear).toEqual(now.wear);
      expect([only.chara.hair, only.chara.hairColor]).toEqual([now.hair, now.hairColor]);
      expect(only.chara.extras.length).toBeLessThanOrEqual(MAX_EXTRAS);
    }
  });
  it('每一類、每個性別都有得挑', () => {
    for (const t of THEMES)
      expect(PRESETS.filter((p) => p.theme === t).length, t).toBeGreaterThan(5);
    for (const sex of keysOf(SEX))
      expect(PRESETS.filter((p) => p.chara.sex === sex).length, sex).toBeGreaterThan(10);
  });
  it('只拿一部分：其他的不動，拿來的和原本的各自獨立', () => {
    const now = { ...initialDoc().now, height: 172 };
    const from = PRESETS.find((p) => p.chara.sex === 'm' && p.chara.extras.length > 1)!.chara;
    const look = takeFrom(now, from, 'look');
    expect([look.hair, look.hairColor, look.eye, look.mood]).toEqual([
      from.hair,
      from.hairColor,
      from.eye,
      from.mood,
    ]);
    expect([look.wear, look.extras, look.name, look.sex, look.height]).toEqual([
      now.wear,
      now.extras,
      now.name,
      now.sex,
      172,
    ]);
    const wear = takeFrom(now, from, 'wear');
    expect([wear.wear, wear.extras]).toEqual([from.wear, from.extras]);
    expect({ ...wear, wear: now.wear, extras: now.extras }).toEqual(now);
    wear.extras.pop();
    expect(takeFrom(now, from, 'all')).toEqual(from);
  });
  it('整套換色只動顏色', () => {
    const c = structuredClone(PRESETS[0]!.chara);
    recolor(c, PALETTES[3]!);
    const plain = (v: Chara) => [
      Object.values(v.wear).map((w) => w && [w.id, w.pattern, w.stuff]),
      v.extras.map((e) => e.id),
      v.hairColor,
    ];
    expect(plain(c)).toEqual(plain(PRESETS[0]!.chara));
    expect(c).not.toEqual(PRESETS[0]!.chara);
  });
});

describe('穿脫與整理', () => {
  it('連身的和上衣、下身互相取代', () => {
    const c = structuredClone(initialDoc().now);
    putOn(c, 'dress', piece(GARMENTS.find((g) => g.slot === 'dress')!.id));
    expect([c.wear.top, c.wear.bottom]).toEqual([null, null]);
    expect(c.wear.outer).not.toBeNull();
    putOn(c, 'top', piece('shirt'));
    expect(c.wear.dress).toBeNull();
  });
  it('配件最多 14 個，再選一次是拿掉', () => {
    const c = chara();
    for (const e of EXTRAS) toggleExtra(c, e.id);
    expect(c.extras).toHaveLength(MAX_EXTRAS);
    toggleExtra(c, c.extras[0]!.id);
    expect(c.extras).toHaveLength(MAX_EXTRAS - 1);
  });
  it('壞掉的專案檔整理成能用的', () => {
    const d = normalizeDoc({
      now: {
        sex: 'x',
        race: 7,
        hair: 'nope',
        hairColor: 'red;',
        wear: { top: { id: 'trench' }, outer: { id: 'trench', c: 'zz' } },
        extras: [{ id: 'fedora' }, { id: 'fedora' }, { id: 'gone' }, null],
      },
      shot: { staged: { figures: 'x' }, aim: 'nothing', crop: 9 },
      kept: 'x',
      locks: ['hair', 'zz'],
    });
    expect(d.now.wear.top).toBeNull();
    expect(d.now.wear.outer).toEqual(piece('trench'));
    expect(d.now.extras).toEqual([extra('fedora')]);
    expect(d.shot).toEqual(baseShot());
    expect([d.kept, d.locks]).toEqual([[], ['hair']]);
    expect(normalizeDoc(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(normalizeDoc(null)).toEqual(initialDoc());
    /* 還沒有側面、身高的舊檔 */
    const old = JSON.parse(JSON.stringify(initialDoc()));
    for (const k of ['side', 'heads', 'detail']) delete old.sheet[k];
    delete old.now.height;
    expect(normalizeDoc(old)).toEqual(initialDoc());
  });
});

describe('提示詞', () => {
  it('每個現成角色 × 9 種要畫什麼 × 三種寫法：沒有漏字、英文和標籤裡沒有中文', () => {
    for (const p of PRESETS)
      for (const aim of keysOf(AIM)) {
        const s = shot({ aim, pose: p.pose, backdrop: p.backdrop, light: p.light, tone: p.tone });
        for (const lang of ['zh', 'en', 'tags'] as const) {
          const text = promptOf(p.chara, s, lang);
          expect(text.length, p.id).toBeGreaterThan(30);
          expect(BROKEN.exec(text)?.[0], `${p.id} ${aim} ${lang}\n${text}`).toBeUndefined();
          if (lang !== 'zh') expect(HAN.exec(text)?.[0], `${p.id} ${text}`).toBeUndefined();
        }
      }
  });
  it('寫出身上的每一件和顏色', () => {
    const { now } = initialDoc();
    const zh = promptOf(now, shot(), 'zh');
    for (const w of ['女性', '手推波紋短髮', '卡其色風衣', '酒紅色領帶', '三七步', '純白背景'])
      expect(zh).toContain(w);
    const en = promptOf(now, shot(), 'en');
    for (const w of ['trench coat', 'necktie', 'fedora', 'oxford']) expect(en).toContain(w);
    expect(zh).not.toContain(now.name);
  });
  it('照圖換衣服不寫臉和頭髮，不能挑姿勢的不寫姿勢', () => {
    const { now } = initialDoc();
    const zh = promptOf(now, shot({ aim: 'dress' }), 'zh');
    expect(zh).not.toContain('手推波紋');
    expect(zh).toContain('風衣');
    expect(promptOf(now, shot({ aim: 'sheet' }), 'zh')).not.toContain('三七步');
  });
  it('角色設定卡寫出三個角度、每件的正反面和色碼，不寫姿勢', () => {
    const { now } = initialDoc();
    const s = shot({ aim: 'card' });
    const zh = promptOf(now, s, 'zh');
    for (const w of ['正面、側面、背面', '每件都畫正面和背面', '卡其色風衣', '配色'])
      expect(zh).toContain(w);
    for (const v of swatchesOf(now)) expect(zh).toContain(v.hex);
    expect(zh).not.toContain('三七步');
    expect(promptOf(now, s, 'tags')).toMatch(/side view.*color palette/s);
    expect(promptOf(now, shot(), 'zh')).not.toContain(now.hairColor);
  });
  it('身高有填才寫', () => {
    expect(promptOf(chara({ height: 168 }), shot(), 'zh')).toContain('身高約 168 公分');
    expect(promptOf(chara({ height: 168 }), shot(), 'en')).toContain('about 168 cm tall');
    expect(promptOf(chara(), shot(), 'zh')).not.toContain('公分');
  });
  it('自己寫的特徵、要求和不要的東西', () => {
    const c = chara({ moreZh: '左手少一根手指', moreEn: 'missing left ring finger' });
    expect(promptOf(c, shot({ keep: '拿著一封信' }), 'zh')).toMatch(/左手少一根手指[\s\S]*一封信/);
    expect(promptOf(c, shot(), 'en')).toMatch(/missing left ring finger/i);
    expect(promptOf(c, shot(), 'zh')).toContain('不要出現');
    expect(promptOf(c, shot({ avoid: false }), 'zh')).not.toContain('不要出現');
    expect(negativeOf(shot())).toMatch(/nsfw/);
  });
  it('拿著東西、坐在椅子上的姿勢會寫出來，245 個姿勢都寫得出鏡頭', () => {
    const { now } = initialDoc();
    for (const e of POSES) expect(linesOf(now, shot({ pose: e.id })), e.id).toBeTruthy();
    const held = POSES.find((e) => e.actors.length === 1 && e.actors[0]!.held && e.things?.length);
    if (held) expect(promptOf(now, shot({ pose: held.id }), 'zh')).toMatch(/手上的東西：/);
    expect(shortWho(now)).toMatch(/風衣/);
  });
});

describe('設定圖', () => {
  it('每一件各一格、每種顏色一塊；拿掉的就不畫', () => {
    const { now, sheet } = initialDoc();
    expect(itemsOf(now)).toHaveLength(6);
    expect(swatchesOf(now).length).toBeGreaterThan(6);
    const wide = sheetPicture(now, sheet);
    const tall = sheetPicture(now, { ...sheet, tall: true });
    expect(wide.width).toBeGreaterThan(wide.height);
    expect([tall.width, tall.height]).toEqual([wide.height, wide.width]);
    const text = JSON.stringify(sheetPicture(now, { ...sheet, items: false, colors: false }));
    expect(text).not.toContain('trench');
    expect(JSON.stringify(wide)).toContain('trench');
  });
  it('側面、頭部、細節可以各自關掉；關越多東西越少', () => {
    const { now, sheet } = initialDoc();
    const size = (v: Partial<typeof sheet>) =>
      JSON.stringify(sheetPicture(now, { ...sheet, ...v })).length;
    const all = size({});
    for (const k of ['side', 'heads', 'detail'] as const)
      expect(size({ [k]: false }), k).toBeLessThan(all);
  });
  it('每一件至少有正面和背面，放大的位置在圖上', () => {
    for (const p of PRESETS)
      for (const it of itemsOf(p.chara)) {
        expect(it.views.length, `${p.id} ${it.id}`).toBeGreaterThan(0);
        const b = shapeBounds(it.views[0]!.shapes)!;
        for (const z of it.zooms) {
          expect(z.x + z.r, `${p.id} ${it.id}`).toBeGreaterThan(b.x);
          expect(z.x - z.r, `${p.id} ${it.id}`).toBeLessThan(b.x + b.w);
          expect(z.y + z.r, `${p.id} ${it.id}`).toBeGreaterThan(b.y);
          expect(z.y - z.r, `${p.id} ${it.id}`).toBeLessThan(b.y + b.h);
        }
      }
  });
  it('東西再多也排在紙裡', () => {
    const c = structuredClone(initialDoc().now);
    for (const e of EXTRAS) toggleExtra(c, e.id);
    for (const slot of SLOTS) c.wear[slot] ??= piece(GARMENTS.find((g) => g.slot === slot)!.id);
    for (const tall of [false, true]) {
      const p = sheetPicture(c, { ...initialDoc().sheet, tall });
      const b = shapeBounds(p.items)!;
      expect(b.x).toBeGreaterThanOrEqual(-1);
      expect(b.y).toBeGreaterThanOrEqual(-1);
      expect(b.x + b.w).toBeLessThanOrEqual(p.width + 1);
      expect(b.y + b.h).toBeLessThanOrEqual(p.height + 1);
    }
    expect(viewPicture(c, 'back').background).toBeUndefined();
  });
});

describe('顏色、範圍、互送姿勢', () => {
  it('最接近的顏色名稱', () => {
    for (const t of TINTS) expect(nearest(TINTS, t.hex)).toBe(t);
    expect(nearest(HAIR_TINTS, '#050505').en).toMatch(/black/);
  });
  it('圖形的範圍：曲線、弧、變形', () => {
    const near = (items: Parameters<typeof shapeBounds>[0], want: number[]) => {
      const b = shapeBounds(items)!;
      [b.x, b.y, b.w, b.h].forEach((v, i) => {
        expect(v).toBeCloseTo(want[i]!, 0);
      });
    };
    near([rect(10, 20, 30, 40, { fill: '#000' })], [10, 20, 30, 40]);
    near([path('M30 50A20 10 0 1 1 70 50A20 10 0 1 1 30 50Z', { fill: '#000' })], [30, 40, 40, 20]);
    near([path('M0 0Q50 100 100 0', { fill: '#000' })], [0, 0, 100, 50]);
    near(
      [{ type: 'group', x: 100, y: 0, scale: 2, items: [rect(0, 0, 10, 10, { fill: '#000' })] }],
      [100, 0, 20, 20],
    );
    expect(shapeBounds([])).toBeNull();
  });
  it('姿勢送過去再收回來一樣；看不懂的是 null', () => {
    const staged = {
      figures: castEntry(poseOf('contrapposto')!),
      things: [],
      yaw: 40,
      pitch: 10,
      crop: 'half' as const,
    };
    const back = parsePacket(encodePacket({ staged, who: '風衣偵探' }))!;
    expect(back.who).toBe('風衣偵探');
    expect(back.staged).toMatchObject({ yaw: 40, pitch: 10, crop: 'half' });
    expect(back.staged.figures[0]!.pose).toBe('contrapposto');
    expect(parsePacket(encodePacket(back))).toEqual(back);
    for (const bad of ['', '{', '[]', '{"format":"trpg-toolkit:pose"}'])
      expect(parsePacket(bad)).toBeNull();
  });
});
