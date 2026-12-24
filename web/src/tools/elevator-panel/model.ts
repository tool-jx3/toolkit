import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';

export const TOOL_ID = 'elevator-panel';
export const LOOKS = ['steel', 'brass', 'old'] as const;
export type Look = (typeof LOOKS)[number];
export interface ElevatorDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  floors: string;
  /** 一開始停在哪一層 */
  start: string;
  order: string;
  /** 隱藏的樓層顯示成什麼 */
  secret: string;
  win: string;
  look: Look;
  columns: number;
  /** 顯示器與亮燈的顏色 */
  glow: string;
  /** 圖上亮著的按鈕 */
  lit: string;
  /** 面板上多一顆沒有字的按鈕 */
  blank: boolean;
  brand: string;
  wear: number;
}
export const initialDoc = (): ElevatorDoc => ({
  title: '不存在的樓層',
  intro: '凌晨兩點，大樓只剩一部電梯還亮著。有人說，照著對的順序按，就會到那一層。',
  opening: 'elevator',
  floors: [
    '10｜瞭望餐廳｜桌上的餐具擺得整整齊齊，椅子全都面向窗外。',
    '9｜會議室｜投影機還開著，牆上是一片空白的光。',
    '8｜辦公室｜電話響了。響到第三聲，停了。',
    '7｜辦公室｜走廊的燈一盞一盞往這邊熄滅。',
    '6｜資料室｜紙箱堆到天花板，有一箱寫著你的名字。',
    '5｜辦公室｜一個女人站在門外，低著頭，沒有要進來的意思。',
    '3｜診所｜候診的號碼燈跳了一下，叫的是下一號。',
    '2｜商場｜鐵門都拉下來了，廣播還在放音樂。',
    '1｜大廳｜警衛的位子是空的，茶還在冒煙。',
    'B1｜停車場｜只有一部車，引擎蓋是熱的。',
  ].join('\n'),
  start: '1',
  order: '3, 2, 6, 2, 10, 5, 1',
  secret: '4',
  win: '門打開了。走廊和一樓一模一樣，只是所有的東西都是反的，也沒有任何聲音。',
  look: 'steel',
  columns: 2,
  glow: '#ff5a3c',
  lit: '6',
  blank: false,
  brand: '永昇電梯',
  wear: 35,
});
export function normalize(raw: unknown): ElevatorDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
    floors: asText(d.floors, f.floors, 3000),
    start: asText(d.start, f.start, 4),
    order: asText(d.order, f.order, 80),
    secret: asText(d.secret, f.secret, 4),
    win: asText(d.win, f.win, 600),
    look: asOneOf(d.look, LOOKS, f.look),
    columns: asInt(d.columns, f.columns, 1, 4),
    glow: asHex(d.glow, f.glow),
    lit: asText(d.lit, f.lit, 40),
    blank: asBool(d.blank, f.blank),
    brand: asText(d.brand, f.brand, 16),
    wear: asInt(d.wear, f.wear, 0, 100),
  };
}
export const tool = createDocTool<ElevatorDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
