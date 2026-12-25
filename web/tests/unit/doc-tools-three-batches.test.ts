/** 2026-12-23 三批新工具（18 個）共用的檢查：讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import * as bingoArt from '@/tools/bingo-card/art';
import * as bingo from '@/tools/bingo-card/model';
import * as bombArt from '@/tools/bomb-puzzle/art';
import * as bomb from '@/tools/bomb-puzzle/model';
import * as clueArt from '@/tools/clue-board/art';
import * as clue from '@/tools/clue-board/model';
import * as odds from '@/tools/coc-dice/dice-odds/model';
import * as coinArt from '@/tools/coin-maker/art';
import * as coin from '@/tools/coin-maker/model';
import * as skyArt from '@/tools/constellation/art';
import * as sky from '@/tools/constellation/model';
import * as flagArt from '@/tools/flag-maker/art';
import * as flag from '@/tools/flag-maker/model';
import * as forensicArt from '@/tools/forensic-match/art';
import * as forensic from '@/tools/forensic-match/model';
import * as fortuneArt from '@/tools/fortune-slip/art';
import * as fortune from '@/tools/fortune-slip/model';
import * as glyphArt from '@/tools/glyph-maker/art';
import { makeAlphabet } from '@/tools/glyph-maker/glyphs';
import * as glyph from '@/tools/glyph-maker/model';
import * as log from '@/tools/log-stats/model';
import * as logic from '@/tools/logic-grid/model';
import * as newsArt from '@/tools/news-screen/art';
import * as news from '@/tools/news-screen/model';
import * as miniArt from '@/tools/paper-mini/art';
import { layoutPages } from '@/tools/paper-mini/layout';
import * as mini from '@/tools/paper-mini/model';
import * as clockArt from '@/tools/progress-clock/art';
import * as clock from '@/tools/progress-clock/model';
import * as radioArt from '@/tools/radio-puzzle/art';
import * as radio from '@/tools/radio-puzzle/model';
import * as recruitArt from '@/tools/recruit-post/art';
import * as recruit from '@/tools/recruit-post/model';
import * as spiritArt from '@/tools/spirit-board/art';
import * as spirit from '@/tools/spirit-board/model';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [
  logic,
  clue,
  bomb,
  radio,
  spirit,
  forensic,
  coin,
  flag,
  glyph,
  fortune,
  news,
  sky,
  clock,
  recruit,
  odds,
  bingo,
  mini,
  log,
] as unknown as Model[];

/** 每一個欄位都換成別的型別 */
const spoil = (v: unknown, bad: unknown): unknown =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).map((k) => [k, bad]))
    : bad;

describe.each(MODELS.map((m) => [m.TOOL_ID, m] as const))('%s 的內容', (_, m) => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it('壞掉的資料整理成可以用的', () => {
    for (const bad of [null, 'x', 7, [], {}]) expect(() => m.normalize(bad)).not.toThrow();
    for (const bad of [null, 'x', -1e99, Number.NaN, true, {}, [null, 'x', {}, []]]) {
      const once = m.normalize(spoil(m.initialDoc(), bad));
      expect(JSON.stringify(once)).not.toContain('NaN');
      expect(m.normalize(JSON.parse(JSON.stringify(once)))).toEqual(once);
    }
  });
});

const none = new Map();
const noImages = { get: () => undefined, shadow: () => undefined };
/** 每個工具的圖：數字都要是有限的 */
const PICTURES: [string, () => Picture[]][] = [
  [
    'clue-board',
    () =>
      clue.BOARDS.map((board) => clueArt.boardPicture({ ...clue.initialDoc(), board }, none, 9)),
  ],
  [
    'bomb-puzzle',
    () => {
      const d = bomb.initialDoc();
      const b = bomb.build(d);
      return [
        bombArt.answerPicture(d, b),
        ...bomb.pagesOf(d).map((k) => bombArt.manualPicture(d, b, k)),
      ];
    },
  ],
  ['radio-puzzle', () => [radioArt.tablePicture(radio.initialDoc())]],
  [
    'spirit-board',
    () =>
      (['latin', 'zhuyin', 'custom'] as const).map((letters) =>
        spiritArt.boardPicture({ ...spirit.initialDoc(), letters }),
      ),
  ],
  [
    'forensic-match',
    () =>
      forensic.KINDS.map((kind) =>
        forensicArt.forensicPicture({ ...forensic.initialDoc(), kind }, true),
      ),
  ],
  [
    'coin-maker',
    () => {
      const d = coin.initialDoc();
      return [
        ...coin.SHAPES.map((shape) =>
          coinArt.coinPicture({ ...d, coin: { ...d.coin, shape } }, 'front', none),
        ),
        coinArt.coinPicture(d, 'back', none),
        coinArt.notePicture(d, 'front', none),
        coinArt.notePicture(d, 'back', none),
      ];
    },
  ],
  [
    'flag-maker',
    () =>
      flag.DIVISIONS.flatMap((division) => [
        flagArt.flagPicture({ ...flag.initialDoc(), division }),
        flagArt.sheetPicture({ ...flag.initialDoc(), division }),
      ]),
  ],
  [
    'glyph-maker',
    () =>
      glyph.STYLES.flatMap((style) => {
        const d = { ...glyph.initialDoc(), style };
        const a = makeAlphabet(d);
        return [glyphArt.inscription(d, a), glyphArt.keyTable(d, a, glyphArt.knownSet(d))];
      }),
  ],
  [
    'fortune-slip',
    () =>
      (['temple', 'shrine', 'charm'] as const).map((kind) =>
        fortuneArt.fortunePicture({ ...fortune.initialDoc(), kind }),
      ),
  ],
  [
    'news-screen',
    () =>
      (['modern', 'nineties', 'mono'] as const).map((style) =>
        newsArt.newsFrame({ ...news.initialDoc(), style }, none, 1.3, null),
      ),
  ],
  ['constellation', () => [true, false].map((v) => skyArt.skyPicture(sky.initialDoc(), v))],
  [
    'progress-clock',
    () =>
      clock.KINDS.flatMap((kind) =>
        [2, 13, 24].map((size) =>
          clockArt.clockPicture({ ...clock.newClock(0), kind, size }, 'paper', 1),
        ),
      ),
  ],
  [
    'recruit-post',
    () =>
      (['portrait', 'square', 'wide'] as const).flatMap((size) =>
        (['fantasy', 'horror', 'neon', 'fresh', 'news'] as const).map((style) =>
          recruitArt.recruitPicture({ ...recruit.initialDoc(), size, style }, none),
        ),
      ),
  ],
  [
    'bingo-card',
    () =>
      bingoArt.pages(
        { ...bingo.initialDoc(), perPage: 2 },
        bingo.makeCards(bingo.initialDoc()).cards,
      ),
  ],
  [
    'paper-mini',
    () =>
      (['fold', 'slot', 'tent'] as const).map((base) => {
        const d = { ...mini.initialDoc(), base };
        return miniArt.pagePicture(d, layoutPages(d, miniArt.ratioOf(noImages)), 0, noImages);
      }),
  ],
];
it.each(PICTURES)('%s：畫得出來，座標都是數字', (_, make) => {
  for (const p of make()) {
    expect(p.width).toBeGreaterThan(50);
    expect(p.height).toBeGreaterThan(50);
    expect(p.items.length).toBeGreaterThan(0);
    /* NaN、Infinity 存成 JSON 會變成 null；寫進路徑會是文字 */
    expect(JSON.stringify(p.items)).not.toMatch(/:null|NaN|Infinity|undefined/);
  }
});
