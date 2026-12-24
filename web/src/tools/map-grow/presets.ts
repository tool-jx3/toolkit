/** 內建的範例（都是本站自己畫的）：一個字一格，字的意思在 terrain.ts */
import { LOOK, LOOKS, type Look, type Terrain, terrain } from './terrain';

export interface Preset {
  id: string;
  label: string;
  rows: readonly string[];
  /** 地形的顏色、名字換掉 */
  paint?: Partial<Record<Look, readonly [color: string, name?: string]>>;
  size?: 2 | 3;
  symmetry?: 1 | 2 | 8;
  wrap?: boolean;
  /** 從側面看的圖：最下面一列是地面 */
  ground?: boolean;
  /** 走不到的地方：接起來 */
  join?: boolean;
  /** 外圍一圈和左上角一樣 */
  fence?: boolean;
  /** 0～100：範例裡大片一樣的地方少一點 */
  even?: number;
}
export const PRESETS: readonly Preset[] = [
  {
    id: 'rooms',
    label: '地城房間',
    join: true,
    even: 55,
    fence: true,
    rows: [
      '                ',
      ' #######        ',
      ' #.....#  ##### ',
      ' #.....#  #...# ',
      ' #.....####...# ',
      ' #.....+..+...# ',
      ' #.....####...# ',
      ' #.....#  #...# ',
      ' ###+###  ##### ',
      '   #.#          ',
      '   #.#          ',
      ' ###+####       ',
      ' #......#       ',
      ' #......#       ',
      ' ########       ',
      '                ',
    ],
  },
  {
    id: 'cave',
    label: '洞窟',
    join: true,
    even: 20,
    fence: true,
    rows: [
      '^^^^^^^^^^^^^^^^',
      '^^^^^::::^^^^^^^',
      '^^^::::::::^^^^^',
      '^^::::::::::^^^^',
      '^^:::~~:::::::^^',
      '^::::~~~::::::^^',
      '^:::::~~:::^^^^^',
      '^^:::::::::^^^^^',
      '^^^:::::::::^^^^',
      '^^^^^::::::::^^^',
      '^^^^^^^:::::::^^',
      '^^^^^^^^::::::^^',
      '^^^^^^^^^::::^^^',
      '^^^^^^^^^^^^^^^^',
    ],
    paint: { dirt: ['#8f8273', '洞底'] },
  },
  {
    id: 'maze',
    label: '迷宮',
    join: true,
    wrap: true,
    rows: [
      '###.####',
      '#...#...',
      '#.###.##',
      '#.#...#.',
      '#.#.#.#.',
      '#.#.#...',
      '#.#.####',
      '#...#...',
    ],
  },
  {
    id: 'sewer',
    label: '下水道',
    rows: [
      '################',
      '#..............#',
      '#.~~~~~~~~~~~~~#',
      '#.~..........~.#',
      '#.~.########.~.#',
      '#.~.#      #.~.#',
      '#.~.#      #.~.#',
      '#.~.########.~.#',
      '#.~..........~.#',
      '#.~~~~~~~~~~~~.#',
      '#.~..........~.#',
      '#.~.########.~.#',
      '#.~.#      #.~.#',
      '################',
    ],
    paint: { water: ['#6f8f4a', '汙水'], floor: ['#8d8a7f'] },
  },
  {
    id: 'forest',
    label: '森林與溪',
    rows: [
      ',,TTT,,,,~~,,TT,',
      ',TTTTT,,,~~,,TTT',
      ',,TTT,,,~~,,,,T,',
      ',,,,,,,,~~,,,,,,',
      '::::::::bb::::::',
      ',,,,,,,,~~,,,,,,',
      ',,,TT,,~~~,,,,,,',
      ',,TTTT,~~~,,TTT,',
      ',,TTT,,~~,,TTTTT',
      ',,,,,,,~~,,,TTT,',
      ',f,,,,~~,,,,,,,,',
      ',ff,,,~~,,,,ff,,',
      ',,,,,,~~,,,,,,,,',
    ],
    symmetry: 2,
  },
  {
    id: 'islands',
    label: '群島',
    even: 20,
    fence: true,
    rows: [
      'wwwwwwwwwwwwwwww',
      'www~~~~~wwwwwwww',
      'ww~~sss~~~wwwwww',
      'ww~ss,,sss~~wwww',
      'ww~s,,,,,ss~wwww',
      'ww~s,TT,,,s~wwww',
      'ww~s,TTT,,s~~www',
      'ww~ss,T,,ss~wwww',
      'ww~~ss,,ss~~wwww',
      'www~~ssss~~wwwww',
      'wwww~~~~~~wwwwww',
      'wwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwww',
    ],
  },
  {
    id: 'village',
    label: '村莊',
    rows: [
      ',,,,,,,,::,,,,,,',
      ',rrrr,,,::,rrr,,',
      ',rrrr,,,::,rrr,,',
      ',rrrr,,,::,rrr,,',
      ',,::,,,,::,,::,,',
      '::::::::::::::::',
      '::::::::::::::::',
      ',,,,,,,,::,,,,,,',
      ',ppppp,,::,,TT,,',
      ',ppppp,,::,TTTT,',
      ',ppppp,,::,,TT,,',
      ',ppppp,,::,,,,,,',
      ',,,,,,,,::,,,,,,',
    ],
  },
  {
    id: 'city',
    label: '街區',
    wrap: true,
    symmetry: 2,
    rows: [
      'cccccccccccccc',
      'crrrrcrrrcrrrc',
      'crrrrcrrrcrrrc',
      'crrrrcrrrcrrrc',
      'crrrrccccccccc',
      'crrrrcTTcrrrrc',
      'cccccc,,crrrrc',
      '::::::::::::::',
      '::::::::::::::',
    ],
    paint: { dirt: ['#6d6f76', '馬路'], roof: ['#8a5a4c'] },
  },
  {
    id: 'mansion',
    label: '洋館',
    join: true,
    even: 40,
    fence: true,
    rows: [
      '################',
      '#====#mmmm#....#',
      '#====#mmmm#....#',
      '#====+mmmm+....#',
      '#====#mmmm#....#',
      '###+####+####+##',
      '#mmmmmmmmmmmmmm#',
      '#mmmmmmmmmmmmmm#',
      '##+#####+####+##',
      '#===#....#=====#',
      '#===#....#=====#',
      '#===+....+=====#',
      '#===#....#=====#',
      '################',
    ],
  },
  {
    id: 'lava',
    label: '熔岩洞',
    even: 30,
    fence: true,
    rows: [
      '^^^^^^^^^^^^^^',
      '^^:::::^^^^^^^',
      '^:::::::::^^^^',
      '^::lll::::::^^',
      '^::llll:::::^^',
      '^:::llll:::^^^',
      '^::::lll::::^^',
      '^^:::ll:::::^^',
      '^^^::::::::^^^',
      '^^^^^:::::^^^^',
      '^^^^^^^^^^^^^^',
    ],
    paint: { rock: ['#4b3f42'], dirt: ['#6b5a55', '焦土'] },
    join: true,
  },
  {
    id: 'snow',
    label: '雪原',
    rows: [
      'SSSSSSSSSSSSSS',
      'SSTTSSSSIIISSS',
      'STTTTSSIIIIISS',
      'SSTTSSSIIIIISS',
      'SSSSSSSSIIISSS',
      'SSSSSSSSSSSSSS',
      'SSS^^SSSSSTTSS',
      'SS^^^^SSSTTTTS',
      'SS^^^SSSSSTTSS',
      'SSSSSSSSSSSSSS',
    ],
    paint: { tree: ['#5d7f7a', '雪樹'] },
  },
  {
    id: 'base',
    label: '太空站',
    join: true,
    even: 60,
    fence: true,
    rows: [
      '                ',
      '  #####  #####  ',
      '  #...####...#  ',
      '  #...+..+...#  ',
      '  #...####...#  ',
      '  ##+##  ##+##  ',
      '   #.#    #.#   ',
      '   #.######.#   ',
      '   #........#   ',
      '   ####..####   ',
      '      #++#      ',
      '      #..#      ',
      '      ####      ',
      '                ',
    ],
    paint: { floor: ['#8fa3b0'], wall: ['#3a4b5c'], door: ['#e0a63c'], void: ['#0c1018'] },
  },
  {
    id: 'pipes',
    label: '管線',
    size: 3,
    wrap: true,
    rows: [
      'xxxxxxxxxx',
      'xccccccccc',
      'xcxxxxxxxx',
      'xcxxcccccx',
      'xcxxcxxxcx',
      'xcxxcxxxcx',
      'xccccxxxcx',
      'xxxxxxxxcx',
      'cccccccccx',
      'xxxxxxxxxx',
    ],
    paint: { plain: ['#26303a', '底'], pave: ['#7fc7b2', '管子'] },
  },
  {
    id: 'skyline',
    label: '天際線（側面）',
    symmetry: 2,
    ground: true,
    even: 40,
    rows: [
      'xxxxxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxxxxx',
      'xxxx#####xxxxxxxxx',
      'xxxx#c#c#xxxxxxxxx',
      'xxxx#####xx#####xx',
      'xxxx#c#c#xx#c#c#xx',
      'x########xx#####xx',
      'x#c#c#c##xx#c#c#xx',
      'x########xx#####xx',
      'x#c#c#c##xx#c#c#xx',
      'x########xx#####xx',
      '::::::::::::::::::',
    ],
    paint: {
      plain: ['#28304e', '夜空'],
      wall: ['#4a5272', '大樓'],
      pave: ['#f2cf6b', '窗'],
      dirt: ['#1a1d2b', '地面'],
    },
  },
  {
    id: 'garden',
    label: '花開的藤（側面）',
    symmetry: 2,
    ground: true,
    even: 30,
    rows: [
      'xxxxxxxxxxxxxx',
      'xxxxxmxxxxxxxx',
      'xxxxmcmxxxxmxx',
      'xxxxxmxxxxmcmx',
      'xxxxxTxxxxxmxx',
      'xxmxxTxxxxxTxx',
      'xmcmxTTTTxxTxx',
      'xxmxxxxxTxxTxx',
      'xxTxxxxxTTTTxx',
      'xxTTTTTTTxxxxx',
      'xxxxxxTxxxxxxx',
      'xxxxxxTxxxxxxx',
      '::::::::::::::',
    ],
    paint: {
      plain: ['#cfe6ea', '天空'],
      carpet: ['#e2748f', '花瓣'],
      pave: ['#f4d35e', '花心'],
      tree: ['#4f8a52', '藤'],
      dirt: ['#7a5a3c'],
    },
  },
  {
    id: 'weave',
    label: '編織紋',
    wrap: true,
    rows: [
      'xxmmxxcc',
      'xxmmxxcc',
      'ccccccxx',
      'ccccccxx',
      'xxccxxmm',
      'xxccxxmm',
      'mmxxmmmm',
      'mmxxmmmm',
    ],
    paint: { plain: ['#2d3a5c', '藍'], carpet: ['#b8433f', '紅'], pave: ['#ead9b0', '米白'] },
  },
];
export const PRESET_IDS = PRESETS.map((p) => p.id);
const LOOK_OF = new Map(LOOKS.map((l) => [LOOK[l].mark, l]));

/** 文字 → 一格一格的編號與用到的地形 */
export function readRows(
  rows: readonly string[],
  paint: Preset['paint'] = {},
): { width: number; height: number; cells: number[]; palette: Terrain[] } | null {
  const width = Math.max(0, ...rows.map((r) => Array.from(r).length));
  const palette: Terrain[] = [];
  const at = new Map<Look, number>();
  const cells: number[] = [];
  for (const r of rows)
    for (const c of Array.from(r.padEnd(width, ' '))) {
      const look = LOOK_OF.get(c);
      if (!look) return null;
      let i = at.get(look);
      if (i === undefined) {
        i = palette.length;
        at.set(look, i);
        palette.push(terrain(look, ...(paint[look] ?? [])));
      }
      cells.push(i);
    }
  return width ? { width, height: rows.length, cells, palette } : null;
}
