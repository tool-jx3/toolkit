/** 範例（本站自己寫的）：順序是由上往下、由左往右；一行「字|顏色的代號」。骰子比較常往下走，所以常見的放下面 */
const TONES: Record<string, string> = {
  sun: '#f3cf6b',
  fair: '#bcd9e6',
  gray: '#aeb6bd',
  rain: '#6f96b8',
  storm: '#485a78',
  odd: '#8d6bb0',
  green: '#a9c98b',
  deep: '#5d8257',
  warn: '#dd8f5a',
  bad: '#b85448',
  calm: '#e5dcc3',
  gold: '#e3b34f',
};
export const cellsOf = (source: string): { text: string; color: string }[] =>
  source
    .trim()
    .split('\n')
    .map((l) => {
      const [text, tone] = l.trim().split('|');
      return { text: text!, color: TONES[tone ?? ''] ?? '#d9d4c7' };
    });
export const PRESETS = {
  weather: {
    name: '天氣',
    title: '北谷的天氣',
    unit: '天',
    cells: `
血月|odd
雷雨|storm
濃霧|gray
颱風|storm
大雨|rain
霧雨|rain
下雪|fair
陣雨|rain
悶熱|warn
陰天|gray
起風|fair
毛毛雨|rain
多雲|gray
晴時多雲|fair
飄雲|fair
涼爽|fair
晴天|sun
晴天|sun
萬里無雲|sun`,
  },
  forest: {
    name: '森林旅行',
    title: '穿過黑森林',
    unit: '步',
    cells: `
森林的主人|odd
狼群包圍|bad
唱歌的石頭|odd
設好的陷阱|bad
有人在跟蹤|warn
廢棄的獵屋|calm
斷掉的橋|warn
新鮮的腳印|warn
走錯路|warn
岔路|calm
野獸的骨頭|warn
溪水|green
倒木擋路|calm
密密的樹|deep
鳥突然安靜|calm
空地|green
林間小徑|deep
小徑|deep
陽光照進來|sun`,
  },
  city: {
    name: '城市氣氛',
    title: '這座城市今晚的氣氛',
    unit: '晚',
    cells: `
城裡失火|bad
暴動|bad
奇蹟的傳聞|odd
宵禁|storm
警察搜查|warn
名人死了|storm
罷工|warn
物價上漲|warn
有人失蹤|storm
議論紛紛|gray
幫派談判|warn
停電|gray
外地人變多|calm
照常營業|calm
新店開張|green
市集|green
平靜|fair
平靜|fair
節慶|gold`,
  },
} as const;
export type PresetId = keyof typeof PRESETS;
