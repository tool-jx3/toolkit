/** 2026-12-23 第九～十一批新工具（18 個）共用的檢查：讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import * as balanceArt from '@/tools/balance-puzzle/art';
import * as balance from '@/tools/balance-puzzle/model';
import * as boardArt from '@/tools/board-game/art';
import * as board from '@/tools/board-game/model';
import { gridOf, setupOf } from '@/tools/board-game/rules';
import * as bookArt from '@/tools/book-cover/art';
import * as book from '@/tools/book-cover/model';
import * as pageArt from '@/tools/browser-page/art';
import * as page from '@/tools/browser-page/model';
import * as calendarArt from '@/tools/calendar-prop/art';
import * as calendar from '@/tools/calendar-prop/model';
import * as certArt from '@/tools/certificate/art';
import * as cert from '@/tools/certificate/model';
import * as areaArt from '@/tools/grid-maker/area-marker/art';
import * as area from '@/tools/grid-maker/area-marker/model';
import * as medicalArt from '@/tools/medical-file/art';
import * as medical from '@/tools/medical-file/model';
import * as melodyArt from '@/tools/melody-puzzle/art';
import * as melody from '@/tools/melody-puzzle/model';
import * as signArt from '@/tools/notice-sign/art';
import * as sign from '@/tools/notice-sign/model';
import * as npcArt from '@/tools/npc-names/npc-sketch/art';
import * as npc from '@/tools/npc-names/npc-sketch/model';
import * as letterArt from '@/tools/secret-letter/art';
import * as letter from '@/tools/secret-letter/model';
import * as skyArt from '@/tools/sky-almanac/art';
import * as sky from '@/tools/sky-almanac/model';
import { dayOf, momentOf, monthDays } from '@/tools/sky-almanac/sky';
import * as slideArt from '@/tools/slide-puzzle/art';
import * as slide from '@/tools/slide-puzzle/model';
import { makeSlide } from '@/tools/slide-puzzle/rules';
import * as sound from '@/tools/sound-board/model';
import * as stainArt from '@/tools/stain-maker/art';
import * as stain from '@/tools/stain-maker/model';
import * as tileArt from '@/tools/tile-lights/art';
import * as tile from '@/tools/tile-lights/model';
import { makeLights } from '@/tools/tile-lights/rules';
import * as weather from '@/tools/weather-overlay/model';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [
  area,
  balance,
  board,
  book,
  page,
  calendar,
  cert,
  medical,
  melody,
  sign,
  npc,
  letter,
  sky,
  slide,
  sound,
  stain,
  tile,
  weather,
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
    'slide-puzzle',
    () =>
      slide.THEMES.flatMap((theme) => {
        const d = { ...slide.initialDoc(), theme, stones: 1 };
        const s = makeSlide({ ...d, size: Number(d.size) });
        return [slideArt.slidePicture(d, s, true), slideArt.slidePicture(d, s, false)];
      }),
  ],
  [
    'tile-lights',
    () =>
      tile.THEMES.flatMap((theme) => {
        const d = { ...tile.initialDoc(), theme, holes: 2 };
        const s = makeLights(d);
        return [tileArt.lightsPicture(d, s, true), tileArt.lightsPicture(d, s, false)];
      }),
  ],
  [
    'melody-puzzle',
    () =>
      melody.PAPERS.flatMap((paper) =>
        melody.SYMBOL_SETS.flatMap((symbols) => {
          const d = { ...melody.initialDoc(), paper, symbols };
          return [
            ...melody.SCORES.map((k) => melodyArt.scorePicture(d, k)),
            melodyArt.scorePicture({ ...d, score: '' }, 'staff'),
            melodyArt.legendPicture(d),
          ];
        }),
      ),
  ],
  [
    'board-game',
    () =>
      (['chess', 'xiangqi', 'go', 'shogi'] as const).flatMap((kind) =>
        board.LOOKS.flatMap((look) =>
          (['9', '19'] as const).flatMap((go) => {
            const d = {
              ...board.initialDoc(),
              kind,
              look,
              go,
              flip: go === '19',
              ...setupOf(kind, go, 'puzzle'),
              marks: board.MARKS.map((m, at) => ({ at, kind: m })),
            };
            expect(d.cells).toHaveLength(gridOf(kind, go).w * gridOf(kind, go).h);
            return [boardArt.boardPicture(d, 'plain'), boardArt.boardPicture(d, 'answer')];
          }),
        ),
      ),
  ],
  [
    'secret-letter',
    () =>
      letter.PAPERS.flatMap((paper) => {
        const d = { ...letter.initialDoc(), paper };
        return [letterArt.envelopePicture(d, d.letters[0]!), letterArt.tablePicture(d)];
      }),
  ],
  [
    'balance-puzzle',
    () =>
      balance.THINGS.flatMap((thing) =>
        [3, 9, 13].flatMap((count) => {
          const d = { ...balance.initialDoc(), thing, count, fake: 'unknown' as const };
          return [balanceArt.puzzlePicture(d), balanceArt.answerPicture(d)];
        }),
      ),
  ],
  [
    'certificate',
    () =>
      cert.STYLES.flatMap((style) =>
        [0, 100].map((wear) =>
          certArt.certPicture({ ...cert.initialDoc(), ...cert.PRESET[style], style, wear }),
        ),
      ),
  ],
  [
    'medical-file',
    () =>
      medical.KINDS.flatMap((kind) => [
        medicalArt.medicalPicture({ ...medical.initialDoc(), ...medical.PRESET[kind], kind }),
        medicalArt.medicalPicture({
          ...medical.initialDoc(),
          kind,
          fields: '',
          body: '',
          marks: [],
          wear: 100,
        }),
      ]),
  ],
  [
    'browser-page',
    () =>
      page.KINDS.flatMap((kind) =>
        page.DEVICES.flatMap((device) =>
          [true, false].map((dark) =>
            pageArt.pagePicture({ ...page.initialDoc(), ...page.PRESET[kind], kind, device, dark }),
          ),
        ),
      ),
  ],
  [
    'notice-sign',
    () => [
      ...sign.STYLES.map((style) =>
        signArt.signPicture({ ...sign.initialDoc(), ...sign.PRESET[style], style }),
      ),
      ...sign.ICONS.map((icon) => signArt.signPicture({ ...sign.initialDoc(), icon })),
    ],
  ],
  [
    'calendar-prop',
    () =>
      calendar.MODES.flatMap((mode) =>
        calendar.LOOKS.flatMap((look) =>
          calendar.TOPS.map((top) =>
            calendarArt.calendarPicture({ ...calendar.initialDoc(), mode, look, top }),
          ),
        ),
      ),
  ],
  [
    'book-cover',
    () =>
      book.KINDS.flatMap((kind) => {
        const d = book.initialDoc();
        book.changeKind(d, kind);
        return [
          bookArt.frontPicture(d, null),
          bookArt.spinePicture(d),
          bookArt.spreadPicture(d, null),
          bookArt.standingPicture(d, null),
        ];
      }),
  ],
  [
    'stain-maker',
    () =>
      stain.KINDS.flatMap((kind) =>
        [1, 2, 3].map((seed) => stainArt.singlePicture(stain.makeStain(kind, { seed }))),
      ).concat(
        stainArt.sheetPicture(stain.makeStain('splat')),
        stainArt.overPicture(stain.initialDoc(), null),
      ),
  ],
  [
    'sky-almanac',
    () =>
      ['taipei', 'boston', 'tromso', 'sydney'].flatMap((place) => {
        const d = { ...sky.initialDoc(), place, year: 2026, month: 6, day: 21, lunar: true };
        const day = dayOf(d);
        return [
          ...[0, 360, 720, 1100, 1439].map((m) =>
            skyArt.dayPicture(d, day, momentOf(d, day.start, m)),
          ),
          skyArt.monthPicture(d, monthDays(d)),
        ];
      }),
  ],
  [
    'npc-sketch',
    () =>
      npc.ERAS.flatMap((era) =>
        [1, 2, 3, 4].flatMap((seed) => {
          const n = npc.rollNpc(era, 'any', seed);
          return [npcArt.cardPicture(n, true), npcArt.cardPicture(n, false)];
        }),
      ),
  ],
  [
    'area-marker',
    () => [
      ...area.AREA_KINDS.flatMap((kind) =>
        area.THEMES.map((theme) => areaArt.areaPicture({ ...area.initialDoc(), kind, theme })),
      ),
      ...area.LOOKS.flatMap((look) => [
        areaArt.marksPicture({ ...area.initialDoc(), look }),
        ...areaArt.markPages({ ...area.initialDoc(), look }),
      ]),
    ],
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
