/** PDF 分欄閱讀器的介面文字 */
import type { PdfErrorKind } from '@/core/pdf';
import type { ColumnMode } from '@/core/pdf/reading/columns';
import type { View } from './store';

const n = (v: number) => v.toLocaleString('en-US');

const COPY_FAILED = '複製失敗。請切到「文字」，選取要的部分再按 Ctrl＋C（手機長按選取）。';

export const S = {
  /* 選檔 */
  dropLabel: '拖放或選擇 PDF',
  dropButton: '選擇 PDF',
  dropHint: '適合可以選取文字的橫書 PDF。檔案只在這個瀏覽器裡處理，不會上傳，也不會保存。',
  windowDrop: '放開即可開啟 PDF',
  unsupported: (missing: string) =>
    `這個瀏覽器不能用 PDF 分欄閱讀器（缺少 ${missing}）。請改用最新版的 Chrome、Edge、Firefox 或 Safari。`,
  opening: '正在開啟 PDF…',
  reading: (done: number, total: number) => `正在讀取文字：${n(done)}／${n(total)} 頁`,

  /* 開啟失敗 */
  copyForbidden: '作者設定了不允許複製這個 PDF 的內容，這裡不會開啟。',
  errors: {
    'not-pdf': '這不是 PDF 檔案。',
    empty: '這是空的檔案。',
    'too-large': '檔案太大，這裡開不了。',
    password: '這個 PDF 有開啟密碼，這裡不能開啟。',
    'wrong-password': '這個 PDF 有開啟密碼，這裡不能開啟。',
    broken: '這個 PDF 讀不出來，檔案可能壞掉了。',
    memory: '記憶體不夠。請關掉其他分頁再試一次。',
    unreadable: '讀不到檔案。請重新選擇一次。',
  } as Partial<Record<PdfErrorKind, string>>,
  closeError: '關閉',
  errorOther: '讀取 PDF 時發生錯誤，請重新整理頁面再試一次。',

  /* 開啟之後 */
  sectionFile: 'PDF',
  noFile: '還沒有開啟 PDF。',
  fileInfo: (pages: number, two: number) => `${n(pages)} 頁，其中 ${n(two)} 頁讀成兩欄`,
  openAnother: '開啟別的 PDF',
  noText: '這個 PDF 沒有文字資料（可能是掃描的圖片），只能看頁面，不能複製文字。',
  mostlyVertical: '這個 PDF 大多是直書。這裡只支援橫書，文字的順序可能不對。',

  /* 分欄 */
  sectionColumns: '分欄',
  mode: '全部的頁面',
  modes: { auto: '自動', one: '一欄', two: '兩欄' } satisfies Record<ColumnMode, string>,
  modeHints: {
    auto: '每一頁各自找中間的直向空隙。分錯的頁面，可以在那一頁的上方單獨改。',
    one: '每一頁都由上往下讀。',
    two: '每一頁都從下面的位置分成左右兩欄。',
  } satisfies Record<ColumnMode, string>,
  split: '兩欄的分界',

  /* 頁首與頁尾 */
  sectionHeads: '頁首與頁尾',
  dropHeads: '自動去掉頁首與頁碼',
  dropHeadsHint: '好幾頁都在同樣高度重複的書名、章名與頁碼。',
  top: '上方不讀',
  bottom: '下方不讀',
  marginHint: '自動沒去乾淨時再用。去掉的地方在頁面上畫斜線。',

  /* 文字 */
  sectionText: '文字',
  joinLines: '接起段落裡的換行',
  dropRuby: '去掉注音',
  dropRubyHint: '漢字旁邊的小字：日文假名、ㄅㄆㄇ。',
  pageMarks: '加上頁碼標記 [p.3]',

  /* 顯示 */
  sectionDisplay: '顯示',
  pageWidth: '頁面寬度',
  pageWidthHint: '對照時，頁面窄一點，旁邊的文字就寬一點。',
  fontSize: '文字大小',

  /* 閱讀區 */
  view: '顯示方式',
  views: { page: '頁面', both: '對照', text: '文字' } satisfies Record<View, string>,
  goToPage: '跳到第幾頁',
  pageTotal: (total: number) => `／${n(total)} 頁`,
  copyAll: '複製全部文字',
  reader: '閱讀區',
  statusPage: '點段落就複製整段；拖曳選取一部分，再按 Ctrl＋C。',
  statusTouch: '點段落就複製整段；長按可以選取一部分。',
  statusText: '選取要的部分再複製，或按「複製全部文字」。',
  pageAlt: (page: number) => `第 ${page} 頁`,
  pageLabel: (page: number) => `p.${page}`,
  pageMode: (page: number) => `第 ${page} 頁的分欄`,
  /** 沒有單獨改過時，直接寫出這一頁讀成幾欄 */
  pageFollow: (columns: 1 | 2 | null, auto: boolean) =>
    columns === null
      ? '照全部的設定'
      : `${columns === 2 ? '兩欄' : '一欄'}（${auto ? '自動' : '照全部的設定'}）`,
  pageOne: '這一頁一欄',
  pageTwo: '這一頁兩欄',
  pageFailed: '這一頁畫不出來。',
  pageNoText: '這一頁沒有可以取出的文字。',
  noTextAtAll: '這個 PDF 沒有可以取出的文字。',

  /* 複製 */
  copiedParagraph: (count: number) => `已複製段落（${n(count)} 字）`,
  copiedSelection: (count: number) => `已複製選取的文字（${n(count)} 字）`,
  copiedAll: (count: number) => `已複製全部文字（${n(count)} 字）`,
  copyFailed: COPY_FAILED,

  /* 使用須知 */
  sectionRules: '使用前請注意',
  rules: [
    '這是給自己閱讀用的工具，請不要散布或公開取出來的文字。',
    '跑團時要朗讀或做筆記，請照各作品的使用規定。',
  ],

  /* 說明 */
  usageIntro:
    '一般的 PDF 閱讀器選取兩欄的劇本或規則書時，常會連隔壁欄一起選到。這個工具會分辨左右兩欄，照閱讀順序取出文字。',
  usageSteps: [
    '拖放或選擇 PDF。頁面照原樣顯示，虛線是找到的欄分界，數字是閱讀順序。',
    '點一下段落就複製整段。接到下一欄、下一頁的段落會一起複製。',
    '只要一部分時，用滑鼠拖曳選取，再按 Ctrl＋C（Mac 是 ⌘C）；手機長按選取。跨欄選取也會照閱讀順序複製。',
    '「對照」把文字排在頁面旁邊；「文字」是整份 PDF 的文字。',
    '欄分錯時，在那一頁的上方改成一欄或兩欄。',
  ],
  usageNotesTitle: '做不到的事',
  usageNotes: [
    '掃描的圖片沒有文字資料，只能看頁面。',
    '不支援直書。',
    '設定成不能複製內容的 PDF、有開啟密碼的 PDF 都不會開啟。',
    '取出來是亂碼時，是 PDF 內嵌字型的做法造成的，請直接看頁面。',
  ],
};
