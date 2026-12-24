/** 聊天欄自己的狀態：在哪個分頁、用誰說話、讀到哪裡 */
import { create } from 'zustand';
import { MAIN_TAB, type Message, type Tables } from './model';

export const useTalk = create<{
  tab: string;
  /** 用哪個棋子說話；空＝自己 */
  piece: string;
  /** 密語的對象 */
  to: string[];
  text: string;
  /** 每個分頁讀到第幾則 */
  seen: Record<string, number>;
  /** 剛進來時已經有的不算沒讀過、立繪也不跳出來 */
  since: number;
  /** 每按一次加一：聊天欄把游標放進輸入框 */
  focus: number;
}>(() => ({ tab: MAIN_TAB, piece: '', to: [], text: '', seen: {}, since: 0, focus: 0 }));

export const inTab = (t: Tables, tab: string): Message[] =>
  Object.values(t.messages)
    .filter((m) => m.tab === tab)
    .sort((a, b) => a.n - b.n);
export const lastN = (t: Tables): number => {
  let n = 0;
  for (const m of Object.values(t.messages)) if (m.n > n) n = m.n;
  return n;
};
export const unread = (
  t: Tables,
  seen: Record<string, number>,
  since: number,
  me: string,
  tab: string,
): number =>
  Object.values(t.messages).filter(
    (m) => m.tab === tab && m.by !== me && m.n > Math.max(since, seen[tab] ?? 0),
  ).length;

/** 進房時：之前的都算讀過 */
export const startTalk = (t: Tables): void =>
  useTalk.setState({ tab: MAIN_TAB, piece: '', to: [], text: '', seen: {}, since: lastN(t) });
/** 把一段字放進輸入框（指令、聊天面板） */
export const putText = (text: string): void =>
  useTalk.setState((s) => ({ text, focus: s.focus + 1 }));
/** 用這個棋子說話 */
export const speakAs = (piece: string): void =>
  useTalk.setState((s) => ({ piece, focus: s.focus + 1 }));
