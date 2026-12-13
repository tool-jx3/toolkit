/**
 * 雙時代地圖謎題的介面文字（全部本站自己寫；用詞照 DESIGN.md 第 5 節與規格 D 項）。
 */
import type { ClueKind, PlanKind } from './model';

const join = (list: readonly (string | number)[]) => list.join('、');

export const S = {
  undo: '復原',
  redo: '重做',

  usage: {
    intro:
      '做一個兩人合作的謎題：兩位 PL 各拿一張不同時代的同一棟建築的地圖，不能給對方看，只能用說的交換線索，一起湊出一組 3～6 位數的號碼。',
    steps: [
      '「出題」：決定答案、誰先開口、線索的種類（同一個紋章、時之痕跡、只看位置），寫標題與兩個時代的名字。',
      '「地點」：6 組地點，每組在 A、B 兩個時代是不同的房間（時之痕跡另外寫兩個時代各自看到的東西）。',
      '「地圖」：選內建平面圖或放自己的圖（1 張兩邊共用、2 張各用一張），在預覽上拖曳地點牌，換紙的配色。',
      '看預覽下方的「檢算」：照路線實際解一遍，答得出來才算過；有問題時列出要修的地方。',
      '按「試玩」一個人照步驟點牌走一遍，再匯出 A、B 的地圖、解答圖與 GM 台本。',
    ],
    notesTitle: '注意',
    notes: [
      'A 的地圖只給 A、B 的只給 B；解答圖、GM 台本與專案檔只給 GM。',
      '每張圖上的 FILE 代碼相同的 A、B 是同一份題目；改了題目代碼就會換。',
      '圖片只存在這個瀏覽器；要換電腦或備份時存成專案檔（有圖時是 ZIP）。',
    ],
  },

  tabs: {
    aria: '設定',
    puzzle: '出題',
    places: '地點',
    map: '地圖',
    story: '故事',
  },

  clue: {
    names: {
      emblem: '同一個紋章',
      trace: '時之痕跡',
      position: '只看位置',
    } satisfies Record<ClueKind, string>,
    desc: {
      emblem: '同一組地點在兩張圖上有同一個紋章，說紋章找房間。',
      trace: '同一組地點在兩個時代留下不同的東西（例：停擺的鐘 ↔ 正在走的鐘），靠推理配對。',
      position: '牌上沒有記號，只能用說的描述房間在圖上的位置；兩邊的牌一定連動。',
    } satisfies Record<ClueKind, string>,
    /** 規則句裡的說法 */
    word: {
      emblem: '紋章',
      trace: '痕跡',
      position: '位置',
    } satisfies Record<ClueKind, string>,
  },

  /** 本站自己選、自己畫的 6 個紋章（emblems.ts） */
  emblems: ['鑰匙', '鈴鐺', '王冠', '船錨', '羽毛', '蠟燭'] as readonly string[],

  plans: {
    manor: '洋樓',
    school: '學校',
    station: '車站',
  } satisfies Record<PlanKind, string>,
  planDesc: {
    manor: '三排房間，中間兩條直走廊與一條橫迴廊，中央有大樓梯。',
    school: '上下兩排教室圍著中庭，四周是迴廊。',
    station: '上面是站房，中間兩條鐵軌與月台，跨線橋連到對面的月台。',
  } satisfies Record<PlanKind, string>,
  /** 平面圖上的小字 */
  planLabels: {
    manor: '迴　廊',
    school: '中　庭',
    platform1: '第一月台',
    platform2: '第二月台',
  },

  themes: ['炭灰與象牙', '酒紅與月白', '鐵鏽與雲灰'] as readonly string[],

  /** 「只看位置」：預設位置的說法 */
  cells: ['左上', '中上', '右上', '左下', '中下', '右下'] as readonly string[],
  cols: ['左', '中', '右'] as readonly string[],
  rows: ['上', '中', '下'] as readonly string[],
  positionAt: (col: string, row: string, x: number, y: number) =>
    `${col}${row}（X ${x}%、Y ${y}%）`,

  /** 每張地圖下方的規則（4 行） */
  rules: {
    start: (room: string, word: string, other: string) =>
      `先把「${room}」的${word}告訴 ${other}，不念數字。`,
    wait: (other: string) => `等 ${other} 說出線索，再念第一個數字。`,
    listen: (word: string) => `聽到${word}，找出相符的房間，把那張牌上的數字告訴對方。`,
    next: (word: string) => `在自己的地圖上找「下一個」寫的房間，只說那間的${word}。`,
    stop: (n: number) => `不要給對方看地圖。輪流湊齊 ${n} 位數，就不用管「下一個」。`,
  },

  /** 三段提示 */
  hints: {
    moved: '兩張圖上的房間位置可能不一樣，靠線索找對應的那一間。',
    sameSpot: '同一個位置，在兩個時代是不同的房間。',
    next: '「下一個」寫的是自己時代的房間；在自己的圖上找到它，只把線索告訴對方，不念數字。',
    first: (side: string, room: string) => `第一個數字在 ${side} 的「${room}」。`,
  },

  sheet: {
    file: 'FILE',
    next: '下一個',
    reads: (list: readonly number[]) =>
      list.length ? `你念第 ${join(list)} 位` : '這一張沒有要念的數字',
    side: (letter: string) => `地圖 ${letter}`,
    gm: (answer: string) => `GM 專用　答案 ${answer}`,
    gmSteps: (list: readonly number[]) =>
      list.length ? `第 ${join(list)} 步在這張` : '這一張沒有路線',
    empty: '—',
  },

  check: {
    title: '檢算',
    verified: '路線已檢算',
    verifiedHint: '照名字實際解一遍，答案與路線都對得上。',
    fix: '要修正',
    warnCount: (n: number) => `另有 ${n} 則提醒`,
    goFix: '前往要修的地方',
    start: (side: string, room: string) => `由 ${side} 先開口：「${room}」`,
    stepAria: (k: number, side: string, room: string, digit: string) =>
      `第 ${k} 步：${side} 的「${room}」，數字 ${digit}`,
    answer: '答案要是 3～6 位數字（全形、空白、數字之間的連字號會自動整理）。',
    titleEmpty: '請寫標題。',
    era: (side: string) => `${side} 的時代名是空的。`,
    rooms: (side: string) => `${side} 的房間名有空白或重複（不分大小寫、全形半形、空白）。`,
    traces: (side: string) => `${side} 的痕跡有空白或重複。`,
    outside: (where: string) => `${where}有牌超出地圖，請移到地圖裡面。`,
    overlap: (where: string) => `${where}有牌重疊，請調整位置或大小。`,
    whereSide: (side: string) => `地圖 ${side} `,
    route: '路線對不上，請按「重新洗牌」。',
    offImage: '有牌的中心不在圖片上；可以按「地圖」分頁的「配合圖片排列」。',
    small: '有比較小的字；匯出前放大確認看得清楚。',
    oneImage: '沒放圖的那一邊用內建平面圖。',
    positionImage: '「只看位置」時請確認兩張圖上光靠位置就分得出每一組。',
    aspect: '兩張圖的長寬比不同，請確認牌在兩張圖上都放對地方。',
    sameTrace: (a: number, b: number) =>
      `A 的地點 ${a} 和 B 的地點 ${b} 寫了同樣的痕跡，玩家容易弄混。`,
    traceMeaning: '時之痕跡要靠推理配對，請自己讀一遍確認每一組對得起來。',
    answerShown: '公開的文字裡有和答案一樣的數字，請確認是不是故意的。',
    blocked: '還有要修正的地方（看預覽下方的「檢算」）。',
  },

  field: {
    answer: '答案',
    answerHint: '3～6 位數字。改了答案，兩張圖上的數字跟著換。',
    first: '先開口的人',
    firstHint: '先開口的人只說線索；第一個數字由對方念。',
    firstOption: (side: string) => `${side} 先開口`,
    clue: '線索的種類',
    title: '標題',
    era: (side: string) => `${side} 的時代`,
    eraHint: '例：現在・2026、過去・1996。',
    route: '路線',
    routeHint: '選房間會和那一步原本的地點對調；同一列的 A、B 一定是一組。',
    shuffle: '重新洗牌',
    shuffleHint: '換一條路線（前面要念的幾站一定和原本不同），假的數字也重抽。',
    step: (k: number) => `第 ${k} 位`,
    reads: (side: string) => `${side} 念`,
    stepSelect: (k: number, side: string) => `第 ${k} 位由 ${side} 念的房間`,
    routeNeedsAnswer: '先寫 3～6 位數的答案，才排得出路線。',
    placeOption: (i: number, room: string) => `地點 ${i}　${room || '（未命名）'}`,
  },

  places: {
    lead: '同一列是同一個位置在兩個時代的房間。房間名不可以空白或重複。',
    leadTrace: '同一列的兩個痕跡要讓玩家推理得出是同一個地方（例：枯掉的井 ↔ 打水的井）。',
    column: (side: string, era: string) => (era ? `${side}（${era}）` : side),
    head: (i: number) => `地點 ${i}`,
    emblem: (name: string) => `紋章：${name}`,
    room: (side: string) => `${side} 的房間名`,
    trace: (side: string) => `${side} 的痕跡`,
    roomAria: (side: string, i: number) => `${side} 的房間名（地點 ${i}）`,
    traceAria: (side: string, i: number) => `${side} 的痕跡（地點 ${i}）`,
    select: (i: number) => `在預覽上選取地點 ${i}`,
  },

  map: {
    planTitle: '內建平面圖',
    planHint: '沒放自己的圖的那一邊用這個。',
    imageTitle: '自己的圖',
    imageDrop: '放一張圖兩邊共用；兩張各用一張（檔名有 _A、_B 時照檔名，否則照順序）。',
    imageHint: 'PNG、JPEG、WebP；長邊超過 2400 px 時縮小後存進這個瀏覽器。',
    pick: '選擇圖片',
    replace: (side: string) => `換 ${side} 的圖`,
    add: (side: string) => `只放 ${side} 的圖`,
    remove: (side: string) => `拿掉 ${side} 的圖`,
    swapImages: '對調 A、B 的圖',
    clearImages: '回到內建平面圖',
    shared: '兩邊共用',
    none: '內建平面圖',
    tint: '疊色',
    tintHint: '在圖上疊一層紙的顏色，牌上的字比較清楚。',
    pinsTitle: '地點牌',
    size: '牌的大小',
    movement: '牌的移動',
    linked: '兩邊連動',
    separate: '各自移動',
    movementHint:
      '連動：在哪一張拖都一起動。各自移動：兩個時代的房間位置可以不同，對應的房間不變。',
    positionLinked: '「只看位置」一定連動。',
    snap: '靠近原位時吸附',
    snapHint: '拖曳時虛線框是原位；按住 Alt 暫停吸附。',
    setHomes: '把目前的位置設成原位',
    backHome: '選取的牌回到原位',
    backHomeNone: '先在預覽上選一張牌',
    arrange: '配合圖片排列',
    arrangeHint: '照圖片的長寬比重新排 6 張牌，並把牌縮小到 48～70%。',
    resetPins: '重設配置',
    paperTitle: '紙的配色',
    paperHint: '兩張紙用不同的顏色，玩家不容易拿錯。',
    swapPaper: '對調 A、B 的紙',
    chooseLink: '兩邊要用哪一張的位置？',
    chooseLinkDesc: '改成連動後，兩張圖的牌與原位都照選的那一張；房間名和圖片不變。',
    chooseLinkPosition: '「只看位置」要兩邊的位置相同，所以會改成連動。',
    keepSide: (side: string) => `用 ${side} 的位置`,
  },

  story: {
    lead: '導入、提示與結局寫進 GM 台本；之後的 PL 用 HTML 也會用到導入與結局。',
    storyTitle: '導入與結局',
    gmTitle: '給 GM 的',
    intro: '導入',
    introHint: '開始時念給兩位 PL 聽。',
    ending: '解開之後',
    endingMode: '結局',
    endingShared: '兩人共用',
    endingSeparate: '各自的結局',
    endingFor: (side: string) => `${side} 的結局`,
    hint: '最後一段提示',
    hintHint: '給 GM 用；空白時是「第一個數字在哪一間」。',
    notes: 'GM 備忘',
    notesHint: '只寫進 GM 台本，不會放進給 PL 的檔案。',
  },

  board: {
    aria: '地圖預覽：拖曳地點牌移動，滾輪縮放，空白處拖曳平移',
    show: '顯示',
    showA: 'A',
    showB: 'B',
    showBoth: '並排',
    showAria: { a: '只顯示 A', b: '只顯示 B', both: 'A、B 並排' },
    zoomIn: '放大',
    zoomOut: '縮小',
    fit: '符合畫面',
    hand: '手形（在牌上也能拖曳平移）',
    hint: '拖曳牌移動；選了牌之後可以用方向鍵（Shift 一次 12 px）。滾輪縮放，空白處拖曳或按住空白鍵平移，0 符合畫面。',
    hintTouch: '拖曳牌移動；兩指縮放與平移。',
    tooltip: (side: string, room: string, digit: string, next: string) =>
      `${side}「${room}」　數字 ${digit}　下一個 → ${next}`,
  },

  trial: {
    button: '試玩',
    title: '試玩',
    lead: '一個人照步驟點牌走一遍，確認玩家解得出來。',
    blocked: '先修正檢算列出的問題。',
    startTitle: '開始',
    stepTitle: (k: number, n: number) => `第 ${k}／${n} 位`,
    startDo: '在地圖上按這個房間的牌。這一步還不念數字。',
    stepDo: '按和對方說的線索相符的房間的牌。',
    heard: '對方說的線索',
    roomLabel: '要找的房間',
    collected: '湊到的號碼',
    wrong: '不是這一間，再看一次線索。',
    tellNext: (room: string, clue: string) => `把「${room}」的線索「${clue}」告訴對方。`,
    allDigits: '最後一個數字湊齊了。',
    reveal: '看正解位置',
    revealed: (room: string) => `正解是「${room}」。`,
    switch: '換到對方的地圖',
    finish: '看結果',
    doneTitle: '兩個時代接上了',
    doneCode: '湊到的號碼',
    doneMatch: '和答案相同。',
    doneEnding: '結局',
    doneNoEnding: '（沒有寫結局，由 GM 描述）',
    again: '再試一次',
    close: '回到編輯',
    cardAria: (side: string, room: string) => `${side} 的「${room}」`,
    sheetAria: (side: string, era: string) => `地圖 ${side}（${era}）`,
  },

  exportTitle: '匯出',
  formats: {
    sheets: 'A、B 的地圖（PNG）',
    sheetsDesc: '分別給 A、B 的全尺寸地圖（1440 × 1656）。每人只給自己的那一張。',
    answer: '解答圖（PNG）',
    answerDesc: 'A、B 各一張，標出路線經過的牌與順序。GM 專用。',
    bundle: 'GM 整組（ZIP）',
    bundleDesc: 'A、B 的地圖、兩張解答圖、GM 台本放成一個 ZIP（A／B 資料夾分開）。GM 專用。',
  },
  exportDetails: {
    file: 'FILE 代碼',
    answer: '答案',
  },
  files: {
    sheet: (side: string, code: string) => `地圖${side}_${code}.png`,
    answer: (side: string, code: string) => `解答圖${side}_${code}.png`,
    script: (code: string) => `GM台本_${code}.txt`,
    bundle: (code: string) => `雙時代地圖謎題_GM_${code}`,
    batch: (code: string) => `雙時代地圖謎題_${code}`,
    readme: '說明.txt',
    readmeText: (code: string) =>
      [
        `雙時代地圖謎題　FILE ${code}`,
        '',
        '這個 ZIP 是 GM 專用。',
        '把 A 資料夾裡的地圖只給 A、B 資料夾裡的只給 B。',
        'GM 資料夾裡是解答圖與 GM 台本，不要給 PL。',
        '',
      ].join('\n'),
    dirA: 'A',
    dirB: 'B',
    dirGm: 'GM',
  },
  progress: {
    sheet: (side: string) => `畫地圖 ${side}`,
    answer: (side: string) => `畫解答圖 ${side}`,
    zip: '打包 ZIP',
  },

  script: {
    title: 'GM 台本',
    lead: '路線、每一步該說的線索與數字、地點的對照、分段提示、結局與備忘。純文字，只給 GM。',
    download: '下載 TXT',
    copy: '複製',
    copied: '已複製 GM 台本。',
    copyFailed: '無法複製，請改用下載。',
    downloaded: (name: string) => `已下載 ${name}`,
    preview: 'GM 台本的內容',
    head: (code: string) => `GM 專用　／　FILE ${code}`,
    eras: (a: string, b: string) => `A　${a}　／　B　${b}`,
    answer: (code: string) => `答案　${code}`,
    runTitle: '■ 怎麼帶',
    run: [
      'FILE 代碼相同的 A、B 是一組；每位 PL 只拿自己的那一份。',
      '先念導入。兩人不能看對方的地圖；先開口的人只說線索，不念數字。',
    ],
    startTitle: (who: string) => `■ 開始　${who}`,
    step: (k: number, who: string, digit: string, next: string) =>
      `${k}. ${who}　＝ ${digit}${next}`,
    stepNext: (who: string) => `　→　${who}`,
    stepEnd: '　（最後一位）',
    pairsTitle: '■ 地點的對照　A ⇄ B',
    pair: (a: string, b: string) => `${a}　⇄　${b}`,
    room: (side: string, room: string, clue: string) => `${side}　${room}　〔${clue}〕`,
    hintsTitle: '■ 分段提示',
    stuck: '還是卡住時，可以依調查成功或角色扮演，直接告訴他們下一個地點。',
    endTitle: '■ 解開之後',
    noEnding: '（沒有寫結局，由 GM 描述）',
    notesTitle: '■ GM 備忘（不給 PL）',
    introTitle: '■ 導入',
    none: '（無）',
  },

  examples: {
    button: '範例與新題目',
    hint: '3 個範例（洋樓、學校、車站）或從空白開始。',
    title: '範例與新題目',
    lead: '套用會取代目前的題目（可以復原）。範例的故事、房間名與痕跡都是本站自己寫的。',
    confirm: '套用會取代目前的題目，可以用「復原」回來。',
    blank: '空白題目',
    blankDesc: '答案、房間名都是空的，用內建的洋樓。',
    tagClue: (clue: string, n: number) => `${clue}・${n} 位數`,
    applied: (name: string) => `已套用「${name}」。`,
  },

  project: {
    fileWord: '雙時代地圖謎題',
    bad: '這不是雙時代地圖謎題的專案檔。',
    notSaved: '有圖片存不進這個瀏覽器（重新整理後會不見），請另外保留專案檔。',
    resetTitle: '全部重來？',
    resetDesc: '題目回到範例「霧鐘館的留聲機」，自己的圖會拿掉。可以用「復原」回來。',
    resetConfirm: '全部重來',
    saved: '已存成專案檔',
    failed: '無法存成專案檔',
    saveFailed: '自動儲存失敗',
  },

  images: {
    added: (n: number) =>
      n === 2 ? '已放上 A、B 兩張圖。' : '已放上圖片，可以拖曳地點牌調整位置。',
    addedSide: (side: string) => `已換上 ${side} 的圖。`,
    failed: '圖片無法讀取',
    failedNames: (names: readonly string[]) => `讀不了：${names.join('、')}`,
    tooMany: '一次最多兩張圖；只用了前兩張。',
    rejected: '只收 PNG、JPEG、WebP 的圖片。',
    notSaved: '圖片存不進這個瀏覽器（重新整理後會不見），請另外存成專案檔。',
    missing: '有圖片在這個瀏覽器找不到（可能被清除了），請重新放一次。',
    dropHint: '放開即可換上地圖（1 張共用、2 張各用一張）',
  },

  toast: {
    homesSet: '已把兩張圖目前的位置設成原位。',
    shuffled: '已換一條新的路線。',
    arranged: '已配合圖片重新排列。',
  },

  keys: {
    edit: '編輯',
    view: '預覽',
    file: '檔案',
    save: '存成專案檔',
    nudge: '移動選取的牌 2 px',
    nudgeShift: '移動選取的牌 12 px',
    deselect: '取消選取',
    pan: '按住拖曳平移',
    fit: '符合畫面',
    zoomIn: '放大',
    zoomOut: '縮小',
    alt: '拖曳時暫停吸附',
  },
};
