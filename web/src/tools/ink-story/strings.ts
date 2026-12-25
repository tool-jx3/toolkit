import type { InkDoc } from './model';

export const LAYOUT_LABEL: Record<InkDoc['layout'], string> = {
  scroll: '一直往下接',
  page: '一次一頁',
  chat: '聊天',
};
export interface Snippet {
  label: string;
  text: string;
  /** 說明 */
  note: string;
}
/** 小抄：點一下插到游標的地方 */
export const SNIPPETS: readonly { title: string; list: readonly Snippet[] }[] = [
  {
    title: '選項',
    list: [
      { label: '選一次就消失', text: '* [選項]\n    選了之後發生的事。\n', note: '* 星號' },
      { label: '可以一直選', text: '+ [選項]\n    選了之後發生的事。\n', note: '+ 加號' },
      {
        label: '有條件才出現',
        text: '* {變數 > 0} [選項]\n    選了之後發生的事。\n',
        note: '{條件}',
      },
      { label: '選項裡的選項', text: '* * [再選一次]\n    往下一層。\n', note: '* * 兩個星號' },
      { label: '收回來', text: '- 不管選哪一個都會走到這裡。\n', note: '- 減號' },
      { label: '沒得選時走這裡', text: '* -> 節的名字\n', note: '後備的路' },
    ],
  },
  {
    title: '節',
    list: [
      { label: '新的一節', text: '\n=== 新的節 ===\n內文。\n-> END\n', note: '=== 名字 ===' },
      { label: '小節', text: '= 小節\n內文。\n', note: '= 名字' },
      { label: '前往', text: '-> 節的名字\n', note: '->' },
      { label: '走過去再回來', text: '-> 節的名字 ->\n', note: '那一節最後寫 ->->' },
      { label: '結束', text: '-> END\n', note: '-> END' },
    ],
  },
  {
    title: '變數與條件',
    list: [
      { label: '新的變數', text: 'VAR 體力 = 10\n', note: 'VAR' },
      { label: '加減', text: '~ 體力 -= 1\n', note: '~ 波浪號' },
      {
        label: '有條件的句子',
        text: '{體力 > 5: 你還撐得住。|你快不行了。}\n',
        note: '{條件: 是|不是}',
      },
      {
        label: '很長的條件',
        text: '{ 體力 > 5:\n    你還撐得住。\n- else:\n    你快不行了。\n}\n',
        note: '- else:',
      },
      { label: '每次來不一樣', text: '{第一次來。|第二次來。|又來了。}\n', note: '{一|二|三}' },
      { label: '隨機一句', text: '{~也許是風。|也許不是。}\n', note: '{~一|二}' },
      {
        label: '擲骰',
        text: '~ temp 骰 = RANDOM(1, 100)\n{骰 <= 50: 成功|失敗}（{骰}）\n',
        note: 'RANDOM(最小, 最大)',
      },
      { label: '清單', text: 'LIST 線索 = 鑰匙, 信\n', note: '~ 線索 += 鑰匙' },
      { label: '來過沒有', text: '{節的名字: 你來過這裡。}\n', note: '節的名字就是來過幾次' },
    ],
  },
  {
    title: '標籤（本站的畫面會照著做）',
    list: [
      { label: '標題', text: '# 標題: 第一章\n', note: '# 標題:' },
      { label: '放圖', text: '# 圖: 圖的名字\n', note: '圖在「樣子」裡放' },
      { label: '上方固定的圖', text: '# 背景圖: 圖的名字\n', note: '換場景用；寫「無」拿掉' },
      { label: '放謎題', text: '# 謎題: 謎題的名字\n', note: '解開才出現選項；謎題在「樣子」裡放' },
      { label: '不用解開的選項', text: '+ [放棄 # 先選]\n', note: '# 先選' },
      { label: '結局的名字', text: '# 結局: 天亮\n', note: '放在 -> END 前面那一句' },
      { label: '清空畫面', text: '# 清空\n', note: '# 清空' },
      { label: '震動', text: '# 震動\n', note: '也有 # 大字、# 小字、# 置中' },
      { label: '說話的人', text: '名字：台詞\n', note: '名字在「樣子」裡加' },
      { label: '不能選的選項', text: '+ [鎖住的門 # 不能選]\n', note: '# 不能選' },
    ],
  },
];
export const S = {
  name: 'ink 分支劇情',
  usage: [
    '左邊寫、右邊馬上玩。第一次用先開範例「三分鐘學會 ink」，照著改。',
    '「小抄」裡的每一種寫法，點一下就插到游標的地方。',
    '寫錯會標出是哪一行。改了內文，右邊會照剛才選過的路再走一次，不用從頭玩。',
    '「試玩」自動玩幾百次：哪些結局到得了、哪裡沒有路、哪一節從來沒走到，都列出來。',
    '匯出一個網頁檔，傳給別人就能玩；也能存成 .ink 或 .json，放進 Unity、Godot 等遊戲引擎。',
  ],
  player: {
    start: '開始',
    resume: '接著讀',
    fromStart: '從頭開始',
    next: '繼續',
    back: '退回上一個選擇',
    again: '從頭開始',
    end: '完',
    found: '看過 {n} 種結局',
    broken: '內文還有地方寫錯，改好就能玩。',
    trouble: '故事走到這裡斷了：這裡沒有寫接下來要去哪裡。',
    yes: '有',
    no: '沒有',
    none: '沒有',
    unsolved: '解開上面的謎題，才能往下走。',
    solved: '解開了。',
  },
} as const;
