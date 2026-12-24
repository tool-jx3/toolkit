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
  LAYOUT,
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
import { boardPicture, cardPicture } from '@/tools/chara-prompt/layouts';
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
import {
  givenNow,
  linesOf,
  negativeOf,
  promptOf,
  shortWho,
  usedOf,
} from '@/tools/chara-prompt/prompt';
import { recolor, roll } from '@/tools/chara-prompt/random';
import {
  findRefs,
  givenOf,
  OWN,
  type Picks,
  REF_KINDS,
  type Ref,
  type RefKind,
  TEAR_KINDS,
  tagsOf,
  tearPrompt,
} from '@/tools/chara-prompt/refs';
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
    delete old.now.facts;
    for (const k of ['refs', 'picks', 'board']) delete old[k];
    delete old.sheet.layout;
    expect(normalizeDoc(old)).toEqual(initialDoc());
  });
});

describe('提示詞', () => {
  it('每個現成角色 × 10 種要畫什麼 × 三種寫法：沒有漏字、英文和標籤裡沒有中文', () => {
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

const ref = (id: string, kind: RefKind, v: Partial<Ref> = {}): Ref => ({
  id,
  kind,
  image: { id: `a-${id}`, name: '圖', width: 30, height: 40 },
  name: '',
  tags: '',
  note: '',
  ...v,
});
describe('設定卡的版型', () => {
  const layouts = keysOf(LAYOUT);
  it('四種版型都畫得出來，東西在紙裡；比例照版型', () => {
    const { sheet } = initialDoc();
    const want = { outfit: 1754 / 1240, classic: 4 / 3, studio: 3 / 2, lineup: 16 / 9 };
    const full = chara({
      height: 180,
      facts: Array.from({ length: 12 }, (_, i) => ({ k: `項目${i}`, v: '很長的內容'.repeat(9) })),
    });
    for (const c of [initialDoc().now, PRESETS.find((p) => p.id === 'wizard')!.chara, full])
      for (const layout of layouts) {
        const p = cardPicture(c, { ...sheet, layout });
        expect(p.width / p.height, layout).toBeCloseTo(want[layout], 2);
        const b = shapeBounds(p.items)!;
        expect(b.x, layout).toBeGreaterThanOrEqual(-1);
        expect(b.y, layout).toBeGreaterThanOrEqual(-1);
        expect(b.x + b.w, layout).toBeLessThanOrEqual(p.width + 1);
        expect(b.y + b.h, layout).toBeLessThanOrEqual(p.height + 1);
      }
  });
  it('每種版型的提示詞不一樣，沒有漏字；資料欄寫自己填的', () => {
    const c = chara({
      name: '阿勒',
      facts: [
        { k: '職業', v: '鐘錶匠' },
        { k: '', v: '沒有名稱' },
      ],
    });
    const s = shot({ aim: 'card' });
    for (const lang of ['zh', 'en', 'tags'] as const) {
      const all = layouts.map((layout) => promptOf(c, s, lang, { layout }));
      expect(new Set(all).size).toBe(4);
      for (const t of all) expect(BROKEN.exec(t)?.[0], t).toBeUndefined();
    }
    const zh = promptOf(c, s, 'zh', { layout: 'classic' });
    expect(zh).toMatch(/個人資料欄：姓名 阿勒；.*職業 鐘錶匠/);
    expect(zh).not.toContain('沒有名稱');
    expect(zh).toContain('4:3');
    expect(promptOf(c, s, 'zh', { layout: 'lineup' })).not.toContain('鐘錶匠');
    expect(promptOf(c, { ...s, ratio: '1:1' }, 'zh', { layout: 'lineup' })).toContain('1:1');
  });
});

describe('參考圖', () => {
  const { now } = initialDoc();
  const all = (d: { refs: Ref[]; picks: Picks }) => givenOf(d);
  it('照固定的順序編號；有圖的部分不寫字，沒有圖的照寫', () => {
    const given = all({
      refs: [ref('w', 'wear', { note: '只要外套。' }), ref('h', 'hair'), ref('s', 'shoes')],
      picks: { shoes: 's', wear: 'w', hair: 'h' },
    });
    const zh = promptOf(now, shot({ aim: 'cast' }), 'zh', { given });
    expect(zh).toMatch(
      /第 1 張（頭髮）[\s\S]*第 2 張（服裝）.*鞋子不照這張.*重點：只要外套。\n[\s\S]*第 3 張（鞋子）.*取代/,
    );
    for (const w of ['手推波紋', '風衣', '牛津鞋']) expect(zh).not.toContain(w);
    for (const w of ['紳士帽', '棕色杏眼', '3:4']) expect(zh).toContain(w);
    expect(BROKEN.exec(zh)?.[0], zh).toBeUndefined();
    const only = promptOf(now, shot({ aim: 'cast' }), 'zh', {
      given: all({ refs: [ref('s', 'shoes')], picks: { shoes: 's' } }),
    });
    expect(only).toContain('風衣');
    expect(only).not.toContain('牛津鞋');
  });
  it('角色的圖管全部，另外挑的蓋過去；標籤照樣寫外觀', () => {
    const given = all({
      refs: [ref('c', 'chara'), ref('h', 'hair')],
      picks: { chara: 'c', hair: 'h' },
    });
    const zh = promptOf(now, shot(), 'zh', { given });
    expect(zh).toMatch(/第 1 張（角色）：臉、體型、膚色、服裝、鞋子、配件都照這張。/);
    expect(zh).not.toMatch(/風衣|年輕女性|杏眼/);
    expect(zh).toContain('表情：');
    expect(promptOf(now, shot(), 'tags', { given })).toBe(promptOf(now, shot(), 'tags'));
    const en = promptOf(now, shot(), 'en', { given, board: true });
    expect(en).toMatch(/one board with 2 numbered panels[\s\S]*Panel 2 \(hair\)/);
    expect(HAN.test(en)).toBe(false);
  });
  it('這一頁畫的設定圖和文字都寫；不能挑姿勢的不算姿勢圖；照圖換的用不到', () => {
    const given = all({ refs: [], picks: { chara: OWN, pose: OWN } });
    expect(promptOf(now, shot(), 'zh', { given })).toMatch(
      /第 2 張（姿勢）[\s\S]*風衣[\s\S]*三七步/,
    );
    expect(usedOf(given, 'sheet').map((g) => g.kind)).toEqual(['chara']);
    expect(usedOf(given, 'swap')).toEqual([]);
    expect(promptOf(now, shot({ aim: 'dress' }), 'zh', { given })).toBe(
      promptOf(now, shot({ aim: 'dress' }), 'zh'),
    );
    const d = { ...initialDoc(), picks: { pose: OWN } };
    expect(givenNow(d)).toHaveLength(1);
    expect(givenNow({ ...d, shot: shot({ pose: '' }) })).toEqual([]);
  });
  it('每一種圖單獨挑、全部一起挑，中英文都沒有漏字', () => {
    const refs = REF_KINDS.map((k) => ref(k, k));
    const every = Object.fromEntries(REF_KINDS.map((k) => [k, k])) as Picks;
    for (const picks of [every, ...REF_KINDS.map((k) => ({ [k]: k }) as Picks)])
      for (const aim of keysOf(AIM))
        for (const lang of ['zh', 'en'] as const)
          for (const board of [false, true]) {
            const t = promptOf(now, shot({ aim }), lang, { given: all({ refs, picks }), board });
            expect(BROKEN.exec(t)?.[0], t).toBeUndefined();
            if (lang === 'en') expect(HAN.test(t), t).toBe(false);
          }
  });
  it('用名字、標籤、分類找', () => {
    const list = [
      ref('a', 'wear', { name: '長大衣', tags: '冬天、黑色' }),
      ref('b', 'shoes', { tags: '黑色 正式' }),
    ];
    expect(findRefs(list, '', '黑色').map((r) => r.id)).toEqual(['a', 'b']);
    expect(findRefs(list, '', '黑色 鞋子').map((r) => r.id)).toEqual(['b']);
    expect(findRefs(list, 'wear', '正式')).toEqual([]);
    expect(tagsOf(list[0]!)).toEqual(['冬天', '黑色']);
  });
  it('壞掉的專案檔：沒有圖的、重複的拿掉，挑到不在的不算', () => {
    const d = normalizeDoc({
      refs: [
        ref('a', 'hair'),
        ref('a', 'wear'),
        { id: 'b' },
        null,
        { ...ref('c', 'wear'), kind: 'x' },
      ],
      picks: { hair: 'a', wear: 'a', shoes: 'zz', chara: OWN, style: OWN },
      board: 1,
      sheet: { layout: 'nope' },
      now: { facts: ['x', { k: '職業', v: '鎖匠' }] },
    });
    expect(d.refs.map((r) => [r.id, r.kind])).toEqual([
      ['a', 'hair'],
      ['c', 'chara'],
    ]);
    expect(d.picks).toEqual({ chara: OWN, hair: 'a' });
    expect([d.sheet.layout, d.now.facts[1]]).toEqual(['outfit', { k: '職業', v: '鎖匠' }]);
    expect(normalizeDoc(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('拼成一張：每張一格，等比例放得下', () => {
    for (let n = 0; n <= 8; n++) {
      const list = REF_KINDS.slice(0, n).map((kind, i) => ({
        given: { kind, ref: ref(kind, kind) },
        tile: i % 2 ? null : { picture: viewPicture(now, 'front') },
      }));
      const p = boardPicture(list);
      if (!n) {
        expect(JSON.stringify(p)).toContain('還沒有挑');
        continue;
      }
      const b = shapeBounds(p.items)!;
      expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= p.width && b.y + b.h <= p.height, `${n}`).toBe(
        true,
      );
      expect(p.items.filter((v) => v.type === 'circle')).toHaveLength(n);
    }
  });
  it('請 AI 拆圖的文字，英文裡沒有中文', () => {
    for (const k of TEAR_KINDS) {
      expect(tearPrompt(k, true)).toContain('我貼的圖');
      expect(HAN.test(tearPrompt(k, false))).toBe(false);
    }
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
