/**
 * 十種風格的顏色與字型，以及從它們算出來的整組顏色（Paint）。
 *
 * 霓虹、夕陽、黑白、街機、柔光玻璃的四個顏色沿用 z00mggwp/obs-overlay-wizard（MIT；UPSTREAM_LICENSE），名稱與畫法是本站的；
 * 古書、深海、終端機、調查檔案、魔法少女是本站自己設計的。畫法在 art.ts（背景與裝飾）與 sheet.ts（字與框的樣式）。
 */
import type { LookId, SceneSpec } from './spec';

export interface Face {
  family: string;
  weight: number;
}

export interface Look {
  /** 主色、副色、底色、字色 */
  main: string;
  sub: string;
  ground: string;
  ink: string;
  /** 標題（先英數、再中文） */
  title: readonly Face[];
  /** 本文、名單、名字條 */
  body: readonly Face[];
  /** 倒數與時鐘的數字 */
  digits: Face;
  /** 標題的字級（一行放不下時縮小） */
  titleSize: number;
  countSize: number;
  /** 框的圓角：大、小（px） */
  radius: readonly [number, number];
  /** 整面的畫面：外圍的裝飾（外框、紙邊、面板）上、下佔掉的高度 */
  pad: readonly [number, number];
  /** 整面的畫面：一行字最寬 */
  room: number;
}

const SANS: Face = { family: 'Noto Sans TC', weight: 700 };
const SERIF: Face = { family: 'Noto Serif TC', weight: 600 };

export const LOOKS: Record<LookId, Look> = {
  tome: {
    main: '#8c2f2a',
    sub: '#8a6420',
    ground: '#ead9b5',
    ink: '#3a2618',
    title: [
      { family: 'Cinzel', weight: 700 },
      { family: 'Noto Serif TC', weight: 900 },
    ],
    body: [SERIF],
    digits: { family: 'Cinzel', weight: 700 },
    titleSize: 136,
    countSize: 112,
    radius: [4, 3],
    pad: [74, 50],
    room: 1480,
  },
  abyss: {
    main: '#5fd6c4',
    sub: '#d9b56a',
    ground: '#03161c',
    ink: '#dff3ef',
    title: [
      { family: 'Cormorant Garamond', weight: 700 },
      { family: 'Noto Serif TC', weight: 700 },
    ],
    body: [SERIF],
    digits: { family: 'Cormorant Garamond', weight: 600 },
    titleSize: 142,
    countSize: 136,
    radius: [10, 6],
    pad: [30, 0],
    room: 1560,
  },
  terminal: {
    main: '#ffb43a',
    sub: '#7fe08f',
    ground: '#0b0a06',
    ink: '#ffe3ab',
    title: [
      { family: 'Share Tech Mono', weight: 400 },
      { family: 'LXGW WenKai Mono TC', weight: 700 },
    ],
    body: [
      { family: 'Share Tech Mono', weight: 400 },
      { family: 'LXGW WenKai Mono TC', weight: 400 },
    ],
    digits: { family: 'Share Tech Mono', weight: 400 },
    titleSize: 124,
    countSize: 124,
    radius: [0, 0],
    pad: [60, 0],
    room: 1480,
  },
  dossier: {
    main: '#b3322a',
    sub: '#2f5d73',
    ground: '#c7ae80',
    ink: '#2a241b',
    title: [
      { family: 'Special Elite', weight: 400 },
      { family: 'Noto Serif TC', weight: 900 },
    ],
    body: [{ family: 'Cactus Classical Serif', weight: 400 }],
    digits: { family: 'Special Elite', weight: 400 },
    titleSize: 124,
    countSize: 112,
    radius: [4, 3],
    pad: [130, 70],
    room: 1280,
  },
  neon: {
    main: '#a855f7',
    sub: '#22d3ee',
    ground: '#07060d',
    ink: '#f5f3ff',
    title: [
      { family: 'Orbitron', weight: 800 },
      { family: 'Noto Sans TC', weight: 900 },
    ],
    body: [SANS],
    digits: { family: 'Orbitron', weight: 700 },
    titleSize: 144,
    countSize: 116,
    radius: [20, 8],
    pad: [30, 0],
    room: 1560,
  },
  sunset: {
    main: '#fb7185',
    sub: '#fbbf24',
    ground: '#1a0b16',
    ink: '#fff7ed',
    title: [
      { family: 'Poppins', weight: 700 },
      { family: 'Chocolate Classical Sans', weight: 400 },
    ],
    body: [{ family: 'Chocolate Classical Sans', weight: 400 }],
    digits: { family: 'Poppins', weight: 700 },
    titleSize: 146,
    countSize: 120,
    radius: [24, 12],
    pad: [30, 0],
    room: 1560,
  },
  mono: {
    main: '#fafafa',
    sub: '#a3a3a3',
    ground: '#0a0a0a',
    ink: '#fafafa',
    title: [
      { family: 'Oswald', weight: 700 },
      { family: 'Noto Sans TC', weight: 900 },
    ],
    body: [SANS],
    digits: { family: 'Oswald', weight: 700 },
    titleSize: 176,
    countSize: 132,
    radius: [0, 0],
    pad: [140, 40],
    room: 1560,
  },
  retro: {
    main: '#4ade80',
    sub: '#f472b6',
    ground: '#0b1020',
    ink: '#e2f5e9',
    title: [
      { family: 'Press Start 2P', weight: 400 },
      { family: 'Noto Sans TC', weight: 900 },
    ],
    body: [SANS],
    digits: { family: 'Press Start 2P', weight: 400 },
    titleSize: 124,
    countSize: 86,
    radius: [0, 0],
    pad: [40, 60],
    room: 1560,
  },
  glass: {
    main: '#60a5fa',
    sub: '#c084fc',
    ground: '#0f172a',
    ink: '#f8fafc',
    title: [
      { family: 'Poppins', weight: 600 },
      { family: 'Huninn', weight: 400 },
    ],
    body: [{ family: 'Huninn', weight: 400 }],
    digits: { family: 'Poppins', weight: 600 },
    titleSize: 134,
    countSize: 116,
    radius: [28, 12],
    pad: [90, 60],
    room: 1480,
  },
  magical: {
    main: '#d4317a',
    sub: '#7f53cc',
    ground: '#ffe8f3',
    ink: '#55244a',
    title: [
      { family: 'Poppins', weight: 700 },
      { family: 'Huninn', weight: 400 },
    ],
    body: [{ family: 'Huninn', weight: 400 }],
    digits: { family: 'M PLUS Rounded 1c', weight: 800 },
    titleSize: 140,
    countSize: 120,
    radius: [26, 14],
    pad: [150, 70],
    room: 1440,
  },
};

/** 沒有網路、字型載不到時的替代字型（電腦上的繁中字型） */
export const BACKUP_FONTS =
  "'Noto Sans TC','PingFang TC','Microsoft JhengHei','Noto Sans CJK TC',sans-serif";
const BACKUP_SERIF = "'Noto Serif TC','Songti TC','PMingLiU','Noto Serif CJK TC',serif";
const SERIF_LOOKS: readonly LookId[] = ['tome', 'abyss', 'dossier'];

export interface FaceSet {
  title: readonly Face[];
  body: readonly Face[];
  digits: Face;
  /** 標題、本文的 font-weight */
  titleWeight: number;
  bodyWeight: number;
}

const heaviest = (list: readonly Face[]) => Math.max(...list.map((f) => f.weight));

/**
 * 這個場景的字型：使用者選了字型時放在標題與本文的最前面（倒數與時鐘的數字照風格），
 * 風格的字型留在後面，選的字型沒有的字（例如英文字型配中文）由它們補。
 */
export function facesOf(spec: Pick<SceneSpec, 'look' | 'font'>): FaceSet {
  const { title, body, digits } = LOOKS[spec.look];
  if (!spec.font)
    return { title, body, digits, titleWeight: heaviest(title), bodyWeight: heaviest(body) };
  const { family, weight } = spec.font;
  const mine = (rest: readonly Face[]) => [
    { family, weight },
    ...rest.filter((f) => f.family !== family),
  ];
  return { title: mine(title), body: mine(body), digits, titleWeight: weight, bodyWeight: weight };
}

/** CSS 的 font-family */
export function familyList(faces: readonly Face[], look: LookId): string {
  const backup = SERIF_LOOKS.includes(look) ? BACKUP_SERIF : BACKUP_FONTS;
  return `${faces.map((f) => `"${f.family}"`).join(',')},${backup}`;
}

/** 要從 Google Fonts 載入的字型 → css2 的網址；沒有時 null。電腦上的字型不載入 */
export function fontSheetUrl(spec: Pick<SceneSpec, 'look' | 'font'>): string | null {
  const set = facesOf(spec);
  const local = spec.font && !spec.font.web ? spec.font.family : null;
  const weights = new Map<string, Set<number>>();
  for (const f of [...set.title, ...set.body, set.digits]) {
    if (f.family === local) continue;
    const w = weights.get(f.family) ?? new Set<number>();
    weights.set(f.family, w.add(f.weight));
  }
  if (!weights.size) return null;
  const parts = [...weights].map(
    ([family, set2]) =>
      `family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@${[...set2].sort((a, b) => a - b).join(';')}`,
  );
  return `https://fonts.googleapis.com/css2?${parts.join('&')}&display=swap`;
}

/* ---------- 顏色 ---------- */

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** #rrggbb＋不透明度 → rgba() */
export const veil = (hex: string, alpha: number): string => `rgba(${rgb(hex).join(',')},${alpha})`;

/** 兩色混合（t＝0 是 from、1 是 to） */
export function blend(from: string, to: string, t: number): string {
  const b = rgb(to);
  return `#${rgb(from)
    .map((v, i) =>
      Math.round(v + (b[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const light = (hex: string): number => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string): number => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** 放在 back 上看得清楚的字色：want 對比不到 min 時往深或往淺調 */
export function readable(want: string, back: string, min = 4.5): string {
  if (contrast(want, back) >= min) return want;
  const goal = light(back) > 0.18 ? '#000000' : '#ffffff';
  for (let t = 0.1; t < 1; t += 0.1) {
    const c = blend(want, goal, t);
    if (contrast(c, back) >= min) return c;
  }
  return goal;
}

export interface Paint {
  main: string;
  sub: string;
  ground: string;
  ink: string;
  /** 放在主色、副色塊上的字 */
  onMain: string;
  onSub: string;
  /** 當字用的主色、副色（對底色 ≥ 4.5） */
  mainInk: string;
  subInk: string;
  /** 淡的底色字（說明） */
  soft: string;
  light: boolean;
}

export function paintOf(spec: Pick<SceneSpec, 'look' | 'accent'>): Paint {
  const look = LOOKS[spec.look];
  const main = spec.accent || look.main;
  return {
    main,
    sub: look.sub,
    ground: look.ground,
    ink: look.ink,
    onMain: contrast(main, '#ffffff') >= contrast(main, '#111111') ? '#ffffff' : '#111111',
    onSub: contrast(look.sub, '#ffffff') >= contrast(look.sub, '#111111') ? '#ffffff' : '#111111',
    mainInk: readable(main, look.ground),
    subInk: readable(look.sub, look.ground),
    soft: blend(look.ink, look.ground, 0.22),
    light: light(look.ground) > 0.3,
  };
}
