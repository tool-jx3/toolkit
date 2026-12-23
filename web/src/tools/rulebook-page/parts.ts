/** 可以挑的東西與名稱：版面、名字的樣子、技能表的零件、紙面、頁碼、欄位組合 */
export const LAYOUTS = {
  splash: '立繪滿版',
  side: '立繪在旁邊',
  banner: '橫幅',
  center: '立繪在中間',
  profile: '圖鑑',
  spread: '跨頁',
  ghost: '淡底立繪',
  plain: '純文字',
} as const;
export type LayoutId = keyof typeof LAYOUTS;
export const LAYOUT_NOTE: Record<LayoutId, string> = {
  splash: '立繪佔上半頁，名字直排在旁邊，技能表壓在下面。',
  side: '立繪站滿外側，文字和技能排成一欄。',
  banner: '最上面一條橫的立繪，下面兩欄介紹，再接技能。',
  center: '立繪站中間，技能分在左右兩邊。',
  profile: '左上一格小圖，旁邊是名字和數值，像圖鑑。',
  spread: '一頁滿版立繪、一頁技能，兩頁攤開看。',
  ghost: '整頁淡淡的立繪墊在字的下面。',
  plain: '不放立繪，字比較多的時候用。',
};

export const TITLES = {
  glow: '漸層加光暈',
  solid: '一般粗字',
  block: '黑底長條',
  cells: '一字一格',
  outline: '空心字',
  offset: '錯位雙色',
  ribbon: '斜切色帶',
  rules: '上下細線',
  jump: '大小交錯',
} as const;
export type TitleId = keyof typeof TITLES;

/** 技能表的五個零件 */
export const HEADS = {
  bar: '黑底撐開',
  left: '黑底靠左',
  tab: '書籤',
  slant: '斜切',
  under: '粗底線',
  over: '上粗下細',
  round: '膠囊',
  dots: '圓點',
  side: '左側直條',
  prompt: '終端機',
  flag: '燕尾旗',
  orna: '花飾',
} as const;
export const PARAMS = {
  cells: '格子',
  stack: '上下兩層',
  pills: '膠囊',
  tags: '反白標籤',
  inline: '一行寫完',
  rows: '一項一行',
} as const;
export const EFFECTS = {
  label: '左邊標籤',
  top: '上面標籤',
  mark: '開頭三角',
  bar: '左邊粗線',
  plain: '只有內文',
} as const;
export const FLAVORS = {
  shade: '灰底',
  dots: '網點底',
  rule: '虛線隔開',
  quote: '引號',
  plain: '小字',
} as const;
export const BORDERS = {
  grid: '格線',
  box: '外框',
  double: '雙線框',
  round: '圓角框',
  corner: '四角',
  rule: '上下線',
  shadow: '硬陰影',
  ticket: '票券缺口',
  none: '沒有框',
} as const;
export interface TableLook {
  head: keyof typeof HEADS;
  params: keyof typeof PARAMS;
  effect: keyof typeof EFFECTS;
  flavor: keyof typeof FLAVORS;
  border: keyof typeof BORDERS;
}
export const TABLES = {
  ink: ['黑底格子', 'bar', 'cells', 'label', 'shade', 'grid'],
  thin: ['細線表', 'under', 'cells', 'plain', 'rule', 'box'],
  card: ['圓角卡片', 'round', 'pills', 'plain', 'plain', 'round'],
  press: ['雜誌', 'over', 'inline', 'plain', 'plain', 'none'],
  tab: ['書籤', 'tab', 'stack', 'bar', 'plain', 'none'],
  slant: ['斜切', 'slant', 'tags', 'mark', 'shade', 'shadow'],
  tome: ['典籍', 'orna', 'inline', 'plain', 'rule', 'double'],
  term: ['終端機', 'prompt', 'rows', 'mark', 'rule', 'corner'],
  spine: ['直條名字', 'side', 'stack', 'plain', 'dots', 'box'],
  list: ['條列', 'dots', 'inline', 'plain', 'plain', 'none'],
  flag: ['旗幟', 'flag', 'pills', 'plain', 'quote', 'rule'],
  ticket: ['票券', 'left', 'stack', 'plain', 'dots', 'ticket'],
  form: ['表格', 'left', 'rows', 'top', 'shade', 'grid'],
  comic: ['漫畫', 'slant', 'cells', 'label', 'dots', 'shadow'],
} as const satisfies Record<
  string,
  readonly [
    string,
    TableLook['head'],
    TableLook['params'],
    TableLook['effect'],
    TableLook['flavor'],
    TableLook['border'],
  ]
>;
export type TableId = keyof typeof TABLES;
export const tableLook = (id: TableId): TableLook => {
  const [, head, params, effect, flavor, border] = TABLES[id];
  return { head, params, effect, flavor, border };
};
export const tableOf = (t: TableLook): TableId | '' =>
  (Object.keys(TABLES) as TableId[]).find((id) => {
    const x = tableLook(id);
    return (Object.keys(x) as (keyof TableLook)[]).every((k) => x[k] === t[k]);
  }) ?? '';

export const BACKDROPS = {
  none: '什麼都沒有',
  frame: '細框',
  double: '雙線框',
  corners: '角花',
  parchment: '羊皮紙',
  grid: '方格紙',
  notes: '橫線筆記',
  dots: '網點',
  speed: '集中線',
  waves: '青海波',
  stars: '星圖',
  hazard: '警示斜紋',
  scan: '掃描線',
  band: '側邊色帶',
  ink: '墨漬',
  petals: '花瓣',
  damask: '菱格紋',
  folder: '檔案夾',
} as const;
export type BackdropId = keyof typeof BACKDROPS;

export const FOLIOS = {
  plain: '數字',
  title: '數字和書名',
  dash: '兩邊短線',
  block: '黑底方塊',
  circle: '圓圈',
  tab: '側邊標籤',
  none: '不印',
} as const;
export type FolioId = keyof typeof FOLIOS;
export const EDGES = { text: '直排字', tab: '側邊標籤', none: '不印' } as const;
export type EdgeId = keyof typeof EDGES;

export const TINTS = { color: '原本的顏色', gray: '灰階', duo: '主色單色' } as const;
export type TintId = keyof typeof TINTS;

export const BRACKETS = {
  lenticular: ['【　】', '【', '】'],
  corner: ['「　」', '「', '」'],
  angle: ['《　》', '《', '》'],
  tortoise: ['〔　〕', '〔', '〕'],
  none: ['不加', '', ''],
} as const;
export type BracketId = keyof typeof BRACKETS;

export const PAPERS = {
  A5: ['A5（148 × 210）', 148, 210],
  B5: ['B5（182 × 257）', 182, 257],
  A4: ['A4（210 × 297）', 210, 297],
  letter: ['Letter（216 × 279）', 216, 279],
  square: ['正方（182 × 182）', 182, 182],
  screen: ['螢幕直式（135 × 240）', 135, 240],
  custom: ['自訂', 0, 0],
} as const;
export type PaperId = keyof typeof PAPERS;

/** 技能的欄位：代號固定，換一組格式時同代號的內容留著 */
export interface Column {
  id: string;
  label: string;
}
export const COLUMN_SETS = {
  tcr: ['時機、費用、射程', 'timing:時機', 'cost:費用', 'range:射程'],
  short: ['T、C、R', 'timing:T', 'cost:C', 'range:R'],
  full: [
    '六欄（時機到代價）',
    'timing:時機',
    'check:判定',
    'level:難度',
    'target:對象',
    'range:射程',
    'cost:代價',
  ],
  spell: ['施法', 'level:環階', 'timing:施放', 'range:距離', 'time:持續'],
  percent: ['百分比技能', 'check:基礎值', 'level:難度', 'time:所需時間'],
  ninja: ['類型、間隔、消耗', 'kind:類型', 'range:間隔', 'cost:消耗', 'check:指定技能'],
  cooldown: ['消耗、冷卻', 'timing:行動', 'cost:消耗', 'time:冷卻', 'target:目標'],
  rank: ['最大等級', 'level:最大等級', 'timing:時機', 'target:對象', 'range:射程', 'cost:消耗'],
  none: ['沒有欄位'],
} as const satisfies Record<string, readonly [string, ...string[]]>;
export type ColumnSetId = keyof typeof COLUMN_SETS;
export const columnsOf = (id: ColumnSetId): Column[] =>
  COLUMN_SETS[id].slice(1).map((v) => {
    const [cid = '', label = ''] = v.split(':');
    return { id: cid, label };
  });
export const columnSetOf = (cols: readonly Column[]): ColumnSetId | 'custom' =>
  (Object.keys(COLUMN_SETS) as ColumnSetId[]).find(
    (id) => JSON.stringify(columnsOf(id)) === JSON.stringify(cols),
  ) ?? 'custom';

export const keysOf = <K extends string>(o: Record<K, unknown>): K[] => Object.keys(o) as K[];
