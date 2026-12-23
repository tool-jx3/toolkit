import type { Look, Mark } from './model';
import type { Kind } from './rules';

export const KIND_LABEL: Record<Kind, string> = {
  chess: '西洋棋',
  xiangqi: '象棋',
  go: '圍棋',
  shogi: '將棋',
};
export const LOOK_LABEL: Record<Look, string> = { wood: '木頭', paper: '紙本', night: '深色' };
export const MARK_LABEL: Record<Mark, string> = { ring: '圈', cross: '叉', spot: '標出這一格' };
export const S = {
  name: '棋局道具',
  usage: [
    '在「擺棋」選一枚棋子，再點棋盤就放上去；點到一樣的棋子會拿掉。西洋棋、象棋、將棋也可以貼上 FEN（將棋是 SFEN）。',
    '「盤面」的圖就是線索圖；用圈、叉或標出格子，可以把密碼藏在盤面裡。',
    '要讓玩家下完它：到「走法」把正確的走法照順序錄下來，第一步是玩家的，第二步是對手的，輪流下去。',
    '玩家的網頁只認你錄的走法，不檢查合不合規則，也不會自己下棋；有別的正解時，玩家走了也算錯。',
    '「解答」的圖給主持人看：每一步畫成箭頭，旁邊寫好記譜。正確的走法會放在玩家的網頁裡，懂技術的人找得到。',
  ],
  player: {
    start: '坐下來',
    again: '再下一次',
    board: '棋盤',
    cell: '{at}：{piece}',
    empty: '空的',
    turn: '輪到你（{side}）。',
    pick: '選了{piece}，再點要去的地方。',
    reply: '對手走了 {move}。',
    right: '對手正在想…',
    left: '還能走錯 {n} 次',
    lost: '棋盤又回到一開始的樣子。',
    hand: '手上的棋子',
  },
} as const;
