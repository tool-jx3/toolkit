/** 2026-12-23 第六～八批新工具（18 個）共用的檢查：讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import * as labelArt from '@/tools/bottle-label/art';
import * as label from '@/tools/bottle-label/model';
import * as forumArt from '@/tools/forum-thread/art';
import * as forum from '@/tools/forum-thread/model';
import * as hexArt from '@/tools/hex-flower/art';
import * as hex from '@/tools/hex-flower/model';
import { cellsOf, PRESETS } from '@/tools/hex-flower/presets';
import * as overlay from '@/tools/hole-letter/overlay-cipher/model';
import * as screenArt from '@/tools/instrument-screen/art';
import * as screen from '@/tools/instrument-screen/model';
import * as lightArt from '@/tools/light-reveal/art';
import * as light from '@/tools/light-reveal/model';
import * as lockArt from '@/tools/lockpick/art';
import * as lock from '@/tools/lockpick/model';
import * as bagArt from '@/tools/party-bag/art';
import * as bag from '@/tools/party-bag/model';
import * as timerArt from '@/tools/phase-timer/art';
import * as timer from '@/tools/phase-timer/model';
import * as phoneArt from '@/tools/phone-puzzle/art';
import * as phone from '@/tools/phone-puzzle/model';
import * as pipeArt from '@/tools/pipe-puzzle/art';
import * as pipe from '@/tools/pipe-puzzle/model';
import { makePipes } from '@/tools/pipe-puzzle/rules';
import * as solo from '@/tools/solo-oracle/model';
import * as wheelArt from '@/tools/spin-wheel/art';
import * as wheel from '@/tools/spin-wheel/model';
import * as stereo from '@/tools/stereogram/model';
import * as tarotArt from '@/tools/tarot-deck/art';
import * as tarot from '@/tools/tarot-deck/model';
import * as tierArt from '@/tools/tier-list/art';
import * as tier from '@/tools/tier-list/model';
import * as trainArt from '@/tools/train-timetable/art';
import * as train from '@/tools/train-timetable/model';
import * as mapArt from '@/tools/treasure-map/art';
import * as map from '@/tools/treasure-map/model';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [
  lock,
  stereo,
  overlay,
  light,
  phone,
  pipe,
  tarot,
  forum,
  screen,
  map,
  label,
  train,
  tier,
  timer,
  wheel,
  solo,
  hex,
  bag,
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

const none = new Map<string, never>();
const PICTURES: [string, () => Picture[]][] = [
  ['lockpick', () => lock.build(lock.initialDoc()).map((b) => lockArt.answerPicture('鎖', b))],
  [
    'light-reveal',
    () =>
      light.LIGHTS.flatMap((l) =>
        light.SCENES.flatMap((scene) => {
          const d = { ...light.initialDoc(), light: l, scene };
          return [lightArt.wholePicture(d, none, true), lightArt.marksPicture(d)];
        }),
      ),
  ],
  [
    'phone-puzzle',
    () => [phoneArt.bookPicture(phone.initialDoc()), phoneArt.hostPicture(phone.initialDoc())],
  ],
  [
    'pipe-puzzle',
    () =>
      pipe.THEMES.flatMap((theme) => {
        const d = { ...pipe.initialDoc(), theme };
        const p = makePipes(d);
        return [pipeArt.pipesPicture(d, p, true), pipeArt.pipesPicture(d, p, false)];
      }),
  ],
  [
    'tarot-deck',
    () =>
      tarot.STYLES.flatMap((style) => {
        const d = { ...tarot.initialDoc(), style };
        return [
          ...d.cards.map((_, i) => tarotArt.cardPicture(d, i)),
          tarotArt.backPicture(d),
          tarotArt.deckPicture(d),
          ...tarot.SPREAD_IDS.map((spread) => tarotArt.spreadPicture({ ...d, spread })),
          ...[0, 1, 1.4, 2.8].map((t) => tarotArt.flipPicture(d, d.drawn[0]!, t)),
        ];
      }),
  ],
  [
    'forum-thread',
    () =>
      forum.STYLES.flatMap((style) =>
        [1, 3, 99].map((n) =>
          forumArt.forumPicture(
            { ...forum.initialDoc(), style },
            Math.min(n, forum.initialDoc().posts.length),
          ),
        ),
      ),
  ],
  [
    'instrument-screen',
    () =>
      screen.KINDS.flatMap((kind) =>
        [0, 0.01, 3.3, 7, 11.99].map((t) =>
          screenArt.screenPicture({ ...screen.initialDoc(), kind }, t),
        ),
      ),
  ],
  [
    'treasure-map',
    () =>
      map.PAPERS.flatMap((paper) => {
        const d = { ...map.initialDoc(), paper, pieces: '6' as const, burn: true };
        return [
          mapArt.mapPicture(d),
          mapArt.mapPicture(d, true),
          mapArt.piecePicture(d, 0),
          mapArt.piecePicture(d, 5),
        ];
      }),
  ],
  [
    'bottle-label',
    () =>
      label.STYLES.flatMap((style) =>
        label.BOTTLES.flatMap((bottle) => {
          const d = { ...label.initialDoc(), ...label.PRESET[style], style, bottle };
          return [labelArt.labelPicture(d), labelArt.bottlePicture(d)];
        }),
      ),
  ],
  [
    'train-timetable',
    () => train.VIEWS.map((view) => trainArt.timetablePicture(train.initialDoc(), view)),
  ],
  [
    'tier-list',
    () => [
      tierArt.tierPicture(tier.initialDoc()),
      tierArt.tierPicture({ ...tier.initialDoc(), tiers: [] }),
    ],
  ],
  [
    'phase-timer',
    () => [
      timerArt.schedulePicture(timer.initialDoc(), true),
      timerArt.schedulePicture({ ...timer.initialDoc(), phases: [] }, false),
    ],
  ],
  [
    'spin-wheel',
    () =>
      wheel.THEMES.flatMap((theme) => [
        wheelArt.wheelPicture({ ...wheel.initialDoc(), theme }, 77, '結果'),
        wheelArt.wheelPicture({ ...wheel.initialDoc(), theme, list: '' }, 0),
        wheelArt.gifPicture({ ...wheel.initialDoc(), theme }, 2.5),
      ]),
  ],
  [
    'hex-flower',
    () =>
      hex.EDGES.flatMap((edge) => [
        hexArt.flowerPicture({ ...hex.initialDoc(), edge }, true),
        hexArt.flowerPicture({ ...hex.initialDoc(), edge }, false),
      ]),
  ],
  [
    'party-bag',
    () => [
      bagArt.bagPicture(bag.initialDoc()),
      bagArt.bagPicture({ ...bag.initialDoc(), people: [], items: [] }),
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
it('六角花的範例都是十九格、都有字', () => {
  for (const p of Object.values(PRESETS)) {
    const cells = cellsOf(p.cells);
    expect(cells).toHaveLength(19);
    for (const c of cells) expect(c.text && c.color !== '#d9d4c7').toBeTruthy();
  }
});
