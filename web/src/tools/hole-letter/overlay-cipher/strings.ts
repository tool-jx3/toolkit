import type { SheetShape } from './model';

export const SHAPE_LABEL: Record<SheetShape, string> = { wide: '橫', square: '方', tall: '直' };
export const S = {
  name: '疊圖密碼',
  usage: [
    '每張紙單獨看都只有雜點，疊在一起對齊，藏的字才會浮出來；少一張就什麼都看不出來。',
    '把每張紙分給不同的玩家。紙的底是透明的，在 CCFOLIA 放成同樣大小的面板，疊起來就能解。',
    '印出來用也可以：印在投影片上，或印在薄紙上對著燈看。',
    '放進 CCFOLIA 時每張圖的大小要一樣，而且不要縮到太小，點糊掉就對不起來了。',
    '「玩家的 HTML」可以直接拖著紙疊，靠近對齊的位置會吸住。',
  ],
  player: {
    start: '開始',
    hint: '拖曳紙張，把它們疊在一起。選到一張紙後也可以用方向鍵移動。',
    sheet: '{name}，可以拖曳',
    again: '打散重來',
  },
} as const;
