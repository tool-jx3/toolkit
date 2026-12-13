/**
 * 7 個配色主題（本站自己設計的名稱與顏色；規格 3.3）與「主題＋強調色」的實際配色。
 * 半透明的顏色寫成 #rrggbbaa。
 */
import { withAlpha } from '@/core/color';
import type {
  Doc,
  FrameStyle,
  Palette,
  RuleStyle,
  SkeletonId,
  ThemeId,
  WindowVariant,
} from './model';

/** 由幾個基本色組出一套配色 */
function build(p: {
  bg: string;
  panel: string;
  line: string;
  text: string;
  textSub: string;
  accent: string;
  accent2: string;
  card: string;
  dark: boolean;
  glassTint?: string;
}): Palette {
  const tint = p.glassTint ?? (p.dark ? '#ffffff' : '#ffffff');
  return {
    bg: p.bg,
    panel: p.panel,
    line: p.line,
    lineSoft: withAlpha(p.line, p.dark ? 0.26 : 0.3),
    text: p.text,
    textSub: p.textSub,
    accent: p.accent,
    accent2: p.accent2,
    card: withAlpha(p.card, p.dark ? 0.88 : 0.8),
    cardLine: withAlpha(p.text, p.dark ? 0.26 : 0.24),
    glass: withAlpha(tint, p.dark ? 0.1 : 0.55),
    glassLine: withAlpha(p.dark ? p.accent : '#ffffff', p.dark ? 0.5 : 0.82),
    slot: withAlpha(p.text, 0.05),
    slotLine: withAlpha(p.text, p.dark ? 0.3 : 0.34),
    shadow: p.dark ? '#000000a6' : withAlpha(p.text, 0.22),
    dark: p.dark,
  };
}

export const THEME_PALETTES: Record<ThemeId, Palette> = {
  /* 紙本：米白的紙、深灰藍的字、磚紅點綴 */
  paper: build({
    bg: '#e9e5dc',
    panel: '#f5f2ec',
    line: '#2b2f38',
    text: '#1d2029',
    textSub: '#555c6b',
    accent: '#a8412d',
    accent2: '#7a6a52',
    card: '#fdfcf8',
    dark: false,
  }),
  /* 深海：深藍黑、冷白的字、淡藍點綴 */
  deepsea: build({
    bg: '#0e131c',
    panel: '#151c28',
    line: '#e3e8f1',
    text: '#f1f4f9',
    textSub: '#9aa6bb',
    accent: '#79a9f0',
    accent2: '#c7d3e6',
    card: '#182131',
    dark: true,
  }),
  /* 霓虹：純黑、白字、螢光青點綴、細格線 */
  neon: build({
    bg: '#07090b',
    panel: '#0f1114',
    line: '#f4f7f9',
    text: '#ffffff',
    textSub: '#a2acb6',
    accent: '#2ee6d6',
    accent2: '#ff4fa3',
    card: '#101317',
    dark: true,
  }),
  /* 古金：墨黑、象牙白的字、舊金點綴 */
  gold: build({
    bg: '#0d0c0a',
    panel: '#16130f',
    line: '#cfa968',
    text: '#f3e8d2',
    textSub: '#b49c73',
    accent: '#d2ad6b',
    accent2: '#8d7650',
    card: '#17140f',
    dark: true,
    glassTint: '#d2ad6b',
  }),
  /* 朱紅：暖墨、和紙白的字、朱紅與淡金 */
  vermilion: build({
    bg: '#151214',
    panel: '#1c181a',
    line: '#c7a46c',
    text: '#f1ebe0',
    textSub: '#b8ac9e',
    accent: '#e05a3a',
    accent2: '#c7a46c',
    card: '#1d191b',
    dark: true,
  }),
  /* 羊皮紙：米褐的紙、深褐的字、酒紅點綴 */
  parchment: build({
    bg: '#ddd1b9',
    panel: '#ece2cf',
    line: '#4b3a2c',
    text: '#2f251c',
    textSub: '#6d5946',
    accent: '#8a2e3a',
    accent2: '#8e7050',
    card: '#f6efe1',
    dark: false,
  }),
  /* 默片：冷黑、銀白的字、血紅點綴 */
  noir: build({
    bg: '#090b10',
    panel: '#0f1218',
    line: '#e6eaf0',
    text: '#e9edf3',
    textSub: '#b6c1d2',
    accent: '#e5485a',
    accent2: '#e6eaf0',
    card: '#11151d',
    dark: true,
  }),
};

/** 套用中的配色：自動配色（有的話）或主題，強調色換成使用者選的 */
export function activePalette(d: Pick<Doc, 'theme' | 'palette' | 'accent'>): Palette {
  const base = d.palette ?? THEME_PALETTES[d.theme] ?? THEME_PALETTES.deepsea;
  return d.accent ? { ...base, accent: d.accent } : base;
}

/** 主題對應的外框樣式（沒有專屬樣式的主題照骨架：4:3 畫廊襯板、直式雜誌／玻璃、其他細線） */
export function frameStyleFor(
  theme: ThemeId,
  skeleton: SkeletonId,
  variant: WindowVariant,
): FrameStyle {
  switch (theme) {
    case 'neon':
      return 'grid';
    case 'gold':
      return 'double';
    case 'vermilion':
      return 'lattice';
    case 'parchment':
      return 'letter';
    case 'noir':
      return 'cinema';
    default:
      if (skeleton === 'compact') return 'gallery';
      if (skeleton === 'portrait') return variant === 'alt' ? 'glass' : 'magazine';
      return 'hairline';
  }
}

/** 主題對應的規則帶字樣（沒有專屬的回傳 null＝照骨架） */
export function ruleStyleFor(theme: ThemeId): RuleStyle | null {
  if (theme === 'vermilion' || theme === 'parchment') return 'serif';
  if (theme === 'noir' || theme === 'neon') return 'tag';
  return null;
}
