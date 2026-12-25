import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { normalizePolish, type Polished, polishPreset, withPolish } from '@/core/polish';
import { hoursOf, type Session, whenText } from '@/core/sessions/book';
import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import type { Colors } from './kit';
import { POSTER_STYLES } from './styles';

export const TOOL_ID = 'session-poster';
export const STYLE_IDS = POSTER_STYLES.map((s) => s.id);
export interface PosterDoc {
  style: string;
  /** 底色、字、主色、配色、點綴 */
  colors: Colors;
  title: string;
  english: string;
  tagline: string;
  /** 一行一件，最多 5 行 */
  info: string;
  credit: string;
  emblem: EmblemId;
  image: AssetImageRef | null;
  /** 圖要露出哪裡（0～100）與放大（%） */
  focusX: number;
  focusY: number;
  zoom: number;
  seed: number;
}
/** 帶入一團：資訊整個換成這一團的時間、規則、玩家、時數 */
export function fillFrom(d: PosterDoc, s: Session): void {
  const hours = hoursOf(s);
  const who = s.players.map((p) => p.pl || p.pc).filter(Boolean);
  const info = [
    whenText(s),
    s.system && `規則：${s.system}`,
    who.length ? `玩家：${who.join('、')}` : '',
    [s.format, hours ? `約 ${hours} 小時` : ''].filter(Boolean).join('・'),
  ].filter(Boolean);
  d.title = s.title.slice(0, 30);
  d.english = '';
  if (info.length) d.info = info.join('\n').slice(0, 200);
  if (s.gm) d.credit = `主持：${s.gm}`.slice(0, 30);
}
const FIRST = 'victorian';
const styleOf = (id: string) => POSTER_STYLES.find((s) => s.id === id)!;
export const initialDoc = (): PosterDoc & Polished => ({
  style: FIRST,
  colors: styleOf(FIRST).palettes[0]!,
  title: '霧港的最後一班船',
  english: 'The Last Ferry',
  tagline: '沒有人記得它什麼時候開走',
  info: '12 月 27 日（六）19:30\n規則：克蘇魯的呼喚 7 版\n4 位玩家・新手歡迎\n線上語音・約 5 小時',
  credit: '主持：阿霧',
  emblem: 'ship',
  image: null,
  focusX: 50,
  focusY: 50,
  zoom: 100,
  seed: 7,
});
export function normalize(raw: unknown): PosterDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const style = asOneOf(d.style, STYLE_IDS, f.style);
  const colors = Array.isArray(d.colors) ? d.colors : [];
  return {
    style,
    colors: styleOf(style).palettes[0]!.map((c, i) => asHex(colors[i], c)) as unknown as Colors,
    title: asText(d.title, f.title, 30),
    english: asText(d.english, f.english, 50),
    tagline: asText(d.tagline, f.tagline, 40),
    info: asText(d.info, f.info, 200),
    credit: asText(d.credit, f.credit, 30),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    image: asImageRef(d.image),
    focusX: asInt(d.focusX, 50, 0, 100),
    focusY: asInt(d.focusY, 50, 0, 100),
    zoom: asInt(d.zoom, 100, 100, 300),
    seed: asInt(d.seed, f.seed, 1, 99999),
  };
}
/** 換風格：顏色換成那一種的；後製還是上一種風格附的（沒有自己調過）才一起換 */
export function chooseStyle(d: PosterDoc & Polished, id: string): void {
  const [from, to] = [styleOf(d.style), styleOf(id)];
  d.style = id;
  d.colors = to.palettes[0]!;
  const theirs = normalizePolish(polishPreset(from.polish ?? '')?.polish);
  if (JSON.stringify(d.polish) !== JSON.stringify(theirs)) return;
  const next = normalizePolish(polishPreset(to.polish ?? '')?.polish);
  if (next) d.polish = next;
  else delete d.polish;
}
export const tool = createDocTool(
  withPolish<PosterDoc>({
    id: TOOL_ID,
    initial: () => {
      const d = initialDoc();
      const polish = normalizePolish(polishPreset(styleOf(FIRST).polish ?? '')?.polish);
      return polish ? { ...d, polish } : d;
    },
    normalize,
  }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: PosterDoc) => [d.image?.id];
