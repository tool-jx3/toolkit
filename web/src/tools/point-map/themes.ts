/**
 * 風格與配色（規格 F30～F32）：五種風格、每種 3～4 組配色，都是本站自己配的。
 * 一組配色決定畫圖用到的全部顏色；使用者可以另外改底色、路線、地點的字、強調色。
 */
import { contrastRatio, readableTextColor } from '@/core/color';
import type { FontValue } from '@/core/fonts';
import type { Look, RouteKind, StyleId } from './model';

export interface Colors {
  /** 紙（底） */
  ground: string;
  /** 直接寫在底上的字（標題、頁名） */
  onGround: string;
  /** 底上的格線、紋路 */
  grain: string;
  /** 地點的六種顏色 */
  fills: readonly [string, string, string, string, string, string];
  /** 地點上的字與外框 */
  ink: string;
  route: string;
  /** 路線的外框、路線上的記號 */
  routeInk: string;
  /** 標示文字的底牌與字 */
  tag: string;
  tagInk: string;
  /** 編號、塗鴉的強調色 */
  accent: string;
  onAccent: string;
  /** 淡的塗鴉與符號 */
  soft: string;
  /** 路線的顏色照種類分（地鐵路線圖） */
  lines?: Record<RouteKind, string>;
}

export interface Palette extends Colors {
  id: string;
  name: string;
  /** 底上印方格 */
  grid?: boolean;
}

export interface StyleSpec {
  /** 路線只走水平、垂直、45 度 */
  octo: boolean;
  /** 路線的粗細（px） */
  routeWidth: number;
  nameFont: FontValue;
  textFont: FontValue;
  palettes: readonly [Palette, ...Palette[]];
}

const google = (family: string, weight: number): FontValue => ({
  source: 'google',
  family,
  weight,
});

export const STYLE_SPECS: Record<StyleId, StyleSpec> = {
  cutout: {
    octo: false,
    routeWidth: 20,
    nameFont: google('Noto Serif TC', 700),
    textFont: google('Noto Sans TC', 500),
    palettes: [
      {
        id: 'harbor',
        name: '夜港',
        ground: '#24414e',
        onGround: '#f5ecd8',
        grain: '#16303b',
        fills: ['#f7eedb', '#efc9a2', '#c9ddcf', '#eeb8a6', '#d5cde6', '#f1dc93'],
        ink: '#2a2529',
        route: '#d8c49c',
        routeInk: '#5a4731',
        tag: '#fffaf0',
        tagInk: '#33291f',
        accent: '#b83f2c',
        onAccent: '#ffffff',
        soft: '#8fb0b8',
      },
      {
        id: 'dusk',
        name: '晚霞',
        ground: '#5b3247',
        onGround: '#ffeedd',
        grain: '#472437',
        fills: ['#fdeeda', '#f4bd90', '#e8d9a6', '#e3b8c8', '#bfd3d0', '#f7d3cb'],
        ink: '#38202b',
        route: '#e2b184',
        routeInk: '#69361f',
        tag: '#fff6ea',
        tagInk: '#452733',
        accent: '#a8324f',
        onAccent: '#ffffff',
        soft: '#c08ea2',
      },
      {
        id: 'moss',
        name: '苔庭',
        ground: '#3d4a36',
        onGround: '#f2f0dc',
        grain: '#2e3a29',
        fills: ['#f3efd9', '#d3dcab', '#e9cf9c', '#b9d3c4', '#e2bfa6', '#ddd6e0'],
        ink: '#26301f',
        route: '#c4b487',
        routeInk: '#4e4324',
        tag: '#fbf9ea',
        tagInk: '#2f3524',
        accent: '#9a4a1f',
        onAccent: '#ffffff',
        soft: '#90a37f',
      },
      {
        id: 'frost',
        name: '晨霜',
        ground: '#cbd8de',
        onGround: '#22343f',
        grain: '#b4c6ce',
        fills: ['#ffffff', '#f7dcc9', '#dcebdc', '#f3cfd0', '#dcd8ee', '#f6ebba'],
        ink: '#25323b',
        route: '#8fa9b5',
        routeInk: '#2c434f',
        tag: '#ffffff',
        tagInk: '#26343d',
        accent: '#2f6484',
        onAccent: '#ffffff',
        soft: '#7891a0',
      },
    ],
  },
  notebook: {
    octo: false,
    routeWidth: 5,
    nameFont: google('Iansui', 400),
    textFont: google('Iansui', 400),
    palettes: [
      {
        id: 'cream',
        name: '奶油紙',
        ground: '#fbf6e6',
        onGround: '#2b3452',
        grain: '#d9d2bd',
        fills: ['#fdfbf2', '#ffe08a', '#bfe3b4', '#ffc0b0', '#c9d3f5', '#f6c7e2'],
        ink: '#273050',
        route: '#3a4468',
        routeInk: '#273050',
        tag: '#fbf6e6',
        tagInk: '#273050',
        accent: '#c0392b',
        onAccent: '#ffffff',
        soft: '#8f98b3',
      },
      {
        id: 'kraft',
        name: '牛皮紙',
        ground: '#d9bf95',
        onGround: '#3a2413',
        grain: '#c4a679',
        fills: ['#ead6b2', '#f2d28a', '#c7cf9e', '#e6a98a', '#c9bfc4', '#f3e8cf'],
        ink: '#352010',
        route: '#4a2f18',
        routeInk: '#352010',
        tag: '#e8d3ad',
        tagInk: '#352010',
        accent: '#9b2d1e',
        onAccent: '#fff6e6',
        soft: '#8c6d48',
      },
      {
        id: 'graphite',
        name: '鉛筆',
        grid: true,
        ground: '#f4f4f1',
        onGround: '#34363a',
        grain: '#d6dade',
        fills: ['#fcfcfa', '#e3e4e2', '#d9e4e0', '#ecdcd6', '#dcdfe9', '#efe9d2'],
        ink: '#303236',
        route: '#4a4d52',
        routeInk: '#303236',
        tag: '#f4f4f1',
        tagInk: '#303236',
        accent: '#2f5da8',
        onAccent: '#ffffff',
        soft: '#9a9da3',
      },
    ],
  },
  metro: {
    octo: true,
    routeWidth: 11,
    nameFont: google('Noto Sans TC', 700),
    textFont: google('Noto Sans TC', 500),
    palettes: [
      {
        id: 'day',
        name: '日間',
        ground: '#f6f6f2',
        onGround: '#1d2430',
        grain: '#e2e4e0',
        fills: ['#1f2a3a', '#b3261e', '#1b6e53', '#1d5fa8', '#7a3f98', '#8a5a00'],
        ink: '#1d2430',
        route: '#1d5fa8',
        routeInk: '#1d2430',
        tag: '#ffffff',
        tagInk: '#1d2430',
        accent: '#1f2a3a',
        onAccent: '#ffffff',
        soft: '#9aa3ae',
        lines: {
          walk: '#1d5fa8',
          door: '#1b8a5f',
          locked: '#c8322a',
          secret: '#7a3f98',
          stairs: '#d07a00',
          ride: '#4c5a6b',
        },
      },
      {
        id: 'night',
        name: '夜間',
        ground: '#161a22',
        onGround: '#eef1f5',
        grain: '#232936',
        fills: ['#e6eaf0', '#ff8a7a', '#6fd6ac', '#7db8ff', '#cda0ee', '#f2c14e'],
        ink: '#f3f5f8',
        route: '#7db8ff',
        routeInk: '#f3f5f8',
        tag: '#232936',
        tagInk: '#eef1f5',
        accent: '#e6eaf0',
        onAccent: '#161a22',
        soft: '#6b7688',
        lines: {
          walk: '#5b9df0',
          door: '#4fc394',
          locked: '#f06a5a',
          secret: '#b98ae0',
          stairs: '#eeb03c',
          ride: '#93a1b5',
        },
      },
      {
        id: 'ticket',
        name: '舊車票',
        ground: '#efe4cb',
        onGround: '#3a2a1c',
        grain: '#dfd0b0',
        fills: ['#4a3524', '#8f2f22', '#40623a', '#2d5270', '#6b3b5c', '#7d5a12'],
        ink: '#34261a',
        route: '#2d5270',
        routeInk: '#34261a',
        tag: '#faf3e1',
        tagInk: '#34261a',
        accent: '#4a3524',
        onAccent: '#faf3e1',
        soft: '#a8956f',
        lines: {
          walk: '#2d5270',
          door: '#4f7a46',
          locked: '#a33a2b',
          secret: '#7b4a6c',
          stairs: '#b87a1c',
          ride: '#6d6254',
        },
      },
    ],
  },
  chalk: {
    octo: false,
    routeWidth: 5,
    nameFont: google('Iansui', 400),
    textFont: google('Iansui', 400),
    palettes: [
      {
        id: 'green',
        name: '墨綠',
        ground: '#23423a',
        onGround: '#f4f3ea',
        grain: '#d7e2da',
        fills: ['#f1f0e6', '#ffd98a', '#a9e0b8', '#ffb3a5', '#b9cdf7', '#f0b9e0'],
        ink: '#f7f6ee',
        route: '#e9e7da',
        routeInk: '#f7f6ee',
        tag: '#23423a',
        tagInk: '#f7f6ee',
        accent: '#ffd36b',
        onAccent: '#23302b',
        soft: '#a9bdb2',
      },
      {
        id: 'black',
        name: '墨黑',
        ground: '#2a2b2e',
        onGround: '#f3f2ee',
        grain: '#d9d9d6',
        fills: ['#efeeea', '#ffd98a', '#a9e0b8', '#ffb0a3', '#b3ccff', '#e9b6e6'],
        ink: '#f6f5f1',
        route: '#e6e4de',
        routeInk: '#f6f5f1',
        tag: '#2a2b2e',
        tagInk: '#f6f5f1',
        accent: '#ff9f8c',
        onAccent: '#2a1c1a',
        soft: '#a5a6a8',
      },
      {
        id: 'navy',
        name: '深藍',
        ground: '#22365a',
        onGround: '#f2f4f8',
        grain: '#cfd9ea',
        fills: ['#eef1f6', '#ffe08c', '#a8e3d2', '#ffb9b0', '#c3cbff', '#f3c0dd'],
        ink: '#f6f8fc',
        route: '#e2e8f3',
        routeInk: '#f6f8fc',
        tag: '#22365a',
        tagInk: '#f6f8fc',
        accent: '#8fe3ff',
        onAccent: '#13243d',
        soft: '#a3b2cc',
      },
    ],
  },
  line: {
    octo: false,
    routeWidth: 3,
    nameFont: google('Noto Sans TC', 700),
    textFont: google('Noto Sans TC', 400),
    palettes: [
      {
        id: 'paper',
        name: '白紙',
        ground: '#ffffff',
        onGround: '#111111',
        grain: '#ececec',
        fills: ['#ffffff', '#ececec', '#dfe8e2', '#f0e2dc', '#e2e5f0', '#f4efd6'],
        ink: '#111111',
        route: '#333333',
        routeInk: '#111111',
        tag: '#ffffff',
        tagInk: '#111111',
        accent: '#111111',
        onAccent: '#ffffff',
        soft: '#8a8a8a',
      },
      {
        id: 'blueprint',
        name: '藍圖',
        grid: true,
        ground: '#1d4a83',
        onGround: '#f2f7ff',
        grain: '#3a669e',
        fills: ['#1d4a83', '#2b5a95', '#1b5a78', '#4a4f92', '#17406f', '#33618a'],
        ink: '#f4f8ff',
        route: '#dbe8fb',
        routeInk: '#f4f8ff',
        tag: '#1d4a83',
        tagInk: '#f4f8ff',
        accent: '#f4f8ff',
        onAccent: '#1d4a83',
        soft: '#94b4dc',
      },
      {
        id: 'sepia',
        name: '老書',
        ground: '#f3ead6',
        onGround: '#3d2b1a',
        grain: '#e2d5b8',
        fills: ['#faf4e4', '#e8d9b8', '#d9dcc0', '#ecccb4', '#dcd2d0', '#f0e2a8'],
        ink: '#3a2817',
        route: '#5c432b',
        routeInk: '#3a2817',
        tag: '#f3ead6',
        tagInk: '#3a2817',
        accent: '#7d2e1d',
        onAccent: '#fbf5e6',
        soft: '#a08c6c',
      },
    ],
  },
};

/** 選的配色（認不得時用第一組） */
export function paletteOf(look: Pick<Look, 'style' | 'palette'>): Palette {
  const list = STYLE_SPECS[look.style].palettes;
  return list.find((p) => p.id === look.palette[look.style]) ?? list[0];
}

const readable = (want: string, bg: string, min: number) =>
  contrastRatio(want, bg) >= min ? want : readableTextColor(bg);

/** 畫圖用的顏色：配色＋自己改的（改了底色或強調色時，上面的字看不清楚就換成黑或白） */
export function colorsOf(look: Pick<Look, 'style' | 'palette' | 'colors'>): Colors {
  const p = paletteOf(look);
  const c = look.colors;
  const ground = c.ground ?? p.ground;
  const accent = c.accent ?? p.accent;
  const out: Colors = {
    ...p,
    ground,
    accent,
    route: c.route ?? p.route,
    ink: c.ink ?? p.ink,
    onGround: c.ground ? readable(p.onGround, ground, 4.5) : p.onGround,
    onAccent: c.accent ? readable(p.onAccent, accent, 4.5) : p.onAccent,
  };
  if (c.route) {
    out.routeInk = readable(p.routeInk, c.route, 3);
    if (p.lines) out.lines = { ...p.lines, walk: c.route };
  }
  /* 標示的底牌和底同色的風格（手繪、黑板、線稿）：底改了跟著改 */
  if (c.ground && p.tag === p.ground) {
    out.tag = ground;
    out.tagInk = readable(p.tagInk, ground, 4.5);
  }
  return out;
}

export const nameFontOf = (look: Look): FontValue =>
  look.nameFont ?? STYLE_SPECS[look.style].nameFont;
export const textFontOf = (look: Look): FontValue =>
  look.textFont ?? STYLE_SPECS[look.style].textFont;
