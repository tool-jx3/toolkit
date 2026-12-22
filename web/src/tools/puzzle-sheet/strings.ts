/** 謎題紙產生器的全部介面文字（繁中；用詞照 DESIGN.md 第 5 節） */
import type { Puzzle, PuzzleKind } from './make';
import type { MazeGates } from './maze';
import type { Doc, PictureSource, ThemeId, WordShow } from './model';
import type { Verdict } from './nonogram';
import type { CodeProblem, Level4, SolveStep, TechniqueId } from './sudoku';
import { digitsIn } from './sudoku';
import type { Level3 } from './wordsearch';

/** 第 r 列第 c 欄（編號從 0 起算） */
export const placeOf = (k: number, cols: number): string =>
  `第 ${Math.floor(k / cols) + 1} 列第 ${(k % cols) + 1} 欄`;

/** 清單太長時只列前面幾個 */
const someOf = (list: readonly string[]): string =>
  list.length > 8 ? `${list.slice(0, 8).join('、')}…等 ${list.length} 個` : list.join('、');

const TECH_NAMES: Readonly<Record<TechniqueId, string>> = {
  only: '唯一候選',
  place: '唯一位置',
  locked: '區塊排除',
  pair: '數對',
  triple: '三數組',
  quad: '四數組',
  xwing: 'X-Wing',
  swordfish: '劍魚',
  xywing: 'XY-Wing',
  xyzwing: 'XYZ-Wing',
};

const houseName = (h: number): string =>
  h < 9 ? `第 ${h + 1} 列` : h < 18 ? `第 ${h - 8} 欄` : `第 ${h - 17} 宮`;

/** 數獨的一步（給 GM 的提示）：symbols＝9 個代號 */
export function stepText(s: SolveStep, symbols: readonly string[]): string {
  const sym = (m: number) =>
    digitsIn(m)
      .map((d) => symbols[d - 1])
      .join('、');
  const cells = (list: readonly number[]) => list.map((k) => placeOf(k, 9)).join('、');
  if (s.put) {
    const v = symbols[s.put.digit - 1];
    return s.id === 'only'
      ? `${placeOf(s.put.cell, 9)}填 ${v}：這一格只剩 ${v} 可以放。`
      : `${placeOf(s.put.cell, 9)}填 ${v}：${houseName(s.house ?? 0)}裡只有這一格放得下 ${v}。`;
  }
  const out = cells((s.drop ?? []).map(([k]) => k));
  const where = s.house === undefined ? '' : `${houseName(s.house)}的`;
  return `${TECH_NAMES[s.id]}：${where}${cells(s.cells)}，看 ${sym(s.mask)}；所以${out}可以排除一些候選。`;
}

export const S = {
  undo: '復原',
  redo: '重做',

  kinds: { words: '找字', maze: '迷宮', nonogram: '數織', sudoku: '數獨' } satisfies Record<
    PuzzleKind,
    string
  >,
  kindLabel: '謎題的種類',

  tabs: { aria: '設定分類', puzzle: '題目', sheet: '紙面', player: '玩家與 GM' },

  seed: {
    label: '題號',
    hint: '同樣的設定與題號一定得到同一張。',
    next: '換一題',
  },

  levels3: { 1: '簡單', 2: '普通', 3: '困難' } satisfies Record<Level3, string>,
  levels4: { 1: '簡單', 2: '普通', 3: '困難', 4: '專家' } satisfies Record<Level4, string>,

  words: {
    listTitle: '詞表',
    list: '要藏的詞',
    listHint: '一行一個，也可以寫「詞：提示」；沒有提示時可以用頓號分開。',
    listPlaceholder: '圖書館：每週一休館\n借書證、懷錶、鐘樓',
    count: (n: number) => `${n} 個詞`,
    short: (list: readonly string[]) => `不到兩個字，沒有用：${someOf(list)}`,
    repeated: (list: readonly string[]) => `重複的只用一次：${someOf(list)}`,
    over: (n: number, max: number) => `最多 ${max} 個詞，後面 ${n} 個沒有用。`,
    upper: '英文一律大寫',
    hidden: '藏線索',
    message: '沒用到的字讀出一句話',
    messageHint: '圈完所有的詞，剩下的字由左到右、由上到下讀就是這句話。',
    messagePlaceholder: '第三排書架後面有門',
    tail: '剩下的格子',
    tails: { mark: '符號', random: '填充字（難）' },
    tailHint: '混進別的字，格子會大一點；紙上的玩法會寫讀前幾個字。',
    tailHintNoRule: '混進別的字，格子會大一點；「印出玩法」關著，要自己告訴玩家讀前幾個字。',
    mark: '符號',
    layout: '難度與大小',
    level: '方向',
    levelHint: {
      1: '橫的、直的。',
      2: '橫的、直的、往下斜的。',
      3: '八個方向，也有倒著寫的。',
    } satisfies Record<Level3, string>,
    auto: '自動大小',
    cols: '欄',
    rows: '列',
    filler: '填充字',
    fillers: { auto: '常用字', words: '詞表的字', custom: '自訂' },
    fillerHint: {
      auto: '和詞表同一種文字的常用字（中文、注音、英文、數字）。',
      words: '只用詞表裡出現過的字，比較難找。',
      custom: '只用下面的字。',
    },
    custom: '自訂的填充字',
    show: '印詞表',
    shows: {
      words: '列出詞',
      hints: '只印提示',
      lengths: '只寫字數',
      none: '不印',
    } satisfies Record<WordShow, string>,
  },

  maze: {
    title: '大小與難度',
    cols: '寬',
    rows: '高',
    unit: '格',
    level: '難度',
    levelHint: '越難路線越長、死路越深。',
    gates: '入口與出口',
    gateNames: {
      corner: '左上到右下',
      vertical: '上到下',
      horizontal: '左到右',
      center: '走到中央',
    } satisfies Record<MazeGates, string>,
    startLabel: '入口的名稱',
    goalLabel: '出口的名稱',
    hidden: '藏線索',
    message: '走對的路讀得出一句話',
    messageHint: '正解路線依序放這些字，岔路放別的字。',
    messagePlaceholder: '沿著水聲走到鐘樓下',
  },

  nonogram: {
    title: '圖案',
    source: '圖從哪裡來',
    sources: { draw: '手繪', text: '文字', image: '圖片' } satisfies Record<PictureSource, string>,
    size: '大小',
    cols: '寬',
    rows: '高',
    unit: '格',
    text: '要變成圖的字',
    textHint: '像素字，一個中文字 11 格；一行 3 個字，最多 3 行。',
    textMake: '做成圖',
    textEmpty: '先寫要變成圖的字。',
    textLong: '放不下：一行最多 3 個字，最多 3 行。',
    textFont: '像素字型沒有載入，確認網路後再試一次。',
    textDone: '已經做成圖，可以用手修。',
    image: '圖片',
    imageDrop: '拖放圖片到這裡',
    imageHint: '輪廓清楚、黑白分明的圖最適合（剪影、紋章）。',
    imageBad: '這張圖讀不出來，請換一張。',
    threshold: '門檻',
    thresholdHint: '越大塗得越多。改了會重畫，手修的格子不會留著。',
    invert: '黑白反過來',
    paint: '畫圖',
    paintHint: '點或拖曳塗格子，塗過的再點一次擦掉。',
    paintLabel: (cols: number, rows: number) =>
      `畫圖的格子，${cols} × ${rows}；方向鍵移動，空白鍵塗或擦掉`,
    paintAt: (r: number, c: number, on: boolean) => `第 ${r} 列第 ${c} 欄，${on ? '塗滿' : '空的'}`,
    big: '放大來畫',
    tool: '拖曳時',
    tools: { paint: '畫', pan: '平移' },
    clear: '全部擦掉',
    flip: '塗的和空的對調',
    help: '不能不猜時先給幾格',
    helpHint: '自動挑最少的格子印在題目上，給了就推得出來。',
    legend: { unsure: '推不出來的格子', edit: '改了就好的格子' },
    applyEdit: (where: string, on: boolean) => `${on ? '擦掉' : '塗滿'}${where}`,
  },

  sudoku: {
    title: '難度',
    level: '難度',
    levelHint: {
      1: '提示多，一開始就有很多格填得出來。',
      2: '提示比較少，一格一格看就解得開。',
      3: '要用區塊排除、數對。',
      4: '要用 X-Wing、XY-Wing 這類的解法。',
    } satisfies Record<Level4, string>,
    hidden: '藏線索',
    code: '答案格要讀出的數字',
    codeHint: '1～9，最多 12 位；題目上圈起來的格子照 A、B、C 讀。',
    codeHintSymbols: '用下面的 9 個字寫；題目上圈起來的格子照 A、B、C 讀。',
    codePlaceholder: '1924',
    symbols: '換成 9 個字（文字數獨）',
    symbolsHint: '9 個不同的字，留白就是 1～9。',
    symbolsPlaceholder: '月光下的井底藏鑰匙',
    problems: {
      symbols: '要剛好 9 個不同的字（全形和半形算同一個），現在先用 1～9。',
      zero: '數獨沒有 0，換成 1～9 的數字。',
      unknown: '有不在代號裡的字，換成題目用的 9 個代號。',
      long: '最多 12 個。',
      repeat: '同一個數字太多次，這一題的空格不夠放；減少重複，或換一題、選難一點的。',
    } satisfies Record<CodeProblem, string>,
  },

  sheet: {
    /* 印在紙上的字 */
    answerTag: '解答',
    hidden: (text: string) => `線索：${text}`,
    lengths: (len: number, n: number) => `${len} 個字的 ${n} 個`,
    hint: (hint: string, len: number) => `${hint}（${len} 個字）`,
    noHint: '（沒有提示）',
    cut: (n: number) => `…（還有 ${n} 個字放不下）`,
    nextPage: '詞表在下一張。',
    listPage: (title: string, i: number, n: number) =>
      `${title ? `${title}　` : ''}詞表${n > 1 ? ` ${i}／${n}` : ''}`,
  },

  look: {
    textTitle: '標題與說明',
    title: '標題',
    note: '說明',
    noteHint: '印在標題下面，放情境或線索的由來。',
    rule: '印出玩法',
    paperTitle: '紙與配色',
    theme: '配色',
    themes: {
      white: '白紙',
      ivory: '象牙',
      parchment: '羊皮紙',
      kraft: '牛皮紙',
      mint: '青瓷',
      blueprint: '藍曬圖',
      night: '夜色',
      crimson: '暗紅',
    } satisfies Record<ThemeId, string>,
    texture: '紙質',
    textures: {
      none: '沒有',
      parchment: '羊皮紙',
      grid: '方格紙',
      ruled: '橫線',
      checker: '格紋',
      dot: '點點',
      noise: '老舊雜訊',
      fine: '高級紙',
      washi: '和紙',
      report: '打字報告紙',
    },
    wear: '污漬與摺痕',
    wearNext: '換一種污漬',
    lineTitle: '字型與線條',
    titleFont: '標題的字型',
    bodyFont: '說明與格子裡的字型',
    line: '線的粗細',
    grid: '找字的格線',
    fontPreview: '謎題紙 123 Aa',
  },

  player: {
    htmlTitle: '玩家的 HTML',
    ending: '解開後的文字',
    endingHint: '玩家解對了才看得到；加密放在檔案裡，但不是真的保密。',
    endingPlaceholder: '第三排書架往旁邊滑開，後面是一扇鐵門。',
    open: '在新視窗試玩',
    popup: '瀏覽器擋住了新視窗，請允許這個網站開新視窗。',
    failed: '做不出玩家的 HTML：',
    noCrypto: '這個瀏覽器不能加密，玩家的 HTML 不放「解開後的文字」。',
    gmTitle: 'GM 說明',
    copy: '複製',
    copied: '已複製 GM 說明',
    copyFailed: '瀏覽器不讓網頁複製，請自己選取文字。',
    empty: '有題目之後才有 GM 說明。',
  },

  preview: {
    label: '題目紙的預覽',
    answer: '顯示解答',
    making: '正在產生…',
    waiting: '正在產生題目…',
    changed: '設定改了，題目還在重做；做好之後再匯出一次。',
    empty: {
      words: '在「詞表」寫下要藏的詞，這裡就會排好題目。',
      nonogram: '在「圖案」畫一張圖，或用文字、圖片產生。',
      other: '正在產生題目。',
    },
    status: (w: number, h: number) => `${w} × ${h} px；按住 Ctrl 滾輪縮放`,
  },

  check: {
    title: '檢查',
    size: '大小',
    words: '詞',
    hidden: '藏的字',
    path: '正解路線',
    ends: '死路',
    clues: '提示數',
    hardest: '用到的解法',
    filled: '塗滿',
    solve: '解法',
    givens: '先給',
    cellUnit: '格',
    oneEach: '每個詞都找得到，而且只有一處。',
    onePath: '只有一條路走得到出口。',
    oneSolution: '只有一個解。',
    unplaced: (list: readonly string[]) => `放不下這些詞：${someOf(list)}`,
    missing: (n: number) => `這句話還有 ${n} 個字放不下。`,
    enlarge: (cols: number, rows: number) => `加大到 ${cols} × ${rows} 就放得下。`,
    enlargeDo: '照著加大',
    noSize: '加到最大也放不下，請減少字數。',
    noSizeYet: '試了很久還找不到放得下的大小，請減少字數或自己加大。',
    /** list：每個詞與總共讀得出幾處 */
    extra: (list: readonly { text: string; places: number }[]) =>
      `找得到不只一處：${someOf(list.map((x) => `${x.text}（${x.places} 處）`))}。換一題、加大或改那句話看看。印出來的可能圈到別處，剩下的字就讀不出那句話；玩家的 HTML 只認擺好的那一處。`,
    inner: (list: readonly { text: string; hosts: readonly string[] }[]) =>
      `避不開的重複：${someOf(
        list.map(
          (x) =>
            `「${x.text}」在${x.hosts
              .slice(0, 3)
              .map((h) => `「${h}」`)
              .join('')}${x.hosts.length > 3 ? '等' : ''}裡也讀得出來`,
        ),
      )}。玩家的 HTML 只認擺好的那一處。`,
    borrowed: (n: number) => `有 ${n} 格改用常用字：照選的填充字會多湊出一個詞。`,
    capped: '試了很久還沒有完全排好，先用目前最好的一張。',
    allIn: '每個詞都放進去了，也都找得到。',
    old: '這一張是用舊的方法產生的，換一題或改設定會變成新的。',
    near: '這個題號找不到完全符合這一級的題目，用了最接近的；換一題比較好。',
    codeProblem: '答案格：',
    verdict: {
      logic: '一行一行推就解得開，不用猜。',
      guess: '只有一個解，但是有的地方要先假設再推。',
      many: '不只一個解：玩家可能畫出不一樣的圖。',
      unknown: '圖太亂，在合理的時間內算不出有幾個解。',
    } satisfies Record<Verdict, string>,
    solveNames: {
      logic: '不用猜',
      guess: '要猜',
      many: '多個解',
      unknown: '算不出來',
    } satisfies Record<Verdict, string>,
    helped: (n: number) => `先給 ${n} 格之後，一行一行推就解得開。`,
    unsureAt: (where: string, n: number) => `推不出來的有 ${n} 格，在${where}一帶。`,
    twoWays: (where: string, n: number) => `有 ${n} 格可以換一種塗法，在${where}一帶。`,
    editTip: '改這幾格的任何一格，就不用猜也不用先給：',
    techniques: TECH_NAMES,
  },

  gm: {
    left: (list: readonly string[]) => `（沒有排進去的詞：${list.join('、')}）`,
  },

  exportTitle: '匯出',
  formats: {
    question: '題目 PNG',
    questionDesc: '給玩家的題目紙，可以放上 CCFOLIA。',
    answer: '解答 PNG',
    answerDesc: '同一張紙加上解答與藏的線索。',
    html: '玩家的 HTML',
    htmlDesc: '一個檔案，沒有網路也能在瀏覽器裡解，解對了顯示一段文字。',
    gm: 'GM 說明（TXT）',
    gmDesc: '解答、藏的線索與卡住時可以念的提示。',
    bundle: '整組 ZIP',
    bundleDesc: '題目、解答、玩家的 HTML 與 GM 說明。',
    transparent: '透明底',
    transparentHint: '不畫紙與格子的底，只有字和線。',
    none: '還沒有題目。',
  },
  /** 匯出前的提醒（不擋） */
  warn: {
    title: '這一題還有問題，匯出的內容照目前排好的：',
  },
  print: {
    label: '列印',
    paper: '紙張',
    papers: { a4: 'A4', a3: 'A3' },
    small: (pt: number) => `印在 A4 上最小的字大約 ${pt} pt，建議用 A3 或小一點的尺寸。`,
    both: '題目＋解答',
    question: '只印題目',
    failed: '列印失敗：',
  },
  files: {
    question: (t: string) => `${t}_題目.png`,
    answer: (t: string) => `${t}_解答.png`,
    html: (t: string) => `${t}_玩家.html`,
    gm: (t: string) => `${t}_GM說明.txt`,
    bundle: (t: string) => `${t}.zip`,
    word: '謎題紙',
  },
  details: { kind: '種類', seed: '題號' },

  start: {
    eyebrow: '謎題紙產生器',
    title: '要出哪一種謎題？',
    lead: '挑一個範例改成自己的，答案裡都藏得進線索。',
    steps: ['挑一種', '放進線索', '列印或匯出'],
    aria: '謎題的範例',
    blank: '空白開始',
    samples: {
      library: {
        name: '找字：舊借書證背面的字',
        text: '12 個詞；沒圈到的字讀得出一句話。',
      },
      sewer: { name: '迷宮：下水道配管圖', text: '走對的路，路上的字連成一句話。' },
      crest: { name: '數織：燒剩的紋章', text: '照數字塗格子，塗完看到線索的圖。' },
      safe: { name: '數獨：保險箱旁的報紙', text: '圈起來的四格讀出保險箱的號碼。' },
    },
    again: '範例',
    applied: '已換成範例（可以復原）',
  },

  project: {
    resetTitle: '全部重來？',
    resetDesc: '四種謎題的設定與外觀都回到預設，可以復原。',
    resetConfirm: '全部重來',
    bad: '這不是謎題紙產生器的專案檔。',
    saveFailed: '自動儲存失敗',
    saved: '已存成專案檔',
    failed: '存檔失敗',
  },

  keys: {
    puzzle: '題目',
    file: '檔案',
    next: '換一題',
    answer: '顯示／隱藏解答',
    save: '存成專案檔',
  },

  usage: {
    intro: '出解謎線索用的紙：找字、迷宮、數織、數獨，答案裡都藏得進線索。',
    steps: [
      '挑一種謎題，在「題目」填要藏的內容；預覽下面的「檢查」會自己解一遍，有問題會說怎麼改。',
      '在「紙面」寫標題、說明，換配色、紙質與字型。',
      '匯出題目與解答的 PNG、列印成 A4，或給玩家一個可以在瀏覽器裡解的 HTML。',
    ],
    notesTitle: '補充',
    notes: [
      '找字的中文可以橫、直、斜；比對用原字，全形和半形、異體字都算不同的字。注音的聲調和前一個注音放在同一格。',
      '數織填完的圖本身就是線索；圖有好幾個解時，可以照建議改一格，或開「先給幾格」。',
      '數獨的答案格：把整張的數字一起換代號，讓圈起來的格子剛好是你要的數字，難度不變。',
      '題目由設定與題號算出來：把題號記下來，之後可以再做出同一張。',
      '玩家的 HTML 把「解開後的文字」加密放著，但懂程式的人還是拆得開，別放真的祕密。',
    ],
  },

  /* ---------- 玩家的 HTML ---------- */
  htmlDoc: (title: string) => `${title}｜謎題`,
  html: {
    untitled: '謎題',
    reset: '重新開始',
    progress: '找到 {a}／{b} 個',
    trail: '走過的字：',
    wordsHow: '從第一個字拖曳到最後一個字；也可以點第一個字，再點最後一個字。',
    mazeHow: '拖曳或用方向鍵走；退回走過的路就會擦掉。',
    nonogramHow: '點或拖曳塗格子；切到「打 ×」標記不塗的格子。',
    sudokuHow: '點一格再按數字；「筆記」可以先記幾個候選。',
    modeFill: '塗滿',
    modeCross: '打 ×',
    note: '筆記',
    erase: '清掉',
    board: '題目的格子',
    keypad: '數字',
    solved: '解開了！',
    wordsLeft: '沒圈到的字依序讀讀看。',
    checking: '確認中…',
    noCrypto: '解開了！這個瀏覽器看不了後面的文字，請告訴 GM。',
    otherAnswer: '符合題目，但和 GM 準備的答案不同，請告訴 GM。',
    full: '有重複的數字，再檢查一次。',
    cell: '第 {r} 列第 {c} 欄',
    empty: '空的',
    filled: '塗滿',
    crossed: '打 ×',
    found: '找到「{w}」',
    noWord: '這一段不是要找的詞。',
    elsewhere: '「{w}」這裡也讀得出來，不過不是這一個。',
  },
} as const;

/** 題目紙上自動寫的玩法 */
export function ruleText(d: Doc, p: Puzzle): string {
  switch (p.kind) {
    case 'words': {
      const n = p.placed.length;
      const ways = {
        1: '有橫的（由左到右）和直的（由上到下）',
        2: '有橫的、直的，也有往下斜的',
        3: '橫的、直的、斜的都有，也有倒著寫的',
      }[d.words.level];
      const head = {
        words: `在格子裡找出這 ${n} 個詞`,
        hints: `照提示在格子裡找出 ${n} 個詞`,
        lengths: `在格子裡找出 ${n} 個詞`,
        none: `在格子裡找出藏起來的 ${n} 個詞`,
      }[d.words.show];
      const letters = p.message.length;
      const tail = !letters
        ? ''
        : d.words.tail === 'random' && p.spare
          ? `圈完之後，把沒用到的字依序讀下來，讀前 ${letters} 個字。`
          : '圈完之後，把沒用到的字依序讀下來。';
      return `${head}：${ways}。${tail}`;
    }
    case 'maze': {
      const from = d.maze.startLabel.trim() || '入口';
      const to = d.maze.goalLabel.trim() || '出口';
      const tail = p.message.length ? '走對了，路上的字會連成一句話。' : '';
      return `從「${from}」走到「${to}」，只有一條路走得通。${tail}`;
    }
    case 'nonogram':
      return `左邊與上面的數字是那一行連續塗滿的格數，段與段之間至少空一格。${
        p.givens.length ? '已經塗滿和打 × 的格子不用改。' : ''
      }`;
    default: {
      const plain = p.symbols.join('') === '123456789';
      const what = plain ? '1～9 ' : `「${p.symbols.join('')}」這 9 個字`;
      const tail = p.answer.length ? '圈起來的格子照 A、B、C 的順序讀。' : '';
      return `每一列、每一欄、每個粗框裡，${what}各出現一次。${tail}`;
    }
  }
}
