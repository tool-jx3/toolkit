/** 大圖分割器的介面文字（用詞照 DESIGN.md 第 5 節；本工具的用詞見規格 D14） */
import { formatBytes } from '@/core/files';
import type { SizeProblem, SourceKind } from './model';

const n = (v: number) => v.toLocaleString('en-US');

export const S = {
  /* 使用方式（F01） */
  usageSteps: [
    '放進一張大圖（地圖、全景背景）：拖進來、按「選擇圖片」或 Ctrl＋V 貼上。',
    '確認每塊的上限（預設 1280 × 720 px、未滿 1,000 KB）與盤面的格子（1 格＝24 px），需要時先縮放。',
    '按「切割」：每一塊都實際編出來確認大小，太大時自動切得更細。',
    '下載 ZIP（每塊一個檔＋位置清單），照清單的座標在 CCFOLIA 擺好；或下載房間 ZIP，讀進房間就拼好。',
  ],
  usageNotes: [
    'CCFOLIA 沒有公開確定的上限：1 MB 是官方建議與上傳時的提醒，1280 × 720 是原作的說明；三個上限都可以改。',
    '每一塊各自壓縮，合計的大小可能比原圖大。',
    'PNG 是無損的：拼回去和原圖相同。照片類的大圖存 PNG 容易超過 1 MB，改用 JPG 或 WebP 會少很多塊。',
    '動圖（APNG、動態 WebP、GIF）每一格照同樣的塊切，每一塊是同樣格數、同樣延遲的動圖。',
  ],
  usageNotesTitle: '說明',

  /* 頁首 */
  undo: '復原',
  redo: '重做',
  groupEdit: '編輯',
  groupSplit: '切割',
  shortcutSplit: '切割',
  saveFailed: '設定無法存進瀏覽器（容量已滿或被封鎖），重新整理後會不見。',
  openConfirmTitle: '開啟專案檔？',
  openConfirmDesc: '目前的圖片與設定會換成專案檔的內容（可以復原）。',
  openConfirmLabel: '開啟',
  projectOpened: '已開啟專案檔',
  projectBad: '這不是大圖分割器的專案檔。',
  projectMissingImage: '專案檔裡沒有圖片，或圖片讀不了。',
  resetTitle: '重設？',
  resetDesc: '清掉圖片與所有設定（可以復原）。',

  /* 圖片（F10～F14） */
  sectionImage: '圖片',
  dropLabel: '把大圖拖到這裡',
  dropReplaceLabel: '拖進另一張圖就換掉（可以復原）',
  dropHint: 'PNG、JPG、WebP、GIF、BMP；APNG、動態 WebP、GIF 動圖也可以',
  dropAreaLabel: '放進圖片',
  pickButton: '選擇圖片',
  windowDrop: '放開即可換成這張圖',
  replace: '換一張',
  remove: '拿掉',
  reading: '讀取中…',
  readingFile: (name: string) => `讀取中：${name}…`,
  imageMissing: '這張圖已經不在這個瀏覽器裡了（可能被清除），請重新選擇。',
  imageNotSaved: '圖片存不進瀏覽器（容量不足或被封鎖）：這次可以用，重新整理後要重新選擇。',
  onlyFirst: (name: string) => `一次只能切一張，用了「${name}」。`,
  notImage: (name: string) => `「${name}」不是圖片。`,
  svgNot: (name: string) => `「${name}」是 SVG（向量圖）：請先存成 PNG 再放進來。`,
  decodeError: (name: string) => `無法讀取「${name}」：檔案損壞或是瀏覽器看不懂的格式。`,
  fileTooBig: (name: string, max: number) => `「${name}」超過 ${formatBytes(max)}，太大了。`,
  tooLarge: (name: string, p: SizeProblem) => `「${name}」太大了：${problemText(p)}`,
  kindLabel: {
    png: 'PNG',
    jpeg: 'JPG',
    webp: 'WebP',
    gif: 'GIF',
    bmp: 'BMP',
    avif: 'AVIF',
    other: '圖片',
  } satisfies Record<SourceKind, string>,
  animLabel: (kind: SourceKind) =>
    kind === 'png' ? 'APNG' : kind === 'webp' ? '動態 WebP' : `${kind.toUpperCase()} 動圖`,
  animInfo: (frames: number, ms: number) => `${n(frames)} 格、${(ms / 1000).toFixed(2)} 秒`,
  losslessTag: '無損',
  lossyTag: '有損',
  sizePx: (w: number, h: number) => `${n(w)} × ${n(h)} px`,

  /* 縮放（F13、F14） */
  sectionResize: '縮放',
  resizeHint: '切之前先縮放（輸出照縮放後的解析度）。',
  resizeModes: { none: '原尺寸', percent: '比例', width: '指定寬度' },
  resizeMode: '縮放',
  percent: '比例',
  width: '寬度',
  resizedTo: (w: number, h: number) => `縮放後 ${n(w)} × ${n(h)} px`,
  notResized: '不縮放',

  /* 上限（F20～F22） */
  sectionLimit: '每塊的上限',
  limitHint:
    'CCFOLIA 沒有公開確定的數字：上傳超過 1 MB 的圖時會問要不要壓縮（壓縮會拿掉動畫），官方建議 1 MB 以內；1280 × 720 是原作的說明。和你的經驗不同時直接改。',
  limitWidth: '寬',
  limitHeight: '高',
  limitKb: '檔案大小未滿',
  limitKbHint: '1 KB＝1,000 位元組；每一塊都會小於這個值。',
  limitReset: '回到預設（1280 × 720、未滿 1,000 KB）',

  /* 盤面（F23～F27） */
  sectionBoard: '盤面',
  boardHint:
    'CCFOLIA 盤面 1 格的寬是 24 px。地圖自己有格線時，填地圖 1 格的 px，盤面的格子就會和地圖的格子對齊。',
  cellPx: '1 格＝',
  align: '塊的邊界對齊整格',
  alignHint: '每塊的位置與大小都是整數格，在 CCFOLIA 擺放時直接填整數。',
  pad: '右邊、下面補邊到整格',
  padHint: '圖的寬高不是整數格時補透明（JPG 補底色），最後一欄、一列也是整數格。原圖的像素不動。',
  background: '透明處與補邊的底色（JPG）',
  origin: '整張圖放在',
  originModes: { center: '盤面中央', custom: '自訂左上角' },
  originX: 'X（格）',
  originY: 'Y（格）',
  originAt: (x: string, y: string) => `整張圖的左上角在 (${x}, ${y})`,
  unitTooBig: '1 格比每塊的上限還大，切不了：請把 1 格改小或把上限改大。',

  /* 輸出（F40～F45） */
  sectionOutput: '輸出',
  format: '格式',
  formats: { auto: '照原檔', png: 'PNG', jpeg: 'JPG', webp: 'WebP' },
  formatHint: {
    auto: 'JPG → JPG、WebP → WebP、其他 → PNG（動圖 → APNG）。',
    png: '無損，拼回去和原圖逐像素相同；用到 256 色以內時自動存成調色盤 PNG（只有完全透明的地方顏色值變成 0，看起來一樣）。',
    jpeg: '有損，檔案小；透明處與補邊鋪底色。',
    webp: '無損或有損，瀏覽器編碼。無損時不透明的地方逐像素相同；半透明的地方越透明，顏色的誤差越大（透明度本身不變）。',
  },
  animatedNoJpeg: '動圖不能存成 JPG，會存成 APNG。',
  noWebp: '這個瀏覽器不能編碼 WebP（例如 Safari），會存成 PNG。',
  jpegQuality: 'JPG 品質',
  webpLossless: 'WebP 無損',
  webpQuality: 'WebP 品質',
  autoWebp: (lossless: boolean) =>
    `照原檔：這張 WebP 是${lossless ? '無損' : '有損'}的，存成${lossless ? '無損' : '有損（WebP 品質）'}。`,
  prefix: '檔名開頭',
  prefixPlaceholder: (p: string) => `（空白時：${p}）`,

  /* 房間 ZIP（F50～F52） */
  sectionRoom: 'CCFOLIA 房間 ZIP',
  roomKind: '放成',
  roomKinds: { scene: '新的場景', panels: '螢幕面板' },
  roomHint: {
    scene:
      '加一個場景（共用標記）：在 CCFOLIA 切到這個場景時盤面換成整張圖，盤面大小配合圖。不改房間原本的設定。',
    panels: '直接放在目前的盤面上（不換盤面大小），固定、點了穿過去。不改房間原本的設定。',
  },
  roomNote:
    '每塊的堆疊順序是 0（在其他面板與棋子底下）。CCFOLIA 的盤面大小有沒有上限、螢幕面板和棋子的上下以 CCFOLIA 為準。',

  /* 預覽與切割（F30～F35） */
  previewLabel: '切法預覽',
  emptyPreview: '放進一張大圖，這裡會畫出切法。',
  planSummary: (rows: number, cols: number, cw: string, ch: string) =>
    `依尺寸切成 ${n(rows)} 列 × ${n(cols)} 欄，共 ${n(rows * cols)} 塊；盤面上 ${cw} × ${ch} 格`,
  firstFrame: '動圖顯示第一格。',
  splitButton: '切割',
  splitting: (pass: number, done: number, total: number) =>
    `第 ${pass} 輪：已完成 ${n(done)}／${n(total)} 塊`,
  preparing: '準備中…',
  cancel: '取消',
  cancelled: '已取消切割。',
  stale: '設定改了，請重新切割。',
  tooManyTiles: (count: number, max: number) =>
    `依尺寸就要 ${n(count)} 塊，超過 ${n(max)} 塊：請縮小或把上限改大。`,
  splitFailed: {
    'too-many': (max: number) =>
      `切到 ${n(max)} 塊（塊數的上限）還是有塊超過大小上限，停下來了：可以改用 JPG 或 WebP（有損）、先縮小，或把上限改大。`,
    passes: (passes: number) =>
      `試了 ${n(passes)} 輪還是有塊超過大小上限，停下來了：可以改用 JPG 或 WebP（有損）、先縮小，或把上限改大。`,
    impossible: () =>
      '每塊已經只剩 1 格還是超過大小上限：可以改用 JPG 或 WebP（有損）、先縮小、把 1 格改小，或把上限改大。',
  },
  splitError: '切割失敗',
  refined: (kb: number, rows: number, cols: number, r0: number, c0: number) =>
    `有塊超過 ${n(kb)} KB，自動多切成 ${n(rows)} × ${n(cols)}（依尺寸是 ${n(r0)} × ${n(c0)}）。`,
  photoHint: '這張圖存 PNG 要切很多塊：照片類的圖改用 JPG 或 WebP 會少很多塊。',
  resultSummary: (count: number, total: number, largest: number) =>
    `共 ${n(count)} 塊，合計 ${formatBytes(total)}，最大的一塊 ${formatBytes(largest)}`,
  downloadZip: '下載 ZIP',
  downloadRoom: '下載房間 ZIP',
  downloadTile: (name: string) => `下載 ${name}`,
  tileList: '每一塊',
  colNo: '編號',
  listTitle: '位置清單',
  listHint: '每塊左上角在盤面上的座標（格）。複製後照著在 CCFOLIA 擺放。',
  copied: '已複製位置清單',
  zipFailed: '產生 ZIP 失敗',
};

/** 太大的原因（規格 3.1） */
export function problemText(p: SizeProblem): string {
  switch (p.code) {
    case 'side':
      return `${n(p.width)} × ${n(p.height)} px，寬、高各最多 16,384 px。`;
    case 'pixels':
      return `${n(p.pixels)} 像素，最多 100,000,000 像素（例如 10,000 × 10,000）。`;
    case 'frames':
      return `${n(p.frames)} 格以上，動圖最多 500 格。`;
    case 'frame-pixels':
      return `寬 × 高 × 格數是 ${n(p.total)}，動圖最多 100,000,000（例如 1,000 × 1,000 × 100 格）。`;
  }
}

/** 數字（千分位） */
export const num = n;
