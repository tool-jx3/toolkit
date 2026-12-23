/** 整套風格：版面、名字、技能表、紙面、顏色、字型一起換；內容不動 */
import type { FontValue } from '@/core/fonts';
import type { Colors, Look } from './model';
import { type TableId, tableLook } from './parts';

const g = (family: string, weight: number): FontValue => ({ source: 'google', family, weight });
const SANS = g('Noto Sans TC', 400);
const SERIF = g('Noto Serif TC', 400);
const HEAVY = g('Noto Sans TC', 900);
const MING = g('Noto Serif TC', 900);
const KAI = g('LXGW WenKai TC', 400);
const ROUND = g('Huninn', 400);

/** 紙、字、主色、主色上的字、淡底、點綴 */
const colors = (v: string): Colors => {
  const [paper = '', ink = '', main = '', onMain = '', soft = '', accent = ''] = v.split(' ');
  return { paper, ink, main, onMain, soft, accent };
};
type Fonts = Look['fonts'];
const fonts = (title: FontValue, head: FontValue, body: FontValue): Fonts => ({
  title,
  head,
  body,
});
const look = (table: TableId, c: string, f: Fonts, over: Partial<Look>): Look => ({
  layout: 'splash',
  title: 'glow',
  titleSize: 100,
  tilt: 0,
  table: tableLook(table),
  bracket: 'lenticular',
  columns: 0,
  gap: 60,
  backdrop: 'none',
  strength: 100,
  tint: 'color',
  halo: 0,
  glow: 0,
  mark: false,
  edge: 'text',
  folio: 'plain',
  colors: colors(c),
  fonts: f,
  ...over,
});

export const THEMES = {
  doujin: {
    name: '黑白同人誌',
    look: look(
      'ink',
      '#ffffff #111111 #000000 #ffffff #cccccc #555555',
      fonts(HEAVY, HEAVY, SANS),
      {
        tilt: 6,
        gap: 0,
        tint: 'gray',
        halo: 10,
        glow: 16,
      },
    ),
  },
  tome: {
    name: '古老典籍',
    look: look(
      'tome',
      '#f3e7cf #3a2614 #6e2f1d #f8edd6 #e4d0a8 #a3742f',
      fonts(MING, MING, SERIF),
      {
        title: 'rules',
        backdrop: 'parchment',
        edge: 'none',
        folio: 'dash',
        mark: true,
        bracket: 'none',
      },
    ),
  },
  terminal: {
    name: '終端機',
    look: look(
      'term',
      '#0b1416 #cfeee6 #38e0b8 #06120f #12262a #f0b64a',
      fonts(HEAVY, g('Noto Sans TC', 700), SANS),
      {
        layout: 'side',
        title: 'offset',
        backdrop: 'scan',
        tint: 'duo',
        edge: 'tab',
        folio: 'block',
        bracket: 'none',
        gap: 60,
      },
    ),
  },
  magazine: {
    name: '時尚雜誌',
    look: look(
      'press',
      '#ffffff #1b1b1f #d8322f #ffffff #f1eeea #d8322f',
      fonts(MING, HEAVY, SANS),
      {
        layout: 'side',
        title: 'outline',
        titleSize: 118,
        edge: 'none',
        folio: 'title',
        bracket: 'none',
        gap: 110,
      },
    ),
  },
  wa: {
    name: '和風',
    look: look(
      'thin',
      '#fbf6ea #2a2320 #a8322a #fff8ea #efe2c8 #2f4a5f',
      fonts(g('Yuji Boku', 400), MING, SERIF),
      {
        title: 'cells',
        backdrop: 'waves',
        halo: 8,
        bracket: 'tortoise',
        edge: 'text',
        folio: 'circle',
        gap: 80,
      },
    ),
  },
  picture: {
    name: '童話繪本',
    look: look(
      'card',
      '#fff8f1 #54413c #ef8a7a #fffaf5 #fde6da #6fb3a8',
      fonts(ROUND, ROUND, ROUND),
      {
        layout: 'profile',
        title: 'jump',
        backdrop: 'petals',
        halo: 14,
        edge: 'none',
        folio: 'circle',
        bracket: 'none',
        gap: 80,
      },
    ),
  },
  gothic: {
    name: '黑夜歌德',
    look: look(
      'spine',
      '#15121a #ece4e6 #8c1f33 #f8eef0 #2a2231 #c7a25a',
      fonts(MING, MING, SERIF),
      {
        layout: 'center',
        title: 'rules',
        backdrop: 'damask',
        glow: 22,
        edge: 'none',
        folio: 'dash',
        mark: true,
        bracket: 'none',
        gap: 70,
      },
    ),
  },
  blueprint: {
    name: '藍曬圖',
    look: look(
      'thin',
      '#1d4f91 #eaf3ff #eaf3ff #1d4f91 #2f64a8 #ffe08a',
      fonts(HEAVY, g('Noto Sans TC', 700), SANS),
      {
        layout: 'profile',
        title: 'outline',
        backdrop: 'grid',
        tint: 'duo',
        edge: 'none',
        folio: 'title',
        bracket: 'none',
        gap: 80,
      },
    ),
  },
  folder: {
    name: '機密檔案',
    look: look(
      'form',
      '#efe3c4 #2e2820 #3c3a34 #f4ead0 #dfcfa6 #b3372b',
      fonts(HEAVY, g('Noto Sans TC', 700), g('LXGW WenKai Mono TC', 400)),
      {
        layout: 'profile',
        title: 'solid',
        backdrop: 'folder',
        tint: 'gray',
        edge: 'tab',
        folio: 'plain',
        bracket: 'none',
        gap: 60,
      },
    ),
  },
  punk: {
    name: '街頭龐克',
    look: look(
      'slant',
      '#ffd60a #111111 #111111 #ffd60a #ffe866 #e5383b',
      fonts(HEAVY, HEAVY, SANS),
      {
        title: 'ribbon',
        tilt: -6,
        backdrop: 'hazard',
        tint: 'gray',
        halo: 12,
        edge: 'none',
        folio: 'block',
        bracket: 'none',
        gap: 90,
      },
    ),
  },
  minimal: {
    name: '留白',
    look: look(
      'list',
      '#ffffff #26282c #26282c #ffffff #f3f4f6 #8a9099',
      fonts(g('Noto Sans TC', 300), g('Noto Sans TC', 700), g('Noto Sans TC', 300)),
      {
        layout: 'spread',
        title: 'solid',
        edge: 'none',
        folio: 'plain',
        bracket: 'none',
        gap: 140,
      },
    ),
  },
  stars: {
    name: '星圖',
    look: look(
      'tome',
      '#101b3b #eef0fa #e6c678 #14204a #1c2b58 #e6c678',
      fonts(MING, MING, SERIF),
      {
        layout: 'ghost',
        title: 'rules',
        backdrop: 'stars',
        edge: 'none',
        folio: 'dash',
        mark: false,
        bracket: 'corner',
        gap: 80,
      },
    ),
  },
  comic: {
    name: '漫畫',
    look: look(
      'comic',
      '#ffffff #111111 #111111 #ffffff #e2e2e2 #e23b3b',
      fonts(g('Dela Gothic One', 400), HEAVY, SANS),
      {
        title: 'jump',
        titleSize: 112,
        backdrop: 'speed',
        tint: 'color',
        halo: 14,
        edge: 'none',
        folio: 'block',
        bracket: 'none',
        gap: 90,
      },
    ),
  },
  lab: {
    name: '研究手冊',
    look: look(
      'ticket',
      '#f7faf9 #20302f #1f7a72 #ffffff #dcebe8 #e08a2e',
      fonts(HEAVY, g('Noto Sans TC', 700), SANS),
      {
        layout: 'banner',
        title: 'block',
        backdrop: 'dots',
        strength: 70,
        edge: 'tab',
        folio: 'tab',
        bracket: 'none',
        gap: 80,
      },
    ),
  },
  sumi: {
    name: '水墨',
    look: look(
      'list',
      '#faf8f3 #22201e #2b2826 #faf8f3 #e8e3d8 #b5392c',
      fonts(g('Yuji Boku', 400), KAI, KAI),
      {
        title: 'glow',
        backdrop: 'ink',
        tint: 'gray',
        halo: 6,
        edge: 'text',
        folio: 'circle',
        bracket: 'corner',
        gap: 110,
      },
    ),
  },
  banner: {
    name: '騎士團旗',
    look: look(
      'flag',
      '#f8f5ee #1f2a44 #1f3a6e #fdf6e0 #e4e6ee #c39a3c',
      fonts(MING, MING, SERIF),
      {
        layout: 'banner',
        title: 'ribbon',
        backdrop: 'corners',
        edge: 'none',
        folio: 'dash',
        mark: true,
        bracket: 'none',
        gap: 90,
      },
    ),
  },
  notebook: {
    name: '筆記本',
    look: look(
      'tab',
      '#fffdf6 #33405a #3f6fb5 #ffffff #e6eef9 #f08a5d',
      fonts(g('Iansui', 400), g('Iansui', 400), g('Iansui', 400)),
      {
        layout: 'side',
        title: 'offset',
        backdrop: 'notes',
        halo: 16,
        glow: 4,
        edge: 'none',
        folio: 'plain',
        bracket: 'none',
        gap: 50,
      },
    ),
  },
  index: {
    name: '色帶索引',
    look: look(
      'card',
      '#ffffff #2b2438 #5b3fa0 #ffffff #ece7f7 #f0a93b',
      fonts(HEAVY, g('Noto Sans TC', 700), SANS),
      {
        title: 'offset',
        backdrop: 'band',
        halo: 10,
        edge: 'tab',
        folio: 'tab',
        bracket: 'none',
        gap: 60,
      },
    ),
  },
} as const satisfies Record<string, { name: string; look: Look }>;
export type ThemeId = keyof typeof THEMES;
export const themeOf = (l: Look): ThemeId | '' =>
  (Object.keys(THEMES) as ThemeId[]).find(
    (k) => JSON.stringify(THEMES[k].look) === JSON.stringify(l),
  ) ?? '';

/** 只換顏色 */
export const PALETTES: readonly (readonly [name: string, colors: Colors])[] = [
  ['黑白', colors('#ffffff #111111 #000000 #ffffff #cccccc #555555')],
  ['黑白（柔）', colors('#ffffff #2a2a2a #444444 #ffffff #ececec #888888')],
  ['羊皮紙', colors('#f3e7cf #3a2614 #6e2f1d #f8edd6 #e4d0a8 #a3742f')],
  ['朱紅', colors('#fbf6ea #2a2320 #a8322a #fff8ea #efe2c8 #2f4a5f')],
  ['深海', colors('#f4f8fa #16303c #1c5d78 #ffffff #d8e8ee #e0913a')],
  ['森林', colors('#f8f8ef #26331f #3f6b3a #ffffff #e0e8d2 #b9812f')],
  ['紫藤', colors('#fbf9ff #2b2438 #5b3fa0 #ffffff #ece7f7 #f0a93b')],
  ['櫻花', colors('#fffafa #4a2f38 #d2607e #ffffff #fbe3ea #6fa58c')],
  ['夜空', colors('#101b3b #eef0fa #e6c678 #14204a #1c2b58 #e6c678')],
  ['血色', colors('#15121a #ece4e6 #8c1f33 #f8eef0 #2a2231 #c7a25a')],
  ['螢光', colors('#0b1416 #cfeee6 #38e0b8 #06120f #12262a #f0b64a')],
  ['警示黃', colors('#ffd60a #111111 #111111 #ffd60a #ffe866 #e5383b')],
];
export const paletteOf = (c: Colors): string =>
  PALETTES.find(([, p]) => JSON.stringify(p) === JSON.stringify(c))?.[0] ?? 'custom';
