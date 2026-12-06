/**
 * 卡牌與小冊子列印的介面文字（用詞見規格 D 項與 DESIGN.md 第 5 節）。
 */
import type {
  Binding,
  BlankPlace,
  BleedFill,
  BookletFlip,
  CardTurn,
  CutLines,
  Duplex,
  Fit,
  PageScale,
} from './model';

export type Mode = 'cards' | 'booklet';

const n = (v: number): string => v.toLocaleString('zh-TW');
/** mm 的顯示（最多一位小數） */
export const mmText = (v: number): string => `${Math.round(v * 10) / 10}`;

export const S = {
  modes: { cards: '卡牌', booklet: '小冊子' } satisfies Record<Mode, string>,
  modesLabel: '工作',

  usage: [
    '「卡牌」：放進卡片的正面圖（可以一次放很多張，或放本站其他工具匯出的 PNG、ZIP），每張可以設要印幾張；背面放一張共用的，也可以每張各自設定。',
    '選卡片尺寸與紙張，每頁放幾張會自動算；可以加間距、出血、裁切線與角落裁切標記。',
    '雙面印時照印表機的設定選「長邊翻」或「短邊翻」。印出來背面對不齊的話，先印「對位測試頁」量偏移，填進「雙面的偏移校正」。',
    '「小冊子」：放進一份 PDF（例如劇本），選騎馬釘（全部疊在一起對摺）或分台（每幾張一疊），空白頁自動補齊；預覽每一張紙的兩面，下載拼好的 PDF 後用雙面列印。',
    '印的時候請選「實際大小」（100%），不要選「配合紙張大小」。',
    '設定、卡片圖與 PDF 自動存在這個瀏覽器；「專案」選單可以存成專案檔（圖片與 PDF 一起附上）帶到別的電腦。',
  ],

  /* ---------- 卡牌：卡片清單 ---------- */
  cardsSection: '卡片',
  cardsDrop: '把卡片的圖拖到這裡、貼上或選擇檔案',
  cardsDropHint:
    'PNG、JPEG、WebP；可以一次選很多張，ZIP 裡的圖也會讀出來。本站的技能卡、線索道具、證件與票券匯出的 PNG 都能放。',
  cardsDropButton: '選擇圖片',
  cardsListLabel: '卡片',
  cardsEmpty: '還沒有卡片。',
  cardsSummary: (kinds: number, total: number) => `${n(kinds)} 種、合計 ${n(total)} 張`,
  count: '張數',
  countOf: (name: string) => `「${name}」的張數`,
  setAllCount: '每張都印',
  setAllApply: '套用到全部',
  clearCards: '移除全部卡片',
  clearCardsTitle: '移除全部卡片？',
  clearCardsDesc: '卡片清單會清空（可以復原）。',
  removeCard: (name: string) => `移除「${name}」`,
  ownBack: '這張的背面',
  ownBackSet: (name: string) => `設定「${name}」的背面`,
  ownBackClear: (name: string) => `「${name}」改用共用的背面`,
  usesShared: '用共用的背面',
  noBack: '沒有背面',
  cardMeta: (w: number, h: number) => `${n(w)} × ${n(h)} px`,
  untitled: '（沒有名字）',

  backSection: '共用的背面',
  backDrop: '把背面的圖拖到這裡或選擇檔案',
  backDropHint: '沒有自己的背面的卡片都用這一張。',
  backDropButton: '選擇背面',
  backRemove: '拿掉共用的背面',
  backCurrent: '共用的背面',

  added: (k: number) => `已加入 ${n(k)} 張`,
  addFailed: '沒有加入任何圖片',
  notImage: (name: string) => `「${name}」不是圖片`,
  readError: (name: string) => `無法讀取「${name}」`,
  zipEmpty: (name: string) => `「${name}」裡沒有圖片`,
  zipBad: (name: string) => `「${name}」不是能讀的 ZIP`,
  zipTooBig: (name: string) => `「${name}」解開後太大`,
  tooMany: (max: number) => `卡片最多 ${n(max)} 種，多的沒有加入`,
  notSaved: '有圖片存不進這個瀏覽器（空間不足或不能用），重新整理後就不見了；請存成專案檔。',
  missingImages: (k: number) =>
    `有 ${n(k)} 張圖不在這個瀏覽器裡（可能被清掉了），請重新放進來或開啟專案檔。`,
  backSet: '已設定背面',

  /* ---------- 卡牌：尺寸與圖片 ---------- */
  sizeSection: '卡片尺寸',
  sizePreset: '尺寸',
  custom: '自訂',
  width: '寬',
  height: '高',
  sizeOption: (label: string, w: number, h: number) => `${label}（${mmText(w)} × ${mmText(h)} mm）`,
  sizeLabels: {
    'poker-mm': '撲克・萬智牌',
    'poker-in': '撲克（美規 2.5 × 3.5 吋）',
    'bridge-mm': '橋牌',
    'bridge-in': '橋牌（2.25 × 3.5 吋）',
    euro: '歐式標準',
    'jp-small': '日式小卡',
    'id-card': '證件（證件與票券產生器）',
    small: '小卡（3 × 2 吋）',
    large: '大卡（3.5 × 5 吋）',
    jumbo: '特大卡（3.5 × 5.5 吋）',
    'mini-mm': '迷你',
    'mini-in': '迷你（1.75 × 2.5 吋）',
    'tarot-mm': '塔羅',
    'tarot-in': '塔羅（2.75 × 4.75 吋）',
    'tarot-l-mm': '大塔羅',
    'tarot-l-in': '大塔羅（3.5 × 5.75 吋）',
    'business-mm': '名片',
    'business-in': '名片（3.5 × 2 吋）',
    domino: '骨牌（1.75 × 3.5 吋）',
    'index-s': '索引卡・小（3 × 4.5 吋）',
    'index-m': '索引卡（3 × 5 吋）',
    'index-l': '索引卡・大（3 × 5.5 吋）',
    'index-xl': '索引卡・特大（4.75 × 7 吋）',
    'square-s': '正方・小（3 吋）',
    'square-m': '正方（3.5 吋）',
    'square-l': '正方・大（4.75 吋）',
    postcard: '明信片（7.5 × 5 吋）',
  } as Record<string, string>,
  swapSize: '寬高對調',

  imageSection: '圖片放進卡片',
  fit: '放法',
  fits: {
    cover: '填滿（裁掉多的）',
    contain: '完整放進（留白）',
    stretch: '拉伸',
  } satisfies Record<Fit, string>,
  autoRotate: '圖片和卡片的方向不同時轉 90 度',
  autoRotateHint: '例如橫的證件圖放進直的卡片。',

  /* ---------- 卡牌：紙張與排列 ---------- */
  paperSection: '紙張與排列',
  paper: '紙張',
  paperLabels: {
    A4: 'A4（210 × 297 mm）',
    A3: 'A3（297 × 420 mm）',
    A5: 'A5（148 × 210 mm）',
    B4: 'B4（257 × 364 mm）',
    B5: 'B5（182 × 257 mm）',
    Letter: 'Letter（8.5 × 11 吋）',
    Legal: 'Legal（8.5 × 14 吋）',
    custom: '自訂',
    match: '原稿兩頁並排',
  } as Record<string, string>,
  orientation: '方向',
  orientations: { portrait: '直式', landscape: '橫式' },
  margin: '四邊留白',
  marginHint: '印表機印不到紙的邊緣，卡片離紙邊至少這麼遠。',
  gap: '間距',
  bleed: '出血（每邊）',
  bleedHint: '卡片四周多印一點，裁的時候稍微偏掉也不會露出白邊。',
  bleedFill: '出血的填法',
  bleedFills: {
    extend: '延伸圖的邊緣',
    included: '圖片已含出血',
  } satisfies Record<BleedFill, string>,
  bleedFillHint: {
    extend: '圖片是成品尺寸：把圖最外側的一排像素往外拉長，蓋滿出血。',
    included: '圖片本身已經多留了出血（例如證件與票券產生器的「印刷用」）：整張放進含出血的範圍。',
  } satisfies Record<BleedFill, string>,
  turn: '卡片在紙上',
  turns: { auto: '自動', upright: '直放', sideways: '橫放' } satisfies Record<CardTurn, string>,
  turnHint: '自動：直放、橫放取一頁放得多的。',
  grid: '每頁張數',
  gridModes: { auto: '自動（最多）', custom: '自訂' },
  cols: '欄',
  rows: '列',
  gridMax: (c: number, r: number) => `這個設定最多 ${n(c)} 欄 × ${n(r)} 列。`,
  perPage: (k: number, c: number, r: number) => `每頁 ${n(k)} 張（${n(c)} 欄 × ${n(r)} 列）`,
  noFit: '卡片比紙張的可印範圍大，放不下。請換大一點的紙、縮小留白或出血。',

  /* ---------- 卡牌：裁切線 ---------- */
  cutSection: '裁切線',
  cutLines: '裁切線',
  cutLineModes: { none: '不畫', edge: '頁邊短線', full: '整條細線' } satisfies Record<
    CutLines,
    string
  >,
  cutLineHint: {
    none: '',
    edge: '在卡片外面、對準每一條裁切位置畫短線（用裁紙機時對齊）。',
    full: '灰色細線穿過整張紙（用剪刀時沿著剪）。',
  } satisfies Record<CutLines, string>,
  cornerMarks: '角落裁切標記',
  cornerMarksHint: '每張卡的四個角往外畫短線，最多 3 mm，不畫進旁邊那張卡。',
  backMarks: '背面也畫裁切線與標記',

  /* ---------- 雙面 ---------- */
  duplexSection: '雙面',
  duplex: '列印方式',
  duplexes: { long: '雙面・長邊翻', short: '雙面・短邊翻', front: '只印正面' } satisfies Record<
    Duplex,
    string
  >,
  duplexHint: {
    long: '印表機的雙面列印選「長邊翻頁」（直的紙像書一樣左右翻）。背面頁左右鏡射。',
    short: '印表機的雙面列印選「短邊翻頁」（直的紙像月曆一樣上下翻）。背面頁上下鏡射、轉 180 度。',
    front: '只印正面（背面不印）。',
  } satisfies Record<Duplex, string>,
  noBacks: '還沒有背面圖：背面頁會是空白的。',
  offset: '雙面的偏移校正',
  offsetX: '往右偏',
  offsetY: '往下偏',
  offsetHint:
    '雙面印出來、從正面對著光看，背面往右、往下偏了幾 mm 就填幾（往左、往上填負的）；下載的 PDF 會反方向補回去。',
  calibration: '下載對位測試頁',
  calibrationHint:
    '兩頁的 PDF：照同樣的紙與翻頁方式雙面印，從正面對著光看，背面的十字落在正面刻度的哪裡，就照著填。',
  calibrationFront:
    '對位測試頁・正面：從這一面對著光看，讀背面的十字落在刻度的哪裡（往右、往下是正的）。',
  calibrationBack: '對位測試頁・背面',
  calibrationName: (paper: string) => `雙面對位測試頁_${paper}`,

  /* ---------- 匯出 ---------- */
  exportPdf: '下載 PDF',
  exportPages: (k: number) => `共 ${n(k)} 頁`,
  exporting: '產生 PDF 中…',
  exportProgress: (d: number, t: number) => `第 ${n(d)}／${n(t)} 頁`,
  cancel: '取消',
  exported: '已下載 PDF',
  exportFailed: '無法產生 PDF',
  exportCanceled: '已取消',
  printHint: '印的時候選「實際大小」（100%）。',
  cardsFile: '卡牌列印',
  noCardsYet: '先放進卡片的圖。',

  /* ---------- 預覽 ---------- */
  previewLabel: '列印預覽',
  sheetNav: (i: number, t: number) => `第 ${n(i)}／${n(t)} 張紙`,
  prevSheet: '上一張紙',
  nextSheet: '下一張紙',
  side: '顯示',
  sides: { front: '正面', back: '背面' },
  bookletSides: { outer: '外面', inner: '裡面' },
  emptyCards: '放進卡片的圖之後，這裡會顯示每一張紙怎麼排。',
  emptyBooklet: '放進 PDF 之後，這裡會顯示拼好的每一張紙。',
  blankPage: '空白',
  pageNo: (p: number) => `第 ${n(p)} 頁`,
  imageMissing: '圖片不在這個瀏覽器裡',

  /* ---------- 小冊子 ---------- */
  pdfSection: 'PDF',
  pdfDrop: '把 PDF 拖到這裡或選擇檔案',
  pdfDropHint: '例如劇本；最大 200 MB。有密碼保護的 PDF 不能拼版。',
  pdfDropButton: '選擇 PDF',
  pdfReplace: '換一份 PDF',
  pdfRemove: '拿掉 PDF',
  pdfInfo: (pages: number, w: number, h: number) =>
    `${n(pages)} 頁・第 1 頁 ${mmText(w)} × ${mmText(h)} mm`,
  pdfLoading: '讀取 PDF 中…',
  pdfFailed: '無法讀入 PDF',
  pdfLoaded: (name: string) => `已讀入「${name}」`,
  pdfNotPdf: (name: string) => `「${name}」不是 PDF`,
  pdfTooBig: (name: string) => `「${name}」超過 200 MB`,
  pdfLarge: '檔案超過 50 MB，拼版會比較久。',
  pdfEncrypted: '這個 PDF 有密碼或權限保護，不能拼版。',
  pdfBroken: '這個 PDF 讀不了（可能已損壞）。',
  pdfEmpty: '這個 PDF 沒有頁面。',
  pdfMissing: 'PDF 不在這個瀏覽器裡（可能被清掉了），請重新放進來或開啟專案檔。',
  pdfNotSaved: 'PDF 存不進這個瀏覽器（空間不足或不能用），重新整理後就不見了；請存成專案檔。',

  bindingSection: '裝訂',
  binding: '裝訂方式',
  bindings: { saddle: '騎馬釘', sections: '分台' } satisfies Record<Binding, string>,
  bindingHint: {
    saddle: '全部的紙疊在一起、從中間對摺，在摺線上釘。每張紙 4 頁。',
    sections: '每幾張紙疊成一台各自對摺，再把每一台照順序疊起來裝訂（頁數多、一次摺不動時）。',
  } satisfies Record<Binding, string>,
  sheetsPerSection: '每台幾張紙',
  blanks: '空白頁放在',
  blankPlaces: { end: '最後', 'before-back': '封底之前' } satisfies Record<BlankPlace, string>,
  blanksHint: '頁數不是 4 的倍數時自動補空白頁。放在封底之前：最後一頁照樣當封底。',

  bookletPaperSection: '紙張與版面',
  scale: '頁面大小',
  scales: { fit: '放進半張', actual: '實際大小' } satisfies Record<PageScale, string>,
  scaleHint: {
    fit: '每頁等比縮放到半張紙放得下。',
    actual: '照原稿的大小（100%）放，比半張大時超出的部分印不到。',
  } satisfies Record<PageScale, string>,
  gutter: '中縫留白',
  gutterHint: '兩頁之間（摺線兩側）共留幾 mm。',
  creep: '爬移補償',
  creepHint:
    '紙多時越裡面的紙摺起來越往外凸、裁齊後外側被裁掉越多：最裡面那張往中縫移這麼多，其他照比例。',
  flip: '印表機的翻頁方式',
  flips: { short: '短邊翻', long: '長邊翻' } satisfies Record<BookletFlip, string>,
  flipHint: {
    short: '雙面列印選「短邊翻頁」（小冊子通常用這個）。',
    long: '只能選「長邊翻頁」時：裡面整面轉 180 度。',
  } satisfies Record<BookletFlip, string>,

  summary: (pages: number, blanks: number, sheets: number, sections: number) =>
    `原稿 ${n(pages)} 頁${blanks ? `、補 ${n(blanks)} 頁空白` : ''} → ${n(sheets)} 張紙${sections > 1 ? `（${n(sections)} 台）` : ''}、${n(sheets * 2)} 頁 PDF`,
  orderTitle: '頁序',
  orderSheet: (i: number) => `第 ${n(i)} 張`,
  orderSection: (i: number) => `第 ${n(i)} 台`,
  bookletFile: (name: string) => `${name}_小冊子`,
  bookletPrintHint: '雙面列印、選「實際大小」；印好的紙照順序疊好（第 1 張在最外面），對摺後裝訂。',

  /* ---------- 專案 ---------- */
  projectOpened: '已開啟專案檔',
  projectSaved: '已存成專案檔',
  projectOpenFailed: '無法開啟專案檔',
  projectBad: '這不是卡牌與小冊子列印的專案檔。',
  projectMissingImage: '專案檔裡少了圖片或 PDF。',
  projectNotSaved: '有圖片或 PDF 存不進這個瀏覽器，重新整理後就不見了。',
  projectReset: '已全部重來',
  openConfirmTitle: '開啟專案檔？',
  openConfirmDesc: '目前的卡片、PDF 與設定會換成專案檔裡的（可以復原）。',
  openConfirmLabel: '選擇專案檔',
  resetLabel: '全部重來…',
  resetConfirm: '全部重來',
  resetTitle: '全部重來？',
  resetDesc: '卡片、PDF 與設定都回到一開始（可以復原）。',
  saveFailed: '自動儲存失敗（瀏覽器的空間可能不夠），請存成專案檔。',
  projectFile: '卡牌與小冊子列印',

  undo: '復原',
  redo: '重做',
  shortcutGroup: '編輯',
};
