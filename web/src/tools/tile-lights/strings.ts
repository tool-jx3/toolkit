import type { LightsDoc, Theme } from './model';
import type { LevelId, Link } from './rules';

export const THEME_LABEL: Record<Theme, string> = { rune: '符文石板', lamp: '燈', crystal: '水晶' };
export const LEVEL_LABEL: Record<LevelId, string> = { easy: '簡單', normal: '普通', hard: '困難' };
export const LINK_LABEL: Record<Link, string> = {
  cross: '十字（自己和上下左右）',
  diagonal: '斜角（自己和四個斜角）',
  ring: '一圈（自己和周圍八塊）',
  beside: '只有旁邊（自己不變）',
};
export const LINK_RULE: Record<Link, string> = {
  cross: '按一塊，它和上下左右會一起變。',
  diagonal: '按一塊，它和四個斜角會一起變。',
  ring: '按一塊，它和周圍一圈會一起變。',
  beside: '按一塊，它自己不變，上下左右會變。',
};
export const THEME_TEXT: Record<Theme, Pick<LightsDoc, 'title' | 'intro' | 'win' | 'lose'>> = {
  rune: {
    title: '會發光的石板',
    intro: '地上鋪著刻了符文的石板，踩上去，光就跟著腳步亮起又熄滅。讓整片石板都亮起來。',
    win: '最後一道符文亮起，正前方的石門無聲地滑開。',
    lose: '所有的光同時熄滅，石板又回到一開始的樣子。',
  },
  lamp: {
    title: '配電室的燈號',
    intro: '面板上的燈全都接在一起，按一顆，旁邊的也跟著變。讓所有的燈都亮起來，電梯才有電。',
    win: '低沉的嗡嗡聲響起，電梯的燈亮了。',
    lose: '啪的一聲，保險絲又跳了。',
  },
  crystal: {
    title: '共鳴的水晶',
    intro: '碰一下水晶，周圍的也會跟著共鳴。讓整片水晶都亮起來。',
    win: '所有的水晶發出同一個音，封印解開了。',
    lose: '刺耳的雜音響起，水晶全部暗了下去。',
  },
};
export const S = {
  name: '石板機關',
  usage: [
    '按一塊，照「連動」的方式讓旁邊的跟著亮或暗；全部變成目標的樣子就過關。',
    '同一塊按兩次等於沒按，先按哪一塊也沒差別，所以解答只要寫「按哪幾塊」。最少按幾次寫在預覽的下面。',
    '「能多按幾次」設 3，最少 5 次的題目就只能按 8 次；設 0 不限制。',
    '不想先告訴玩家規則時，把「寫出連動的規則」關掉，讓他們自己試出來。',
    '實體跑團時，把「題目」的圖放在桌上，玩家說要踩哪一塊，你照規則翻。',
  ],
  player: {
    start: '開始',
    again: '再試一次',
    board: '石板',
    on: '亮著',
    off: '暗的',
    cell: '第 {y} 排第 {x} 塊，{state}',
    moves: '按了 {n} 次',
    left: '還能按 {n} 次',
    lit: '亮了 {n}／{all}',
    time: '剩下 {t}',
    undo: '退一步',
    reset: '重來',
  },
} as const;
