/** 2026-12-23 第十二～十四批新工具（18 個）共用的檢查：讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import { SCENES, TIMES } from '@/core/vector/scenery';
import * as fateArt from '@/tools/divination/art';
import * as fate from '@/tools/divination/model';
import { type Drawn, drawRunes, type Line, linesOf, RUNES } from '@/tools/divination/rules';
import * as liftArt from '@/tools/elevator-panel/art';
import * as lift from '@/tools/elevator-panel/model';
import * as trailArt from '@/tools/footprint-trail/art';
import * as trail from '@/tools/footprint-trail/model';
import { PRINTS } from '@/tools/footprint-trail/prints';
import * as holeArt from '@/tools/hole-letter/art';
import * as hole from '@/tools/hole-letter/model';
import { makePlan } from '@/tools/hole-letter/rules';
import * as itemArt from '@/tools/item-card/art';
import * as item from '@/tools/item-card/model';
import * as jugArt from '@/tools/jug-puzzle/art';
import * as jug from '@/tools/jug-puzzle/model';
import { makeJugs } from '@/tools/jug-puzzle/rules';
import * as ledgerArt from '@/tools/ledger-prop/art';
import * as ledger from '@/tools/ledger-prop/model';
import * as mailArt from '@/tools/mail-prop/art';
import * as mail from '@/tools/mail-prop/model';
import * as mazeArt from '@/tools/maze-walk/art';
import * as maze from '@/tools/maze-walk/model';
import { makeMaze } from '@/tools/maze-walk/rules';
import * as menuArt from '@/tools/menu-prop/art';
import * as menu from '@/tools/menu-prop/model';
import * as nameArt from '@/tools/name-card/art';
import * as name from '@/tools/name-card/model';
import * as cardsArt from '@/tools/playing-cards/art';
import * as cards from '@/tools/playing-cards/model';
import { deal, fullDeck } from '@/tools/playing-cards/rules';
import * as potionArt from '@/tools/potion-puzzle/art';
import * as potion from '@/tools/potion-puzzle/model';
import { makePotion } from '@/tools/potion-puzzle/rules';
import * as noticeArt from '@/tools/rule-notice/art';
import * as notice from '@/tools/rule-notice/model';
import * as sceneArt from '@/tools/scene-backdrop/art';
import * as scene from '@/tools/scene-backdrop/model';
import * as pollArt from '@/tools/time-poll/art';
import * as poll from '@/tools/time-poll/model';
import { ranked, scores } from '@/tools/time-poll/rules';
import * as titleArt from '@/tools/title-screen/art';
import * as title from '@/tools/title-screen/model';
import * as truthArt from '@/tools/truth-puzzle/art';
import * as truth from '@/tools/truth-puzzle/model';
import { makeTruth } from '@/tools/truth-puzzle/rules';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [
  truth,
  hole,
  potion,
  lift,
  maze,
  jug,
  ledger,
  notice,
  menu,
  mail,
  name,
  cards,
  scene,
  trail,
  title,
  item,
  fate,
  poll,
] as unknown as Model[];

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

const PICTURES: [string, () => Picture[]][] = [
  [
    'truth-puzzle',
    () =>
      truth.LOOKS.flatMap((look) =>
        (['kinds', 'culprit'] as const).flatMap((mode) => {
          const d = { ...truth.initialDoc(), look, mode };
          const t = makeTruth({ ...d, people: d.names.length });
          return [truthArt.truthPicture(d, t, true), truthArt.truthPicture(d, t, false)];
        }),
      ),
  ],
  [
    'hole-letter',
    () =>
      hole.MODES.flatMap((mode) =>
        hole.MASKS.flatMap((mask) =>
          [true, false].flatMap((vertical) => {
            const d = {
              ...hole.initialDoc(),
              mode,
              mask,
              vertical,
              shape: vertical ? ('round' as const) : ('square' as const),
            };
            const p = makePlan(d);
            return [
              holeArt.letterPicture(d, p),
              holeArt.maskPicture(d, p),
              holeArt.answerPicture(d, p),
              ...holeArt.printPages(d, p).pictures,
            ];
          }),
        ),
      ),
  ],
  [
    'potion-puzzle',
    () =>
      potion.THEMES.flatMap((theme) =>
        [4, 8].flatMap((kinds) => {
          const d = { ...potion.initialDoc(), theme, kinds };
          const p = makePotion(d);
          return [potionArt.notesPicture(d, p, true), potionArt.notesPicture(d, p, false)];
        }),
      ),
  ],
  [
    'elevator-panel',
    () =>
      lift.LOOKS.flatMap((look) => {
        const d = { ...lift.initialDoc(), look, wear: 100 };
        return [
          liftArt.panelPicture(d),
          liftArt.guidePicture(d),
          liftArt.panelPicture({ ...d, floors: '' }),
        ];
      }),
  ],
  [
    'maze-walk',
    () =>
      maze.THEMES.flatMap((theme) => {
        const d = { ...maze.initialDoc(), theme };
        const m = makeMaze({ ...d, notes: 3 });
        return [mazeArt.mapPicture(d, m, true), mazeArt.mapPicture(d, m, false)];
      }),
  ],
  [
    'jug-puzzle',
    () =>
      jug.THEMES.flatMap((theme) =>
        (['closed', 'tap'] as const).flatMap((kind) => {
          const d = { ...jug.initialDoc(), theme, kind };
          const j = makeJugs(d);
          return [jugArt.jugPicture(d, j, null), jugArt.jugPicture(d, j, j.steps)];
        }),
      ),
  ],
  [
    'ledger-prop',
    () =>
      ledger.KINDS.flatMap((kind) => {
        const d = { ...ledger.initialDoc(), ...ledger.PRESET[kind], kind };
        return [
          ledgerArt.ledgerPicture(d),
          ledgerArt.ledgerPicture({ ...d, rows: '', columns: '', wear: 100 }),
        ];
      }),
  ],
  [
    'rule-notice',
    () =>
      notice.LOOKS.flatMap((look) =>
        notice.NUMBERS.map((numbers) =>
          noticeArt.noticePicture({
            ...notice.initialDoc(),
            ...notice.PRESET[look],
            look,
            numbering: numbers,
          }),
        ),
      ),
  ],
  [
    'menu-prop',
    () =>
      menu.LOOKS.flatMap((look) =>
        [1, 2, 3].map((columns) =>
          menuArt.menuPicture({ ...menu.initialDoc(), ...menu.PRESET[look], look, columns }),
        ),
      ),
  ],
  [
    'mail-prop',
    () => {
      const of = (kind: (typeof mail.KINDS)[number]) => ({
        ...mail.initialDoc(),
        ...mail.PRESET[kind],
        kind,
      });
      return [
        mailArt.cardPicture(of('postcard'), null),
        mailArt.cardBackPicture(of('postcard')),
        mailArt.envelopePicture(of('envelope')),
        mailArt.envelopeBackPicture(of('envelope')),
        mailArt.chinesePicture(of('chinese')),
        mailArt.chineseBackPicture(of('chinese')),
        mailArt.telegramPicture(of('telegram')),
      ];
    },
  ],
  [
    'name-card',
    () =>
      name.LOOKS.flatMap((look) => {
        const d = { ...name.initialDoc(), ...name.PRESET[look], look };
        return [
          nameArt.frontPicture(d, nameArt.personAt(d)),
          nameArt.backPicture(d),
          ...nameArt.sheetPictures(d),
        ];
      }),
  ],
  [
    'playing-cards',
    () => {
      const d = cards.initialDoc();
      return [
        ...cards.LAYOUTS.map((layout) => cardsArt.handPicture({ ...d, layout })),
        cardsArt.handPicture({ ...d, hand: '' }),
        cardsArt.tablePicture(d, deal(1, 8, 5, 5, true)),
        cardsArt.deckPicture(d, fullDeck(true)),
        ...cardsArt.printPages(d, fullDeck(true)),
      ];
    },
  ],
  [
    'scene-backdrop',
    () =>
      SCENES.flatMap((kind) =>
        TIMES.map((time) =>
          sceneArt.backdropPicture({ ...scene.initialDoc(), scene: kind, time, mist: 60 }),
        ),
      ).concat(
        scene.SIZES.flatMap((size) =>
          sceneArt.layerPictures({ ...scene.initialDoc(), size }).map((v) => v.picture),
        ),
      ),
  ],
  [
    'footprint-trail',
    () =>
      (Object.keys(PRINTS) as (keyof typeof PRINTS)[])
        .flatMap((print) =>
          trail.LOOKS.map((look) =>
            trailArt.trailPicture(
              {
                ...trail.initialDoc(),
                trails: [trail.makeTrail(print, { look, limp: 60, drag: true, fade: true })],
              },
              null,
            ),
          ),
        )
        .concat(
          trail.GROUNDS.map((ground) =>
            trailArt.trailPicture({ ...trail.initialDoc(), ground }, null, true),
          ),
        ),
  ],
  [
    'title-screen',
    () =>
      title.LOOKS.flatMap((look) =>
        title.KINDS.map((kind) => {
          const d = { ...title.initialDoc(), look };
          title.applyPreset(d, kind);
          return titleArt.basePicture(d, null);
        }),
      ),
  ],
  [
    'item-card',
    () =>
      item.FRAMES.flatMap((frame) => {
        const d = { ...item.initialDoc(), frame };
        const long = item.makeCard('monster', {
          name: '很長的名字'.repeat(6),
          stats: '數值｜1\n'.repeat(12),
          body: '一直寫一直寫。'.repeat(110),
          boxes: 20,
        });
        return [
          ...[...d.cards, long, item.makeCard('item')].map((c) =>
            itemArt.cardPicture(d, c, () => null),
          ),
          itemArt.backPicture(d),
          itemArt.overviewPicture(d, () => null),
          ...itemArt.printPages(d, () => null),
        ];
      }),
  ],
  [
    'divination',
    () => {
      const d = fate.initialDoc();
      const all: Drawn[] = RUNES.map((r) => ({ id: r.id, turned: !r.same }));
      return [
        ...(['yes', 'laugh', 'no'] as const).map((t) =>
          fateArt.picture({ ...d, kind: 'blocks', tosses: [t, 'yes', 'yes', 'yes', t] }),
        ),
        fateArt.picture({ ...d, kind: 'blocks', tosses: [] }),
        ...Array.from({ length: 64 }, (_, i) =>
          fateArt.picture({
            ...d,
            kind: 'iching',
            explain: i % 5 > 0,
            lines: linesOf(i + 1).map((v, k): Line => (v ? (k === i % 6 ? 9 : 7) : 8)),
          }),
        ),
        ...all.map((r) => fateArt.picture({ ...d, kind: 'runes', runes: [r] })),
        fateArt.picture({ ...d, kind: 'runes', runes: drawRunes(5, 5), explain: false }),
      ];
    },
  ],
  [
    'time-poll',
    () =>
      [1, 2, 6].flatMap((n) => {
        const d = {
          ...poll.initialDoc(),
          dates: poll.weekends('2026-12-23', n * 20),
          slots: Array.from({ length: n }, (_, i) => ({
            id: `s${i}`,
            name: i ? `第 ${i} 段` : '',
          })),
        };
        return [d, { ...d, people: poll.samplePeople(d) }, { ...d, dates: [] }].flatMap((v) => {
          const list = scores(v.dates, v.slots, v.people);
          return [
            pollArt.heatPicture(v, list, ranked(list)),
            pollArt.peoplePicture(v, ranked(list)),
          ];
        });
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

describe('道具與怪物卡：沒放圖片時的插圖', () => {
  it('新的一疊會畫；以前的存檔沒有這個欄位，照原本的樣子', () => {
    expect(item.initialDoc().plate).toBe(true);
    const { plate: _, ...old } = item.initialDoc();
    expect(item.normalize(old).plate).toBe(false);
    expect(item.normalize({ ...old, plate: true }).plate).toBe(true);
  });
  it('六種卡都畫得出來，比不畫的時候多了東西', () => {
    const d = item.initialDoc();
    for (const card of d.cards) {
      const count = (plate: boolean) =>
        JSON.stringify(itemArt.cardShapes({ ...d, plate }, card, null)).length;
      expect(count(true), card.name).toBeGreaterThan(count(false));
    }
  });
});

describe('菜單：店名的寫法', () => {
  const fake = {
    line: (t: string) => ({
      width: 10,
      shapes: [{ type: 'path' as const, d: `M0 0L${t.length} 0` }],
    }),
  };
  const has = (look: (typeof menu.LOOKS)[number], lettering: menu.LetteringStyle, pen = true) => {
    const d = { ...menu.initialDoc(), ...menu.PRESET[look], look, lettering, title: '月光' };
    const text = JSON.stringify(menuArt.menuPicture(d, pen ? fake : null));
    return { path: text.includes('"M0 0L2 0"'), plain: text.includes('"月光"') };
  };
  it('每一種樣子都能換；字型還沒載好、寫不出來時用一般的字', () => {
    for (const look of menu.LOOKS) {
      expect(has(look, 'inline')).toEqual({ path: true, plain: false });
      expect(has(look, 'bold')).toEqual({ path: true, plain: false });
      expect(has(look, 'font')).toMatchObject({ plain: true });
      expect(has(look, 'inline', false)).toEqual({ path: false, plain: true });
    }
  });
  it('以前存的菜單照原本的字型', () => {
    expect(menu.normalize({ look: 'tavern', title: '舊的店' }).lettering).toBe('font');
  });
});
