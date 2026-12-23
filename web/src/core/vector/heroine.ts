/**
 * 魔法少女的小人（2026-12-23，變身演出、魔法少女設定、動畫標題卡沒放立繪時用）：本站自己畫的平面風格，
 * 髮型、髮色、服裝的兩個顏色、象徵與武器都能換。站在 (0, 0) 上面：腳底 y＝300、頭頂約 −300，寬約 ±190。純資料。
 */
import { bow, type CharmId, charm, frill, twinkle } from './charms';
import type { Shape } from './index';
import { circle, line, mix, path, rect } from './kit';

export const HAIRS = ['twin', 'long', 'bob', 'pony', 'curl'] as const;
export type HairId = (typeof HAIRS)[number];
export const WEAPONS = [
  'staff',
  'sword',
  'spear',
  'scythe',
  'hammer',
  'bow',
  'parasol',
  'book',
  'none',
] as const;
export type WeaponId = (typeof WEAPONS)[number];
export const HAIR_LABEL: Record<HairId, string> = {
  twin: '雙馬尾',
  long: '長直髮',
  bob: '短髮',
  pony: '馬尾',
  curl: '捲捲雙馬尾',
};
export const WEAPON_LABEL: Record<WeaponId, string> = {
  staff: '魔杖',
  sword: '劍',
  spear: '長槍',
  scythe: '鐮刀',
  hammer: '大槌',
  bow: '弓',
  parasol: '陽傘',
  book: '魔法書',
  none: '空手',
};

export interface HeroineLook {
  hair: HairId;
  hairColor: string;
  main: string;
  sub: string;
  charm: CharmId;
  weapon: WeaponId;
}

export const SKIN = '#fbe3d3';
const GOLD = '#e9bd55';

/** 拿在右手（畫面左邊）的長柄：中心 (0, 0) 是手握的地方 */
function weapon(l: HeroineLook): Shape[] {
  const { main, sub } = l;
  const steel = '#e8edf6';
  const edge = '#a9b4cc';
  const pole = (top: number, bottom: number, color = GOLD): Shape[] => [
    line(0, top, 0, bottom, { stroke: mix(color, '#5a3410', 0.35), width: 10, cap: 'round' }),
    line(-1.5, top, -1.5, bottom, { stroke: color, width: 5, cap: 'round' }),
  ];
  switch (l.weapon) {
    case 'staff':
      return [
        ...pole(-120, 170),
        circle(0, 172, 9, { fill: main }),
        circle(0, -172, 47, { stroke: mix(GOLD, '#5a3410', 0.3), width: 11 }),
        circle(0, -172, 47, { stroke: GOLD, width: 6 }),
        charm(l.charm, 0, -172, 58, { fill: main, stroke: '#ffffff', width: 5 }),
        path(
          'M-46 -160C-78 -176 -92 -204 -92 -226C-74 -214 -56 -204 -44 -186ZM46 -160C78 -176 92 -204 92 -226C74 -214 56 -204 44 -186Z',
          { fill: '#ffffff', stroke: mix(sub, '#ffffff', 0.3), width: 3 },
        ),
        bow(0, -112, 52, sub, { tails: 70 }),
      ];
    case 'sword':
      return [
        path('M-13 -26L-15 -214L0 -244L15 -214L13 -26Z', {
          fill: steel,
          stroke: edge,
          width: 2.5,
          join: 'round',
        }),
        path('M0 -26L0 -238', { stroke: mix(main, '#ffffff', 0.4), width: 5 }),
        path('M-44 -34C-30 -14 30 -14 44 -34L50 -22C32 2 -32 2 -50 -22Z', { fill: GOLD }),
        line(0, -8, 0, 34, { stroke: mix(main, '#241030', 0.35), width: 12, cap: 'round' }),
        circle(0, 42, 10, { fill: GOLD }),
        charm(l.charm, 0, -18, 30, { fill: main, stroke: '#ffffff', width: 6 }),
      ];
    case 'spear':
      return [
        ...pole(-150, 230),
        path('M0 -262C20 -226 22 -190 9 -150L-9 -150C-22 -190 -20 -226 0 -262Z', {
          fill: steel,
          stroke: edge,
          width: 2.5,
        }),
        path(
          'M-9 -168C-34 -170 -44 -188 -42 -206C-30 -194 -18 -190 -10 -190ZM9 -168C34 -170 44 -188 42 -206C30 -194 18 -190 10 -190Z',
          { fill: main },
        ),
        bow(0, -140, 44, sub, { tails: 90 }),
      ];
    case 'scythe':
      return [
        ...pole(-200, 230, mix(sub, '#3a2348', 0.6)),
        path('M-6 -206C50 -250 128 -226 158 -150C118 -186 60 -190 -4 -172Z', {
          fill: steel,
          stroke: edge,
          width: 2.5,
          join: 'round',
        }),
        path('M2 -200C56 -232 112 -216 142 -174C104 -200 56 -200 0 -184Z', {
          fill: mix(main, '#ffffff', 0.35),
        }),
        charm(l.charm, 0, -192, 44, { fill: main, stroke: '#ffffff', width: 5 }),
      ];
    case 'hammer':
      return [
        ...pole(-150, 190),
        rect(-66, -222, 132, 84, { fill: main, radius: 14 }),
        rect(-66, -222, 132, 26, { fill: mix(main, '#ffffff', 0.35), radius: 12 }),
        rect(-80, -228, 22, 96, { fill: GOLD, radius: 8 }),
        rect(58, -228, 22, 96, { fill: GOLD, radius: 8 }),
        charm(l.charm, 0, -178, 54, { fill: '#ffffff' }),
        bow(0, -130, 46, sub, { tails: 60 }),
      ];
    case 'bow':
      return [
        path('M20 -172L-30 0L20 172', { stroke: '#ffffff', width: 2.5, opacity: 0.9 }),
        path(
          'M26 -186C16 -186 14 -174 22 -168C-22 -120 6 -46 0 0C6 46 -22 120 22 168C14 174 16 186 26 186',
          { stroke: mix(GOLD, '#5a3410', 0.35), width: 12, cap: 'round' },
        ),
        path(
          'M26 -186C16 -186 14 -174 22 -168C-22 -120 6 -46 0 0C6 46 -22 120 22 168C14 174 16 186 26 186',
          { stroke: GOLD, width: 6, cap: 'round' },
        ),
        line(-106, 0, 44, 0, { stroke: main, width: 5, cap: 'round' }),
        path('M-126 0L-100 -11L-100 11Z', { fill: main }),
        twinkle(-122, 0, 30, '#ffffff'),
      ];
    case 'parasol':
      return [
        ...pole(-190, 120),
        path('M0 120C0 146 28 146 28 124', { stroke: GOLD, width: 7, cap: 'round' }),
        path(
          'M-126 -116C-112 -200 -56 -232 0 -236C56 -232 112 -200 126 -116Q105 -136 84 -116Q63 -136 42 -116Q21 -136 0 -116Q-21 -136 -42 -116Q-63 -136 -84 -116Q-105 -136 -126 -116Z',
          { fill: main },
        ),
        path(
          'M0 -236C-28 -204 -42 -160 -42 -116Q-21 -136 0 -116Q21 -136 42 -116C42 -160 28 -204 0 -236Z',
          { fill: mix(main, '#ffffff', 0.3) },
        ),
        path('M-84 -116C-80 -168 -48 -214 0 -236C48 -214 80 -168 84 -116', {
          stroke: mix(main, '#2a0f30', 0.2),
          width: 2.5,
        }),
        circle(0, -242, 8, { fill: GOLD }),
        charm(l.charm, 0, -172, 32, { fill: '#ffffff' }),
      ];
    case 'book':
      return [
        path(
          'M-58 -66C-34 -80 -12 -78 0 -66C12 -78 34 -80 58 -66L58 -4C34 -16 12 -14 0 -2C-12 -14 -34 -16 -58 -4Z',
          { fill: mix(main, '#241030', 0.25) },
        ),
        path(
          'M-52 -74C-32 -84 -12 -82 0 -70C12 -82 32 -84 52 -74L52 -14C32 -24 12 -22 0 -10C-12 -22 -32 -24 -52 -14Z',
          { fill: '#fffaf0' },
        ),
        path(
          'M0 -70L0 -10M-42 -62C-30 -68 -20 -67 -10 -60M-42 -48C-30 -54 -20 -53 -10 -46M-42 -34C-30 -40 -20 -39 -10 -32M42 -34C30 -40 20 -39 10 -32',
          { stroke: '#cbb9a0', width: 2.5, cap: 'round' },
        ),
        charm(l.charm, 27, -56, 22, { fill: main }),
        charm(l.charm, 0, -124, 40, { fill: main, stroke: '#ffffff', width: 5 }),
        twinkle(-40, -110, 16, '#ffffff'),
        twinkle(42, -112, 12, '#ffffff'),
      ];
    case 'none':
      return [
        charm(l.charm, 0, -58, 52, { fill: main, stroke: '#ffffff', width: 5 }),
        twinkle(-42, -80, 16, '#ffffff'),
        twinkle(38, -30, 12, '#ffffff'),
      ];
  }
}

function backHair(h: HairId, c: string, dark: string): Shape[] {
  const p = (d: string, fill = c): Shape => path(d, { fill });
  /* 後腦杓：臉與兩側頭髮之間不透光 */
  const nape = p(
    'M-60 -236C-92 -200 -90 -166 -84 -132C-60 -122 60 -122 84 -132C90 -166 92 -200 60 -236Z',
    dark,
  );
  switch (h) {
    case 'twin':
      return [
        nape,
        p(
          'M-52 -252C-110 -262 -150 -214 -152 -146C-154 -76 -182 -30 -168 22C-160 -2 -146 -12 -136 -18C-138 4 -132 22 -120 36C-108 -10 -88 -70 -88 -130C-88 -176 -74 -212 -46 -232Z',
        ),
        p(
          'M52 -252C110 -262 150 -214 152 -146C154 -76 182 -30 168 22C160 -2 146 -12 136 -18C138 4 132 22 120 36C108 -10 88 -70 88 -130C88 -176 74 -212 46 -232Z',
        ),
        path('M-70 -238C-120 -208 -118 -120 -136 -50M70 -238C120 -208 118 -120 136 -50', {
          stroke: dark,
          width: 4,
          cap: 'round',
          opacity: 0.5,
        }),
      ];
    case 'long':
      return [
        p(
          'M-58 -230C-86 -150 -92 -40 -104 48C-92 40 -82 38 -72 40C-74 56 -68 66 -62 72C-40 44 40 44 62 72C68 66 74 56 72 40C82 38 92 40 104 48C92 -40 86 -150 58 -230Z',
        ),
        path('M-70 -150C-76 -70 -78 -10 -76 34M70 -150C76 -70 78 -10 76 34', {
          stroke: dark,
          width: 4,
          cap: 'round',
          opacity: 0.5,
        }),
      ];
    case 'bob':
      return [
        p(
          'M-60 -236C-82 -200 -80 -160 -72 -138C-60 -128 60 -128 72 -138C80 -160 82 -200 60 -236Z',
          dark,
        ),
      ];
    case 'pony':
      return [
        p(
          'M20 -282C80 -300 134 -256 138 -190C142 -120 116 -70 138 -10C104 -26 82 -58 82 -106C82 -160 80 -214 32 -246Z',
        ),
        path('M46 -268C108 -256 118 -188 108 -130C104 -98 106 -70 114 -46', {
          stroke: dark,
          width: 4,
          cap: 'round',
          opacity: 0.5,
        }),
        p('M-58 -230C-74 -196 -72 -168 -64 -146L64 -146C72 -168 74 -196 58 -230Z', dark),
      ];
    case 'curl': {
      const roll = (s: number): Shape[] =>
        [0, 1, 2, 3, 4].flatMap((i) => {
          const y = -212 + i * 40;
          const w = 35 - i * 5;
          const x = s * (86 + i * 5);
          return [
            path(
              `M${x - w} ${y}C${x - w} ${y - 30} ${x + w} ${y - 34} ${x + w} ${y - 4}C${x + w} ${y + 34} ${x - w * 0.6} ${y + 38} ${x - w} ${y}Z`,
              { fill: i % 2 ? mix(c, dark, 0.35) : c },
            ),
            path(
              `M${x - w * 0.8} ${y + 4}C${x - w * 0.4} ${y + 26} ${x + w * 0.6} ${y + 20} ${x + w * 0.9} ${y - 6}`,
              { stroke: dark, width: 3, cap: 'round', opacity: 0.55 },
            ),
          ];
        });
      return [nape, ...roll(-1), ...roll(1)];
    }
  }
}

/** 頭（臉的中心約 (0, -222)、下巴 y＝-168、頭頂 y＝-297）：後面的頭髮、臉、前髮、髮飾分開給 */
export function heroineHead(l: Omit<HeroineLook, 'weapon'>): {
  back: Shape[];
  face: Shape[];
  bangs: Shape[];
  trims: Shape[];
} {
  const { main, sub, hairColor: hair } = l;
  const hairDark = mix(hair, '#2a1030', 0.28);
  const hairLight = mix(hair, '#ffffff', 0.4);
  const white = '#ffffff';
  const p = (d: string, fill: string): Shape => path(d, { fill });
  return {
    back: backHair(l.hair, hair, hairDark),
    face: [
      /* 臉 */
      p(
        'M-49 -232C-49 -272 49 -272 49 -232C49 -204 28 -178 0 -168C-28 -178 -49 -204 -49 -232Z',
        SKIN,
      ),
      circle(-31, -200, 8, { fill: '#f7a8a0', opacity: 0.55 }),
      circle(31, -200, 8, { fill: '#f7a8a0', opacity: 0.55 }),
      ...[-1, 1].flatMap((s): Shape[] => [
        path(
          `M${s * 21 - 9} -219C${s * 21 - 9} -232 ${s * 21 + 9} -232 ${s * 21 + 9} -219C${s * 21 + 9} -204 ${s * 21 - 9} -204 ${s * 21 - 9} -219Z`,
          { fill: mix(main, '#1c1030', 0.45) },
        ),
        path(`M${s * 21 - 6} -213C${s * 21 - 5} -205 ${s * 21 + 5} -205 ${s * 21 + 6} -213Z`, {
          fill: mix(main, white, 0.35),
        }),
        circle(s * 21 - 3, -222, 3.4, { fill: white }),
        path(`M${s * 21 - 11} -224C${s * 21 - 7} -233 ${s * 21 + 7} -233 ${s * 21 + 11} -224`, {
          stroke: '#3a2036',
          width: 3.6,
          cap: 'round',
        }),
        path(`M${s * 21 - 8} -241Q${s * 21} -245 ${s * 21 + 8} -241`, {
          stroke: hairDark,
          width: 2.4,
          cap: 'round',
        }),
      ]),
      path('M-7 -191Q0 -184 7 -191', { stroke: '#b4505a', width: 2.8, cap: 'round' }),
    ],
    bangs: [
      /* 前髮 */
      p(
        'M-55 -200C-68 -262 -46 -296 0 -297C46 -296 68 -262 55 -200C52 -212 50 -222 45 -234C40 -240 34 -246 30 -256C26 -246 20 -240 12 -236C14 -246 12 -254 8 -262C-2 -246 -18 -238 -34 -236C-32 -242 -32 -246 -33 -250C-44 -236 -50 -216 -55 -200Z',
        hair,
      ),
      p(
        'M-54 -214C-62 -196 -62 -172 -56 -154C-50 -168 -46 -188 -46 -214ZM54 -214C62 -196 62 -172 56 -154C50 -168 46 -188 46 -214Z',
        hair,
      ),
      path('M-36 -276C-18 -286 18 -286 38 -274', {
        stroke: hairLight,
        width: 6,
        cap: 'round',
        opacity: 0.85,
      }),
      path(
        'M8 -262C6 -274 2 -284 -4 -292M-33 -250C-32 -262 -28 -272 -22 -282M30 -256C32 -266 30 -276 26 -284',
        { stroke: hairDark, width: 2.4, cap: 'round', opacity: 0.55 },
      ),
    ],
    trims: [
      ...(l.hair === 'twin' || l.hair === 'curl'
        ? [
            bow(-62, -256, 46, sub, { tails: 34, rotate: -24 }),
            bow(62, -256, 46, sub, { tails: 34, rotate: 24 }),
          ]
        : l.hair === 'pony'
          ? [bow(38, -286, 56, sub, { tails: 40, rotate: 20 })]
          : [bow(44, -276, 42, sub, { tails: 26, rotate: 26 })]),
      charm(l.charm, -40, -272, 26, { fill: main, stroke: white, width: 12 }, -14),
    ],
  };
}

export function heroine(l: HeroineLook): Shape[] {
  const { main, sub } = l;
  const head = heroineHead(l);
  const mainDark = mix(main, '#2a0f38', 0.26);
  const mainLight = mix(main, '#ffffff', 0.42);
  const skinDark = mix(SKIN, '#d98a78', 0.4);
  const white = '#ffffff';
  const lace = mix(main, white, 0.86);
  const p = (d: string, fill: string): Shape => path(d, { fill });
  const boot = (s: number): Shape[] => [
    /* 腿、襪子、靴子（s：左右） */
    p(
      `M${s * 10} 20L${s * 46} 20C${s * 46} 80 ${s * 42} 120 ${s * 40} 160L${s * 18} 160C${s * 14} 120 ${s * 10} 80 ${s * 10} 20Z`,
      SKIN,
    ),
    p(
      `M${s * 11} 92L${s * 45} 92C${s * 43} 130 ${s * 41} 160 ${s * 39} 190L${s * 18} 190C${s * 15} 160 ${s * 12} 130 ${s * 11} 92Z`,
      lace,
    ),
    path(`M${s * 11} 96L${s * 45} 96`, { stroke: sub, width: 6 }),
    p(
      `M${s * 12} 176L${s * 46} 172C${s * 42} 212 ${s * 40} 240 ${s * 42} 262C${s * 54} 274 ${s * 66} 284 ${s * 66} 294L${s * 14} 294C${s * 18} 262 ${s * 17} 220 ${s * 12} 176Z`,
      main,
    ),
    p(
      `M${s * 36} 174L${s * 46} 172C${s * 42} 212 ${s * 40} 240 ${s * 42} 262L${s * 34} 262C${s * 33} 236 ${s * 34} 206 ${s * 36} 174Z`,
      mainDark,
    ),
    p(`M${s * 13} 290L${s * 67} 290L${s * 67} 299L${s * 13} 299Z`, mainDark),
    path(`M${s * 11} 176L${s * 47} 171L${s * 50} 184L${s * 9} 189Z`, { fill: white }),
    bow(s * 30, 184, 26, sub, { tails: 0 }),
  ];
  return [
    ...head.back,
    /* 腰後的大蝴蝶結 */
    p(
      'M-10 -52C-60 -92 -118 -78 -122 -52C-122 -26 -66 -18 -10 -46ZM10 -52C60 -92 118 -78 122 -52C122 -26 66 -18 10 -46Z',
      mix(sub, white, 0.1),
    ),
    p(
      'M-24 -40C-56 0 -84 40 -112 76L-90 74L-84 94C-56 56 -26 12 -8 -36ZM24 -40C56 0 84 40 112 76L90 74L84 94C56 56 26 12 8 -36Z',
      mix(sub, '#2a0f38', 0.12),
    ),
    ...boot(-1),
    ...boot(1),
    /* 裙子：三層荷葉邊 */
    path(
      `M-30 -62L30 -62L112 42L-112 42Z${frill(
        [
          [-112, 42],
          [112, 42],
        ],
        9,
        13,
      )}`,
      { fill: white },
    ),
    path(
      `M-30 -62L30 -62L104 24L-104 24Z${frill(
        [
          [-104, 24],
          [104, 24],
        ],
        8,
        14,
      )}`,
      { fill: mix(sub, white, 0.35) },
    ),
    path(
      `M-29 -64L29 -64L92 4L-92 4Z${frill(
        [
          [-92, 4],
          [92, 4],
        ],
        7,
        15,
      )}`,
      { fill: main },
    ),
    path('M-18 -62C-28 -34 -44 -14 -60 6M0 -62L0 10M18 -62C28 -34 44 -14 60 6', {
      stroke: mainDark,
      width: 3,
      cap: 'round',
      opacity: 0.55,
    }),
    p('M-29 -64L-10 -64C-22 -38 -44 -14 -66 6C-76 8 -86 6 -92 4Z', mainLight),
    /* 左手（畫面右邊）叉腰 */
    path('M40 -142C64 -132 78 -112 72 -96C64 -82 48 -74 34 -66', {
      stroke: SKIN,
      width: 17,
      cap: 'round',
      join: 'round',
    }),
    path('M70 -98C62 -84 48 -74 36 -67', { stroke: white, width: 21, cap: 'round' }),
    path('M70 -98C62 -84 48 -74 36 -67', {
      stroke: mix(main, white, 0.7),
      width: 13,
      cap: 'round',
    }),
    /* 上身 */
    p(
      'M-36 -150C-18 -160 18 -160 36 -150C38 -118 30 -90 30 -60L-30 -60C-30 -90 -38 -118 -36 -150Z',
      main,
    ),
    p('M-14 -152L14 -152C16 -116 12 -86 10 -60L-10 -60C-12 -86 -16 -116 -14 -152Z', white),
    path('M-9 -120L9 -108M9 -120L-9 -108M-9 -98L9 -86M9 -98L-9 -86', {
      stroke: sub,
      width: 3,
      cap: 'round',
    }),
    path('M-31 -68L31 -68', { stroke: GOLD, width: 7 }),
    /* 右手（畫面左邊）舉起來 */
    path('M-38 -142C-66 -132 -84 -132 -92 -142C-102 -154 -104 -170 -106 -184', {
      stroke: SKIN,
      width: 17,
      cap: 'round',
      join: 'round',
    }),
    path('M-94 -146C-101 -156 -104 -168 -105 -178', { stroke: white, width: 21, cap: 'round' }),
    path('M-94 -146C-101 -156 -104 -168 -105 -178', {
      stroke: mix(main, white, 0.7),
      width: 13,
      cap: 'round',
    }),
    /* 泡泡袖 */
    p('M-32 -156C-58 -170 -78 -150 -72 -128C-62 -112 -42 -118 -34 -128Z', mainLight),
    p('M32 -156C58 -170 78 -150 72 -128C62 -112 42 -118 34 -128Z', mainLight),
    path('M-70 -128C-60 -114 -44 -118 -35 -127M70 -128C60 -114 44 -118 35 -127', {
      stroke: sub,
      width: 5,
      cap: 'round',
    }),
    /* 脖子與領子 */
    p('M-10 -178L10 -178L12 -152C4 -144 -4 -144 -12 -152Z', skinDark),
    path('M-13 -160L13 -160', { stroke: mainDark, width: 7, cap: 'round' }),
    p(
      'M-32 -156C-20 -146 -8 -142 0 -134C8 -142 20 -146 32 -156L38 -140C24 -130 12 -126 0 -118C-12 -126 -24 -130 -38 -140Z',
      white,
    ),
    bow(0, -128, 58, sub, { tails: 48 }),
    circle(0, -128, 10, { fill: GOLD }),
    circle(0, -128, 7, { fill: main }),
    circle(-2.5, -131, 2.4, { fill: white }),
    ...head.face,
    ...head.bangs,
    ...head.trims,
    /* 武器與握著的手 */
    {
      type: 'group',
      x: -107,
      y: -194,
      rotate: l.weapon === 'book' || l.weapon === 'none' || l.weapon === 'bow' ? 0 : -9,
      items: weapon(l),
    },
    ...(l.weapon === 'book' || l.weapon === 'none'
      ? []
      : [circle(-107, -192, 10.5, { fill: SKIN })]),
  ];
}
/** 小人的範圍（含武器；給排版用） */
export const HEROINE_BOX = { left: -250, right: 190, top: -470, bottom: 302 } as const;
