import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { CHARM_IDS, type CharmId } from '@/core/vector/charms';
import {
  DRESS_PICKS,
  type DressPick,
  HAIRS,
  type HairId,
  WEAPONS,
  type WeaponId,
} from '@/core/vector/heroine';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'anime-title';
export const STYLES = ['magical', 'dark', 'retro'] as const;
export type StyleId = (typeof STYLES)[number];
export const NUMBERINGS = ['han', 'digit', 'sharp', 'english'] as const;
export type Numbering = (typeof NUMBERINGS)[number];
/** 主色、配色、點綴 */
export const STYLE_COLORS: Record<StyleId, [string, string, string]> = {
  magical: ['#f0609a', '#8a6be0', '#ffd866'],
  dark: ['#c22748', '#4a3a78', '#d9c89a'],
  retro: ['#e8453c', '#2458a8', '#ffc530'],
};
export interface TitleDoc {
  title: string;
  english: string;
  episode: number;
  numbering: Numbering;
  subtitle: string;
  eyecatch: string;
  nextTitle: string;
  nextText: string;
  ending: string;
  endText: string;
  style: StyleId;
  colors: [string, string, string];
  charm: CharmId;
  image: AssetImageRef | null;
  /** 圖的大小（%） */
  scale: number;
  hair: HairId;
  hairColor: string;
  dress: DressPick;
  weapon: WeaponId;
  seed: number;
}
export const initialDoc = (): TitleDoc => ({
  title: '星光魔法少女隊',
  english: 'STARLIGHT MAGICAL GIRLS',
  episode: 1,
  numbering: 'han',
  subtitle: '轉學生帶來的流星',
  eyecatch: '休息一下，馬上回來！',
  nextTitle: '鐘塔上的茶會',
  nextText:
    '鎮上的時鐘同時停了。\n只有舊鐘塔的窗戶還亮著燈，裡面擺好了五人份的茶。\n少的那一杯，是誰的？',
  ending: '待續',
  endText: 'TO BE CONTINUED',
  style: 'magical',
  colors: [...STYLE_COLORS.magical],
  charm: 'star',
  image: null,
  scale: 100,
  hair: 'twin',
  hairColor: '#f7b6cb',
  dress: 'auto',
  weapon: 'staff',
  seed: 1,
});
export function normalize(raw: unknown): TitleDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const style = asOneOf(d.style, STYLES, f.style);
  const colors = Array.isArray(d.colors) ? d.colors : [];
  return {
    title: asText(d.title, f.title, 20),
    english: asText(d.english, f.english, 40),
    episode: asInt(d.episode, f.episode, 1, 999),
    numbering: asOneOf(d.numbering, NUMBERINGS, f.numbering),
    subtitle: asText(d.subtitle, f.subtitle, 30),
    eyecatch: asText(d.eyecatch, f.eyecatch, 24),
    nextTitle: asText(d.nextTitle, f.nextTitle, 30),
    nextText: asText(d.nextText, f.nextText, 160),
    ending: asText(d.ending, f.ending, 12),
    endText: asText(d.endText, f.endText, 40),
    style,
    colors: STYLE_COLORS[style].map((c, i) => asHex(colors[i], c)) as TitleDoc['colors'],
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    image: asImageRef(d.image),
    scale: asInt(d.scale, f.scale, 40, 220),
    hair: asOneOf(d.hair, HAIRS, f.hair),
    hairColor: asHex(d.hairColor, f.hairColor),
    dress: asOneOf(d.dress, DRESS_PICKS, f.dress),
    weapon: asOneOf(d.weapon, WEAPONS, f.weapon),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
const HAN = '零一二三四五六七八九';
/** 1～999 的中文數字（十、二十一、一百零五） */
export function hanNumber(n: number): string {
  const [h, t, o] = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
  return `${h ? `${HAN[h]}百` : ''}${t ? `${t === 1 && !h ? '' : HAN[t]}十` : h && o ? '零' : ''}${o || !n ? HAN[o] : ''}`;
}
export const episodeText = (n: number, how: Numbering): string =>
  how === 'han'
    ? `第${hanNumber(n)}話`
    : how === 'digit'
      ? `第 ${n} 話`
      : how === 'sharp'
        ? `#${String(n).padStart(2, '0')}`
        : `Episode ${n}`;
/** 演完一話：下一話的標題變成這一話的 */
export function advance(d: TitleDoc): void {
  d.episode = Math.min(999, d.episode + 1);
  if (d.nextTitle.trim()) d.subtitle = d.nextTitle;
  d.nextTitle = '';
  d.nextText = '';
}
export const tool = createDocTool(
  withPolish<TitleDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: TitleDoc) => [d.image?.id];
