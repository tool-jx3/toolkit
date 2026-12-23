import type { EmblemId } from '@/core/vector/emblems';
import type { KeyMark, Listen, Paper, Score, SymbolSet } from './model';
import type { Key } from './rules';
import type { Voice } from './tone';

export const VOICE_LABEL: Record<Voice, string> = {
  piano: '鋼琴',
  box: '音樂盒',
  organ: '風琴',
  bell: '鐘',
};
export const SCORE_LABEL: Record<Score, string> = {
  staff: '五線譜',
  number: '簡譜',
  symbol: '符號譜',
};
export const PAPER_LABEL: Record<Paper, string> = { plain: '白紙', old: '舊紙', dark: '黑底' };
export const KEY_LABEL: Record<Key, string> = {
  C: 'C 大調',
  G: 'G 大調',
  D: 'D 大調',
  F: 'F 大調',
  Bb: '降 B 大調',
};
export const SYMBOL_LABEL: Record<SymbolSet, string> = {
  sky: '天象',
  beast: '動物',
  object: '器物',
};
export const MARK_LABEL: Record<KeyMark, string> = {
  none: '不寫',
  letter: '音名（C D E）',
  number: '數字（1 2 3）',
  symbol: '符號',
};
export const LISTEN_LABEL: Record<Listen, string> = {
  no: '不能聽',
  once: '只能聽一次',
  free: '隨時可以聽',
};
/** 1～7 各用哪個符號 */
export const SYMBOLS: Record<SymbolSet, readonly EmblemId[]> = {
  sky: ['sun', 'crescent', 'star5', 'comet', 'lightning', 'drop', 'flame'],
  beast: ['lion', 'raven', 'snake', 'stag', 'fish', 'wolf', 'moth'],
  object: ['key', 'crown', 'sword', 'bell', 'book', 'chalice', 'hourglass'],
};
/** 現成的旋律（前三首是自己編的，後三首是公有領域的老歌） */
export const TUNES: readonly { name: string; score: string; bpm: number }[] = [
  {
    name: '音樂盒的搖籃曲（自編）',
    bpm: 84,
    score: "3 5 6 5 | 3 2 1 - | 2 3 5, 1 | 2 - - 0 |\n3 5 6 1' | 6 5 3 - | 2_ 3_ 2 1 6, | 1 - - 0",
  },
  { name: '教堂的鐘聲（自編）', bpm: 66, score: '6 - 3 - | 4 - 1 - | 2 - 6, - | 7, - - -' },
  {
    name: '祭典的笛聲（自編）',
    bpm: 120,
    score:
      "6_ 7_ 1' 7 6 | 4 3 - 0 | 3_ 4_ 6 4 3 | 1 7, - 0 |\n6_ 7_ 1' 7 6 | 4 3 - 0 | 1 7, 1 3 | 6, - - 0",
  },
  { name: '小星星', bpm: 100, score: '1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 -' },
  { name: '歡樂頌', bpm: 112, score: '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2_ 2 -' },
  { name: '倫敦鐵橋', bpm: 112, score: '5. 6_ 5 4 | 3 4 5 - | 2 3 4 - | 3 4 5 -' },
];
export const S = {
  name: '旋律謎題',
  usage: [
    "用數字寫旋律：1～7 是 Do 到 Si，0 是休止；' 高八度、, 低八度，# 和 b 是升降，- 多一拍、_ 減半、. 附點，| 分小節。",
    '同一段旋律有三種譜：五線譜、簡譜、符號譜。符號譜要配「對照表」才看得懂，兩張可以放在不同的地方讓玩家找。',
    '玩家的網頁有鍵盤，按順序彈對所有的音就看得到線索；節奏不算，彈錯了接著重彈就好。',
    '線索用旋律當密碼加密放在網頁裡，不過懂技術的人仍然拆得開，不要放真的祕密。',
    '「聲音」可以下載整段旋律，跑團時直接放給玩家聽，請他們彈回來。',
  ],
  player: {
    start: '走近鋼琴',
    keys: '鍵盤',
    key: '{name} 鍵',
    listen: '聽一次',
    stop: '停',
    clear: '從頭彈',
    count: '彈了 {n}／{all} 個音',
    played: '彈了 {n} 個音',
    wrong: '好像不太對，再試一次。',
    again: '再彈一次',
    how: '點琴鍵，或用鍵盤的 A S D F… 彈（黑鍵是上面那一排）。',
  },
} as const;
