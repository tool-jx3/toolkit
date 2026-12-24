/**
 * 自己的參考圖（規格 3.9）：分類、挑哪幾張一起貼給 AI、每張負責什麼的說法、請 AI 拆圖的提示詞。純資料。
 */
import type { AssetImageRef } from '@/core/assets';

export const REF_KINDS = [
  'chara',
  'hair',
  'wear',
  'shoes',
  'extra',
  'pose',
  'scene',
  'style',
] as const;
export type RefKind = (typeof REF_KINDS)[number];
/** 貼上去的順序就是 REF_KINDS 的順序 */
export const REF_ZH: Record<RefKind, string> = {
  chara: '角色',
  hair: '頭髮',
  wear: '服裝',
  shoes: '鞋子',
  extra: '配件',
  pose: '姿勢',
  scene: '場景',
  style: '畫風',
};
const REF_EN: Record<RefKind, string> = {
  chara: 'character',
  hair: 'hair',
  wear: 'outfit',
  shoes: 'shoes',
  extra: 'accessory',
  pose: 'pose',
  scene: 'setting',
  style: 'art style',
};
export const MAX_REFS = 60;
/** 這一頁自己畫的：設定圖當角色、人偶當姿勢 */
export const OWN = '@own';

export interface Ref {
  id: string;
  kind: RefKind;
  image: AssetImageRef;
  name: string;
  /** 用空格隔開 */
  tags: string;
  /** 重點：只看哪裡（寫進提示詞） */
  note: string;
}
/** 每一類最多挑一張；值是 Ref 的 id 或 OWN */
export type Picks = Partial<Record<RefKind, string>>;
/** 要一起貼的一張 */
export interface Given {
  kind: RefKind;
  /** null＝這一頁自己畫的 */
  ref: Ref | null;
}
export const givenOf = (d: { refs: readonly Ref[]; picks: Picks }): Given[] =>
  REF_KINDS.flatMap((kind): Given[] => {
    const id = d.picks[kind];
    if (!id) return [];
    if (id === OWN) return [{ kind, ref: null }];
    const ref = d.refs.find((r) => r.id === id);
    return ref ? [{ kind, ref }] : [];
  });

export const tagsOf = (r: Pick<Ref, 'tags'>): string[] =>
  r.tags.split(/[\s,，、#＃]+/u).filter(Boolean);
/** 每個詞都要找得到：名字、標籤、重點、分類 */
export function findRefs(list: readonly Ref[], kind: RefKind | '', query: string): Ref[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((r) => {
    if (kind && r.kind !== kind) return false;
    const all = [r.name, r.tags, r.note, REF_ZH[r.kind]].join(' ').toLowerCase();
    return words.every((w) => all.includes(w));
  });
}

/** 提示詞裡的一段：哪些由圖決定，文字就不寫 */
export type Part =
  | 'who'
  | 'hair'
  | 'face'
  | 'wear'
  | 'shoes'
  | 'extras'
  | 'pose'
  | 'backdrop'
  | 'style';
const COVERS: Record<RefKind, readonly Part[]> = {
  chara: ['who', 'hair', 'face', 'wear', 'shoes', 'extras'],
  hair: ['hair'],
  wear: ['wear', 'shoes'],
  shoes: ['shoes'],
  extra: ['extras'],
  pose: ['pose'],
  scene: ['backdrop'],
  style: ['style'],
};
/** 自己畫的圖和文字說的是同一件事，兩邊都寫 */
export const coveredBy = (list: readonly Given[]): ReadonlySet<Part> =>
  new Set(list.flatMap((g) => (g.ref ? COVERS[g.kind] : [])));

type Pair = readonly [zh: string, en: string];
/** 這張圖負責什麼。別的圖管到的部分不說 */
function duty(kind: RefKind, has: ReadonlySet<RefKind>): Pair {
  const parts = (
    list: readonly (readonly [zh: string, en: string, by: RefKind | null])[],
  ): Pair => {
    const v = list.filter(([, , by]) => !by || !has.has(by));
    return [v.map((x) => x[0]).join('、'), v.map((x) => x[1]).join(', ')];
  };
  switch (kind) {
    case 'chara': {
      const [zh, en] = parts([
        ['臉', 'face', null],
        ['體型', 'body type', null],
        ['膚色', 'skin tone', null],
        ['髮型', 'hairstyle', 'hair'],
        ['服裝', 'outfit', 'wear'],
        ['鞋子', 'shoes', has.has('wear') ? 'wear' : 'shoes'],
        ['配件', 'accessories', 'extra'],
      ]);
      return [`${zh}都照這張`, `keep the ${en} from this image`];
    }
    case 'hair':
      return [
        '只看髮型和髮色，不要畫出這張圖的人',
        'use only the hairstyle and hair color; do not draw the person in it',
      ];
    case 'wear': {
      const [zh, en] = parts([
        ['款式', 'cut', null],
        ['布料', 'fabric', null],
        ['配色', 'colors', null],
      ]);
      return has.has('shoes')
        ? [
            `只看衣服的${zh}，鞋子不照這張`,
            `use only the ${en} of the clothes; ignore the shoes in it`,
          ]
        : [`只看衣服和鞋子的${zh}`, `use only the ${en} of the clothes and shoes`];
    }
    case 'shoes':
      return has.has('wear')
        ? [
            '只看鞋子，取代服裝圖裡的鞋子',
            'use only the shoes, replacing the ones in the outfit image',
          ]
        : ['只看鞋子', 'use only the shoes'];
    case 'extra':
      return [
        '只看配件，讓角色戴著或拿著',
        'use only the accessory, worn or held by the character',
      ];
    case 'pose':
      return [
        '只看姿勢、手腳的位置、頭的方向和鏡頭，不要畫出圖裡的人或人偶',
        'use only the pose, limb positions, head direction and camera; do not draw the person or mannequin in it',
      ];
    case 'scene':
      return [
        '只看地點和擺設，拿來當背景，不要畫出圖裡的人',
        'use only the place and its set dressing as the background; do not draw any people in it',
      ];
    case 'style':
      return [
        '只看線條、上色和質感，不要畫出圖裡的東西',
        'use only the line work, coloring and texture; do not draw its subject',
      ];
  }
}
const clean = (s: string) => s.trim().replace(/[。．.，,；;\s]+$/u, '');
/** 每張圖一行：[標題, 內容] */
export function refLines(
  list: readonly Given[],
  board: boolean,
): { zh: [string, string][]; en: [string, string][] } {
  if (!list.length) return { zh: [], en: [] };
  const has = new Set(list.map((g) => g.kind));
  const n = list.length;
  const one = board && n > 1;
  const zh: [string, string][] = [
    [
      '參考圖',
      one
        ? `一起貼上的是一張拼圖，裡面有 ${n} 格，左上角有編號。每一格都是同一個角色的設定，不是不同的人；格子、編號和字不要畫出來`
        : `一起貼上 ${n} 張圖。${n > 1 ? '全部都是同一個角色的設定，不是不同的人' : '照這張圖的設定畫'}`,
    ],
  ];
  const en: [string, string][] = [
    [
      'Reference images',
      one
        ? `the attached image is one board with ${n} numbered panels. Every panel describes the same single character, not different people; do not draw the panels, numbers or labels`
        : n > 1
          ? `${n} images are attached. They all describe the same single character, not different people`
          : 'one image is attached. Follow it for the part listed below',
    ],
  ];
  list.forEach((g, i) => {
    const [a, b] = duty(g.kind, has);
    const note = clean(g.ref?.note ?? '');
    zh.push([
      `${one ? `${i + 1} 號` : `第 ${i + 1} 張`}（${REF_ZH[g.kind]}）`,
      note ? `${a}。重點：${note}` : a,
    ]);
    en.push([
      `${one ? 'Panel' : 'Image'} ${i + 1} (${REF_EN[g.kind]})`,
      note ? `${b}. Focus: ${note}` : b,
    ]);
  });
  return { zh, en };
}

/* ---------- 請 AI 把一張圖拆開 ---------- */

export const TEAR_KINDS = ['hair', 'wear', 'shoes', 'extra', 'pose', 'scene'] as const;
export type TearKind = (typeof TEAR_KINDS)[number];
const SAME: Pair = [
  '款式、長度、顏色和圖上看得到的細節都要一樣，被遮住的地方照合理的做法補完。純白背景，四周留白，不要文字和浮水印。',
  'Match the shape, length, colors and every visible detail exactly, and complete the hidden parts in a plausible way. Plain white background, margin on all sides, no text or watermark.',
];
const TEAR: Record<TearKind, Pair> = {
  hair: [
    `從我貼的圖裡，只把髮型單獨畫出來：同一顆沒有五官的素色人頭，並排畫正面、側面、背面。${SAME[0]}`,
    `From the attached image, isolate only the hairstyle: draw it on the same plain featureless head in front, side and back views, side by side. ${SAME[1]}`,
  ],
  wear: [
    `從我貼的圖裡，只把整套服裝單獨畫出來：不要畫出穿的人，衣服撐開成立體的樣子，並排畫正面和背面，鞋子放在旁邊。${SAME[0]}`,
    `From the attached image, isolate only the full outfit: no wearer, the clothes filled out as if on an invisible mannequin, front and back views side by side, with the shoes next to them. ${SAME[1]}`,
  ],
  shoes: [
    `從我貼的圖裡，只把鞋子單獨畫出來：一雙，一張斜前方、一張正側面。${SAME[0]}`,
    `From the attached image, isolate only the shoes: the pair in a three-quarter view and in profile. ${SAME[1]}`,
  ],
  extra: [
    `從我貼的圖裡，把帽子、首飾、包包、武器這些配件一件一件分開畫，整齊排列，不要畫出人。${SAME[0]}`,
    `From the attached image, draw every accessory such as hats, jewelry, bags and weapons separately in a tidy grid, without the wearer. ${SAME[1]}`,
  ],
  pose: [
    '從我貼的圖裡，只留下姿勢：把人換成灰色、沒有五官和衣服細節的素體人偶，手腳的位置、身體的重心、頭的方向和鏡頭角度都不要變。純白背景，全身入鏡，不要文字和浮水印。',
    'From the attached image, keep only the pose: replace the person with a plain gray featureless mannequin, without changing the limb positions, balance, head direction or camera angle. Plain white background, full body in frame, no text or watermark.',
  ],
  scene: [
    '從我貼的圖裡，把人拿掉，只留下場景：被遮住的背景照周圍的樣子補完，鏡頭角度、光線和擺設都不要變。不要文字和浮水印。',
    'From the attached image, remove all people and keep only the setting: fill in the covered background to match its surroundings, without changing the camera angle, lighting or set dressing. No text or watermark.',
  ],
};
export const tearPrompt = (kind: TearKind, zh: boolean): string => TEAR[kind][zh ? 0 : 1];
