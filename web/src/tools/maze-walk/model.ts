import { asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';

export const TOOL_ID = 'maze-walk';
export const THEMES = ['dungeon', 'hedge', 'hospital', 'ship'] as const;
export type Theme = (typeof THEMES)[number];
/** auto：走過的才畫出來；full：一開始就有整張；none：沒有地圖 */
export const MAPS = ['auto', 'full', 'none'] as const;
export type MapKind = (typeof MAPS)[number];
export interface MazeDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  lose: string;
  theme: Theme;
  cols: number;
  rows: number;
  loops: number;
  /** 一行一張，照離起點的遠近放 */
  notes: string;
  keys: number;
  map: MapKind;
  time: number;
  seed: number;
}
export const TEXT: Record<Theme, Pick<MazeDoc, 'title' | 'intro' | 'win' | 'lose' | 'notes'>> = {
  dungeon: {
    title: '古堡地下',
    intro: '石階在身後崩塌了。火把照得到的地方，只有前面幾步。',
    win: '你推開沉重的門，外面是黎明前的樹林。',
    lose: '火把滅了。黑暗裡，有東西離你很近。',
    notes:
      '牆上刻著一行字：「不要相信左邊。」\n一截燒短的蠟燭，蠟還是軟的。\n撕下來的日記：「第九天。牠學會了我的聲音。」',
  },
  hedge: {
    title: '夏夜的樹籬迷宮',
    intro: '舞會的音樂越來越遠。樹籬比你記得的還要高。',
    win: '樹籬的盡頭有一扇小鐵門，你回到了草坪上。',
    lose: '音樂停了。整座花園一點聲音也沒有。',
    notes:
      '一隻白手套，還是溫的。\n長椅上放著喝了一半的香檳。\n邀請卡背面寫著：「她從來沒有離開過這裡。」',
  },
  hospital: {
    title: '廢棄病院 B2',
    intro: '電梯門在你身後關上，按鈕全都不亮了。',
    win: '安全門的另一邊，是停車場冰冷的空氣。',
    lose: '走廊盡頭的燈，一盞一盞往你這裡熄滅。',
    notes:
      '病歷夾，最後一頁寫著今天的日期。\n推床上的床單，剛剛才有人躺過。\n牆上用指甲刻的字：「不要跑，它聽得到。」',
  },
  ship: {
    title: '第七層甲板',
    intro: '警報停了，重力還在。隊友的通訊只剩下雜訊。',
    win: '氣閘門打開，救生艙的燈亮著綠色。',
    lose: '氧氣殘量：0%。',
    notes:
      '壞掉的面罩，裂痕是從裡面往外的。\n終端機的最後一筆紀錄：「它在通風管裡。」\n一枚識別證，照片被刮掉了。',
  },
};
/** 每種樣子配的開場圖 */
export const OPENING: Record<Theme, OpeningPick> = {
  dungeon: 'stairs',
  hedge: 'fountain',
  hospital: 'ward',
  ship: 'ship',
};
export const initialDoc = (): MazeDoc => ({
  ...TEXT.dungeon,
  theme: 'dungeon',
  opening: OPENING.dungeon,
  cols: 6,
  rows: 6,
  loops: 25,
  keys: 1,
  map: 'auto',
  time: 0,
  seed: 1,
});
export function normalize(raw: unknown): MazeDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, OPENING[asOneOf(d.theme, THEMES, f.theme)]),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    theme: asOneOf(d.theme, THEMES, f.theme),
    cols: asInt(d.cols, f.cols, 4, 14),
    rows: asInt(d.rows, f.rows, 4, 14),
    loops: asInt(d.loops, f.loops, 0, 100),
    notes: asText(d.notes, f.notes, 1200),
    keys: asInt(d.keys, f.keys, 0, 4),
    map: asOneOf(d.map, MAPS, f.map),
    time: asInt(d.time, f.time, 0, 3600),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<MazeDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
