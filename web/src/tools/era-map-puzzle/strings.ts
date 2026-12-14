/**
 * 雙時代地圖謎題的介面文字（全部本站自己寫；用詞照 DESIGN.md 第 5 節與規格 D 項）。
 */
import type { ClueKind, EffectKind, MarkKind, PlanKind, SheetFold, SheetTexture } from './model';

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
      '兩張地圖上方的 FILE 代碼一樣，才是同一份題目印出來的一對；題目一改，代碼就換。',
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

  /**
   * 每張地圖下方的玩法（本站自己的寫法）：上面一行是這一張的角色，中間一圈四格的流程圖（最後一格接回對方），
   * 一行例子、一行小字。
   */
  play: {
    roleStarter: (room: string, word: string) => `這一局從你開始：說出「${room}」的${word}。`,
    roleListener: (other: string) => `這一局由 ${other} 起頭，聽完就輪到你念。`,
    cycle: (word: string, next: string) =>
      [
        `對方說出${word}`,
        '找到那張牌，念數字',
        `看「${next}」是哪間`,
        `換你說那間的${word}`,
      ] as const,
    loop: '換對方',
    example: {
      emblem: '例：聽到「王冠」，就在你的圖上找畫著王冠的那張牌。',
      trace: '例：聽到「熄掉的路燈」，就想想你這邊同一個地方會是什麼樣子，也許是「剛點亮的路燈」。',
      position: '例：聽到「左下」，就看你圖上左下角的那張牌。',
    } satisfies Record<ClueKind, string>,
    note: (n: number) => `湊滿 ${n} 位就停下來試號碼　・　自己的圖不給對方看，全靠說的`,
  },

  /** 卡住時的提示（4 段：輪到誰、「下一個」在哪、怎麼對線索、起點；越後面越直接） */
  hints: {
    turns: (reader: string, starter: string) =>
      `念數字的人每一位都換：${reader} 念第 1 位，接著 ${starter}，一直輪下去。`,
    ownMap: '牌上「下一個」寫的房間在你自己的圖上，不在對方的圖上。',
    emblem: '紋章是兩個時代共用的記號：對方說出的紋章，你的圖上一定也有一張。',
    trace: '痕跡是同一個地方在不同年代的樣子；想想對方說的東西，隔了這些年會變成什麼。',
    position: '只看位置時，兩張圖的牌擺在同一個地方，用「左上」「中下」這類說法就夠了。',
    /** 各自移動時接在線索的提示後面 */
    separate: '（這一題兩張圖的牌擺得不一樣，別照位置找。）',
    start: (starter: string, room: string, reader: string, room2: string) =>
      `起點是 ${starter} 的「${room}」，也就是 ${reader} 的「${room2}」；第 1 位數字就在 ${reader} 這張牌上。`,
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
    answerEmpty: '還沒有答案（3～6 位數字）。',
    answer: (a: string) => `答案「${a}」不是 3～6 位的數字。`,
    titleEmpty: '標題還是空的。',
    era: (side: string) => `${side} 還沒有時代名。`,
    roomEmpty: (side: string, i: number) => `${side} 的地點 ${i} 還沒有房間名。`,
    roomTwice: (side: string, name: string, i: number, j: number) =>
      `${side} 有兩間都叫「${name}」（地點 ${i}、${j}）。`,
    traceEmpty: (side: string, i: number) => `${side} 的地點 ${i} 還沒有痕跡。`,
    traceTwice: (side: string, name: string, i: number, j: number) =>
      `${side} 有兩個痕跡都是「${name}」（地點 ${i}、${j}）。`,
    outside: (list: string, where: string) => `牌跑出地圖${where}：地點 ${list}。`,
    overlap: (list: string, where: string) => `牌疊在一起${where}：${list}。`,
    overlapPair: (i: number, j: number) => `地點 ${i} 和 ${j}`,
    whereSide: (side: string) => `（地圖 ${side}）`,
    route: '照名字解一遍湊不出答案（檔案可能被改過），請按「重新洗牌」重排路線。',
    offImage: (side: string, list: string) =>
      `地圖 ${side} 的地點 ${list} 落在圖片外的空白（「配合圖片排列」可以一次排好）。`,
    smallSize: (size: number) => `牌只有 ${size}%，印出來字會很小。`,
    longName: (name: string, n: number) => `「${name}」有 ${n} 個字，牌上會縮得很小。`,
    oneImage: (has: string, other: string, plan: string) =>
      `只有地圖 ${has} 放了自己的圖，地圖 ${other} 會畫內建的${plan}。`,
    positionImage: '「只看位置」配自己的圖時，玩家只能靠牌擺的地方分辨每一組，記得擺得夠清楚。',
    aspect: (a: string, b: string) =>
      `兩張圖的寬高比一張 ${a}、一張 ${b}，牌在其中一張可能沒對準房間。`,
    sameTrace: (name: string, a: number, b: number) =>
      `「${name}」同時是 A 地點 ${a} 和 B 地點 ${b} 的痕跡，說出口會分不清是哪一組。`,
    traceMeaning: '兩邊的痕跡能不能配成對要靠玩家推理；送出前用「試玩」走一遍看看。',
    answerShown: (answer: string, where: string) =>
      `答案 ${answer} 出現在${where}裡（玩家看得到）。`,
    shownTitle: '標題',
    shownEra: (side: string) => `${side} 的時代名`,
    shownRoom: (side: string, i: number) => `${side} 地點 ${i} 的房間名`,
    shownTrace: (side: string, i: number) => `${side} 地點 ${i} 的痕跡`,
    shownIntro: '導入',
    shownUv: (side: string) => `${side} 的隱形訊息`,
    shownNote: (i: number) => `地點 ${i} 的便利貼`,
    crowdedMark: (side: string, list: string) =>
      `地圖 ${side} 的地點 ${list} 旁邊擠不下跨時代的記號，會蓋到牌或超出圖（把牌移開一點或把牌縮小）。`,
    blocked: '檢算還有錯誤，先處理完才能用。',
    endingEmpty: '結局還空著（玩家開鎖之後看的就是這一段）。',
    endingEmptyFor: (side: string) => `${side} 的結局還空著（${side} 開鎖之後看的就是這一段）。`,
  },

  field: {
    answer: '答案',
    answerHint: '3～6 位數字；每一位會分到 A、B 兩張圖上的某一張牌。',
    first: '先開口的人',
    firstHint: '起頭的人負責描述起點，數字從另一個人開始念。',
    firstOption: (side: string) => `${side} 先開口`,
    clue: '線索的種類',
    title: '標題',
    era: (side: string) => `${side} 的時代`,
    eraHint: '例：現在・2026、過去・1996。',
    route: '路線',
    routeHint: '用下拉選單換掉某一位的房間時，被換走的那一間會補到原本那一位。',
    shuffle: '重新洗牌',
    shuffleHint: '換一條路線（前面要念的幾站一定和原本不同），假的數字也重抽。',
    step: (k: number) => `第 ${k} 位`,
    reads: (side: string) => `${side} 念`,
    stepSelect: (k: number, side: string) => `第 ${k} 位由 ${side} 念的房間`,
    routeNeedsAnswer: '先寫 3～6 位數的答案，才排得出路線。',
    placeOption: (i: number, room: string) => `地點 ${i}　${room || '（未命名）'}`,
  },

  places: {
    lead: '每一列＝同一個地方：左邊寫 A 那個年代的用途，右邊寫 B 的。同一張圖上的房間名不能重複。',
    leadTrace:
      '每一列再寫兩樣東西：同一個地方在 A、B 年代各看得到什麼（例：枯掉的井 ↔ 打水的井）。',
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
    planHint: '自己的圖還沒放的那張地圖會畫這個。',
    imageTitle: '自己的圖',
    imageDrop: '一張＝A、B 用同一張；兩張＝各用一張，先選的給 A（檔名結尾是 _A／_B 時照檔名）。',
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
      '連動：兩張圖的牌永遠在同一個地方。各自移動：B 的牌可以擺到別處（房間在不同年代換了位置），每一組照樣對應。',
    positionLinked: '只看位置時兩張圖的牌必須擺在同一處，所以固定連動。',
    snap: '靠近原位時吸附',
    snapHint: '原位會用虛線框標出來；擺在原位附近又不想被吸過去時，拖的時候按著 Alt。',
    setHomes: '把目前的位置設成原位',
    backHome: '選取的牌回到原位',
    backHomeNone: '預覽上還沒選牌',
    arrange: '配合圖片排列',
    arrangeHint: '照圖片的長寬比重新排 6 張牌，並把牌縮小到 48～70%。',
    resetPins: '重設配置',
    paperTitle: '紙的配色',
    paperHint: '兩張紙用不同的顏色，玩家不容易拿錯。',
    swapPaper: '對調 A、B 的紙',
    chooseLink: '留下哪一張的擺法？',
    chooseLinkDesc: 'A、B 的牌現在擺得不一樣，連動之後只剩一種擺法（原位也一起）。',
    chooseLinkPosition: '「只看位置」要兩張圖擺法相同。',
    keepSide: (side: string) => `用 ${side} 的位置`,
    finishTitle: '紙質與老化',
    finishHint: '兩張紙分開設定。紙質也會疊在地圖上（自己的圖也一樣）；老化連牌一起舊。',
    finishSide: '設定哪一張',
    finishSideOption: (side: string, era: string) => (era ? `${side}（${era}）` : side),
    texture: '紙質',
    sun: '日曬',
    sunHint: '四周曬成焦黃，整張偏暖。',
    stain: '污漬',
    stainHint: '幾圈水漬與小黃斑。',
    fold: '摺痕',
    reseed: '換一種',
    reseedHint: '污漬的位置、曬黃的邊換個樣子。',
    marksTitle: '跨時代的記號',
    marksHint:
      '一個時代在某個地點留下記號，到了另一個時代只剩痕跡。畫在那張牌的上方或下方，避開牌與圖的邊。',
    marksFrom: '記號留在哪個時代',
    marksFromOption: (from: string, to: string) => `${from} 留下，${to} 看到痕跡`,
    markRow: (i: number, a: string, b: string) => `地點 ${i}　${a || '—'}／${b || '—'}`,
    markKind: (i: number) => `地點 ${i} 的記號`,
    noteText: '便利貼的字',
    noteTextHint: '10 個字以內；痕跡那一邊看不到字。',
    noteAria: (i: number) => `地點 ${i} 的便利貼上的字`,
  },

  textures: {
    none: '原色',
    parchment: '羊皮紙',
    washi: '和紙',
    fine: '高級紙',
    noise: '老舊雜訊',
    grid: '方格紙',
  } satisfies Record<SheetTexture, string>,

  folds: {
    none: '無',
    half: '對折',
    cross: '十字折',
    curl: '捲過',
  } satisfies Record<SheetFold, string>,

  /** 跨時代的記號 → 痕跡（規格 F114；畫法本站自己設計，crossMarks.ts） */
  marks: {
    names: {
      none: '沒有',
      circle: '紅圈 → 擦痕',
      note: '便利貼 → 膠痕',
      rain: '雨漬 → 水痕',
      tape: '膠帶 → 泛黃',
      ink: '墨水 → 暈開',
      burn: '焦痕 → 碳化',
    } satisfies Record<MarkKind, string>,
    desc: {
      none: '這個地點不留記號。',
      circle: '用紅筆圈起來的地方；後來被擦掉，只剩灰灰的擦痕和一點紅。',
      note: '貼了一張寫字的便利貼；撕掉之後留下一條膠痕和淡淡的方框。',
      rain: '漏雨滴到的幾灘水；乾了之後變成一圈一圈的水痕。',
      tape: '歪歪貼著的透明膠帶；撕掉之後那一塊泛黃。',
      ink: '打翻的墨水和噴濺的點；過了很多年暈開成淡淡的一片。',
      burn: '被火烤焦的一塊；過了很多年變黑、裂開。',
    } satisfies Record<MarkKind, string>,
  },

  story: {
    lead: '導入、提示與結局寫進 GM 台本；導入與結局也會放進玩家的 HTML。',
    storyTitle: '導入與結局',
    gmTitle: '給 GM 的',
    intro: '導入',
    introHint: '開始時念給兩位 PL 聽。',
    ending: '解開之後',
    endingMode: '結局',
    endingShared: '兩人共用',
    endingSeparate: '各自的結局',
    endingFor: (side: string) => `${side} 的結局`,
    hint: '最直接的提示',
    hintHint: '卡住時的第 4 段提示；留白就自動寫起點在哪兩間。',
    notes: 'GM 備忘',
    notesHint: '只有 GM 台本看得到。',
    uvTitle: 'UV 隱形墨水',
    uvLead:
      '平常看不到、用 UV 燈照才浮現的一句話，每人一則。匯出「UV 版地圖」；玩家的 HTML 可以切換 UV 燈看，CCFOLIA 房間多一個「UV 燈」場景。',
    uvFor: (side: string) => `${side} 的隱形訊息`,
    uvHint: '80 字以內；留白就沒有。',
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
    uv: 'UV 燈',
    uvAria: '用 UV 燈照（預覽 UV 版）',
    tooltip: (side: string, room: string, digit: string, next: string) =>
      `${side}「${room}」　數字 ${digit}　下一個 → ${next}`,
  },

  /** 「故事」分頁的號碼鎖與演出（規格 F100～F102） */
  unlock: {
    title: '號碼鎖與演出',
    auto: '玩家的 HTML 有號碼鎖',
    autoHint:
      '關掉時，玩家的 HTML 只有地圖與提示，號碼由 GM 判斷。開著時，結局加密放進 HTML（每人只有自己那一段），輸入對的號碼才打開。',
    notSecret:
      '號碼鎖只是演出，不是保密：3～6 位數最多一百萬種組合，有心人一個一個試，很快就打得開。',
    effect: '開鎖的演出',
    effectHint: '號碼對了之後播放；玩家的系統設定了「減少動態」時，直接顯示最後的畫面。',
    preview: (side: string) => `看 ${side} 的演出`,
    previewShared: '看演出',
    previewTitle: '開鎖的演出（預覽）',
    previewLead: (side: string) => `${side} 開鎖時看到的畫面（實際的 HTML 用同一段程式）。`,
    replay: '再播一次',
    noEnding: '（結局還空著）',
  },

  effects: {
    names: {
      none: '不演出',
      envelope: '信封',
      phone: '電話',
      door: '門',
      fade: '暗轉',
      letter: '信',
    } satisfies Record<EffectKind, string>,
    desc: {
      none: '結局直接寫在頁面上。',
      envelope: '封口翻開，卡片從信封裡升上來。',
      phone: '電話響起、話筒被拿起來，再出現結局。',
      door: '兩扇門往外推開，門後亮起光。',
      fade: '畫面先全黑，一圈光從中間亮開。',
      letter: '三摺的信紙一摺一摺攤開。',
    } satisfies Record<EffectKind, string>,
  },

  /** 玩家的 HTML（規格 F100、3.13；HTML 裡的字） */
  player: {
    docTitle: (title: string, side: string) => `${title}　地圖 ${side}`,
    kicker: (code: string, side: string, era: string) =>
      `FILE ${code}　・　地圖 ${side}　・　${era}`,
    mapTitle: (side: string, era: string) => `你的地圖：${side}（${era}）`,
    mapAlt: (side: string, title: string, era: string) => `地圖 ${side}「${title}」（${era}）`,
    viewLabel: '地圖（可以放大、拖曳；放大時方向鍵移動）',
    zoomGroup: '地圖的大小',
    zoomIn: '放大',
    zoomOut: '縮小',
    zoomFit: '整張',
    zoomValue: '{0}%',
    readIdle: '看不清楚的牌點一下，內容會寫在這一列。',
    spot: (room: string, clue: string, digit: string, next: string) =>
      `「${room}」　${clue}　數字 ${digit}　下一個 → ${next}`,
    clue: {
      emblem: (v: string) => `紋章 ${v}`,
      trace: (v: string) => `痕跡「${v}」`,
      position: (v: string) => `位置 ${v}`,
    } satisfies Record<ClueKind, (v: string) => string>,
    introTitle: '開場',
    howTitle: '怎麼玩',
    loop: (loop: string) => `第 4 步之後${loop}：對方從第 1 步接著做。`,
    lockTitle: '號碼鎖',
    lockLabel: (n: number) => `輸入號碼（${n} 位數）`,
    lockButton: '開鎖',
    lockLength: (n: number) => `要 ${n} 位數字，再數一次。`,
    lockWrong: '鎖沒有開。兩個人再把湊到的數字對一遍。',
    lockNoCrypto: '這個瀏覽器不支援號碼鎖（Web Crypto），號碼請直接交給 GM。',
    lockChecking: '確認中…',
    lockOpened: '鎖打開了。',
    noLockTitle: '號碼',
    noLock: (n: number) => `這一份沒有號碼鎖。${n} 位數湊好之後，請 GM 判斷對不對、念結局。`,
    endingTitle: '結局',
    revealHead: '鎖打開了',
    close: '關閉',
    hintsTitle: '卡住的話',
    hintOpen: (k: number) => `看提示 ${k}`,
    uv: 'UV 燈',
    uvRead: (text: string) => `UV 燈下浮現的字：${text}`,
  },

  /** 解開之後的對照頁（規格 F108、3.15） */
  after: {
    docTitle: (title: string) => `${title}　兩個時代的對照`,
    kicker: (code: string, answer: string) => `FILE ${code}　・　號碼 ${answer}`,
    era: (_side: string, era: string) => era,
    modes: '看法',
    wipe: '滑桿對照',
    fade: '半透明疊合',
    side: '並排',
    rangeWipe: '分界線的位置（左邊 A、右邊 B）',
    rangeFade: 'B 疊上去的濃度',
    value: '{0}%',
    route: '標出路線（換成解答圖）',
    alt: (side: string, era: string) => `地圖 ${side}（${era}）`,
    endings: '兩個人的結局',
    endingFor: (side: string) => `${side} 的結局`,
    noEnding: '（沒有寫結局）',
  },

  /** 帶團進行（規格 F105） */
  live: {
    button: '帶團進行',
    title: '帶團進行',
    lead: '左邊是路線，點哪一步就看哪一步：誰該找到哪一間、念出什麼、接著說什麼；玩家答錯時用「診斷這一位」找原因。',
    blocked: '檢算還有錯誤，先處理完才能帶團。',
    route: '路線',
    answer: (a: string) => `號碼 ${a}`,
    open: '開場',
    end: '結束後',
    stepItem: (k: number, side: string, room: string) => `第 ${k} 位　${side}「${room}」`,
    stepHead: (k: number, n: number) => `第 ${k} 位（共 ${n} 位）`,
    openLead: '念開場給兩人聽，然後請起頭的人描述起點。',
    openSay: (side: string, room: string, word: string, clue: string) =>
      `等 ${side} 說出「${room}」的${word}「${clue}」——這一步還沒有數字。`,
    expect: (side: string, room: string, digit: string) =>
      `${side} 應該找到「${room}」，念出「${digit}」。`,
    thenSay: (side: string, room: string, word: string, clue: string) =>
      `接著 ${side} 會說：「${room}」的${word}是「${clue}」。`,
    lastStep: '這一位念完，號碼就湊齊了（沒有下一站）。',
    endLead: (unlock: boolean) =>
      unlock
        ? '兩人把號碼輸入自己的 HTML 就會看到結局；也可以由 GM 念。'
        : '玩家的 HTML 沒有號碼鎖：號碼對了，由 GM 念結局。',
    ending: '結局',
    endingFor: (side: string) => `${side} 的結局`,
    noIntro: '（沒有寫導入）',
    noEnding: '（沒有寫結局）',
    copy: '複製',
    copied: '已複製。',
    copyFailed: '無法複製，請自己選取文字。',
    hintsTitle: '卡住時（一段一段打開）',
    hintN: (k: number) => `提示 ${k}`,
    notes: 'GM 備忘',
    compare: '兩圖比較',
    prev: '上一步',
    next: '下一步',
    toEnd: '到結束後',
    restart: '回到開場',
    close: '回到編輯',
  },

  /** 帶團進行的診斷（規格 F106、3.12） */
  diag: {
    title: '診斷這一位',
    lead: '玩家卡在這一位時，照他們說的選好念的人、房間與數字，下面會指出可能錯在哪裡；「給玩家的話」可以直接複製給玩家。',
    reader: '念的人',
    room: '找到的房間',
    digit: '念的數字',
    none: '（沒說）',
    roomOption: (room: string, clue: string) => `${room}（${clue}）`,
    result: {
      empty: '填入玩家說的房間或數字。',
      reader: (want: string) => `念的人反了：這一位由 ${want} 念。`,
      room: (room: string) => `房間不對：這一位的牌是「${room}」。`,
      otherMap:
        '念的是對方圖上同一個位置那張牌的數字：可能看到了對方的圖，或把對方說的數字當成自己的。',
      digit: (digit: string) => `數字不對：這一位是「${digit}」。`,
      digitOnly: '只聽到數字（對的）。還不知道是哪一間，可以問一下。',
      roomOnly: '只聽到房間（對的）。數字還沒念，或沒聽清楚。',
      ok: '這一位完全正確。',
    },
    answerLine: (side: string, room: string, digit: string) => `正解：${side}「${room}」→ ${digit}`,
    say: '給玩家的話',
    tipNext: (side: string, room: string, word: string, clue: string) =>
      `${side} 對了！下一站是你圖上的「${room}」，請把它的${word}「${clue}」告訴對方。`,
    tipLast: (unlock: boolean) =>
      unlock
        ? '湊到的號碼就是答案。打開自己的 HTML，在號碼鎖輸入看看會發生什麼事。'
        : '湊到的號碼就是答案，結局由 GM 來說。',
    tipRetry: (side: string, word: string, clue: string) =>
      `${side}：再找一次。對方說的${word}是「${clue}」，你的圖上只有一張牌對得上。`,
  },

  /** 工具裡的兩圖比較（規格 F107） */
  compare: {
    button: '兩圖比較',
    title: '兩圖比較',
    lead: '兩個時代的地圖疊在一起看（預覽用；匯出的「對照頁」可以給玩家）。',
    mode: '看法',
    wipe: '滑桿對照',
    fade: '半透明疊合',
    side: '並排',
    rangeWipe: '分界線（左邊 A、右邊 B）',
    rangeFade: 'B 的濃度',
    route: '標出路線',
    loading: '畫地圖中…',
  },

  /** 匯出區下面：在新視窗打開玩家的 HTML 與對照頁 */
  openHtml: {
    title: '在新視窗試看',
    player: (side: string) => `玩家 ${side} 的 HTML`,
    after: '對照頁',
    popupBlocked: '瀏覽器擋下了新視窗，請允許這個網站開彈出視窗。',
    failed: '產生 HTML 失敗：',
  },

  trial: {
    button: '試玩',
    title: '試玩',
    lead: '你一個人輪流扮演 A 和 B，照路線點牌，確認這一題解得開。',
    blocked: '檢算還有錯誤，先處理完才能試玩。',
    startTitle: '起頭',
    stepTitle: (k: number, n: number) => `第 ${k} 位（共 ${n} 位）`,
    you: (side: string, era: string) => `你現在是 ${side}（${era}）`,
    startLabel: '要描述的起點',
    startDo: '起點只要描述、不念數字。點一下它的牌就好。',
    stepLabel: '對方剛剛說的',
    stepDo: '你的圖上哪一張牌對得上？點它。',
    collected: '目前湊到',
    wrong: '這張牌對不上，換一張試試。',
    sayStart: (other: string, room: string, word: string, clue: string) =>
      `你對 ${other} 說：「${room}」那間的${word}是「${clue}」。`,
    sayStep: (digit: string, other: string, room: string, word: string, clue: string) =>
      `念出「${digit}」。接著你對 ${other} 說：「${room}」那間的${word}是「${clue}」。`,
    sayLast: (digit: string, n: number) => `念出「${digit}」，${n} 位都湊齊了。`,
    reveal: '顯示正確的牌',
    revealed: (room: string) => `是「${room}」這張。`,
    pass: (other: string) => `交給 ${other}`,
    finish: '看湊到的號碼',
    doneTitle: '號碼湊齊了',
    doneCode: '兩人湊出來的號碼',
    doneMatch: '跟答案一樣。',
    doneEnding: '結局',
    doneNoEnding: '（沒有寫結局，由 GM 描述）',
    again: '從頭再玩',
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
    bundleDesc:
      'A、B 的地圖與 HTML、兩張解答圖、GM 台本、對照頁放成一個 ZIP（A／B 資料夾分開）。GM 專用。',
    players: '給玩家（ZIP）',
    playersDesc:
      'A、B 各一包：自己的地圖 PNG＋HTML（可以放大、點牌看內容、看提示、輸入號碼開鎖）。號碼鎖只是演出，不是保密。',
    script: 'GM 台本（TXT）',
    scriptDesc: '純文字的 GM 台本（和下面「GM 台本」區塊下載的相同）。GM 專用。',
    after: '對照頁（HTML）',
    afterDesc: '解開之後給兩人一起看：兩個時代疊在一起或並排，可以標出路線，附兩人的結局。',
    uv: 'UV 版地圖（PNG）',
    uvDesc:
      '用 UV 燈照的樣子：整張暗下來，隱形訊息浮現，跨時代的記號淡淡發光。有隱形訊息的那幾張。',
    uvNone: '兩張都沒有隱形訊息（在「故事」分頁寫）。',
    rooms: 'CCFOLIA 房間（ZIP）',
    roomsDesc:
      'A、B 各一個房間 ZIP，只有那一位的地圖、開場、怎麼玩與提示（有隱形訊息時多一個「UV 燈」場景）。GM 在 CCFOLIA 開兩個房間，各讀一個。',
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
        'A 資料夾 → 給 A 的玩家（地圖 PNG 與 HTML）',
        'B 資料夾 → 給 B 的玩家（地圖 PNG 與 HTML）',
        'GM 資料夾 → 解答圖、台本、解開之後的對照頁，留在 GM 手上',
        '　　UV地圖 → 用 UV 燈照的樣子（有隱形訊息的那幾張）',
        '　　CCFOLIA房間A／B → 在 CCFOLIA 各開一個房間讀進去，A、B 不要放在同一個房間',
        '',
        'HTML 用瀏覽器打開就能玩，不用連網。',
        '號碼鎖只是演出，不是保密：位數不多，一個一個試就打得開。',
        '',
      ].join('\n'),
    playerHtml: (side: string, code: string) => `地圖${side}_${code}.html`,
    playerZip: (side: string, code: string) => `玩家${side}_${code}.zip`,
    playersBatch: (code: string) => `雙時代地圖謎題_玩家_${code}`,
    after: (code: string) => `對照頁_${code}.html`,
    uvSheet: (side: string, code: string) => `UV地圖${side}_${code}.png`,
    uvBatch: (code: string) => `雙時代地圖謎題_UV_${code}`,
    room: (side: string, code: string) => `CCFOLIA房間${side}_${code}.zip`,
    roomsBatch: (code: string) => `雙時代地圖謎題_CCFOLIA_${code}`,
    dirA: 'A',
    dirB: 'B',
    dirGm: 'GM',
  },
  progress: {
    sheet: (side: string) => `畫地圖 ${side}`,
    answer: (side: string) => `畫解答圖 ${side}`,
    zip: '打包 ZIP',
    html: (side: string) => `做玩家 ${side} 的 HTML`,
    after: '做對照頁',
    uv: (side: string) => `畫 UV 版 ${side}`,
    room: (side: string) => `做 CCFOLIA 房間 ${side}`,
  },

  /** CCFOLIA 每人一個房間（規格 F116、3.19） */
  room: {
    scenes: { map: '地圖', uv: 'UV 燈' },
    notes: {
      intro: '開場',
      how: '怎麼玩',
      hint: (k: number) => `卡住的話 ${k}`,
    },
    noIntro: (title: string, era: string) =>
      `「${title}」。你拿到的是 ${era} 的地圖；另一位玩家拿的是同一個地方、另一個時代的地圖。`,
    board: {
      side: (side: string) => `地圖 ${side}`,
      own: '這是你的地圖，只有你看得到；對方的地圖在另一個房間。',
      talk: (n: number) => `兩個人只能用說的交換線索，一起湊出 ${n} 位數的號碼。`,
      notes: '開場、怎麼玩、卡住時的提示都在「劇本文字」（シナリオテキスト）裡。',
      uv: '場景「UV 燈」：GM 切換過去時，看得到平常看不見的字。',
      done: '號碼湊齊了就告訴 GM。',
      foot: '雙時代地圖謎題',
    },
    checkFailed: 'CCFOLIA 房間 ZIP 的自我檢查沒有通過，請回報這個問題。',
  },

  script: {
    title: 'GM 台本',
    lead: '答案與路線一覽、開場、每一步誰說什麼、卡住時的提示、結束後。純文字，只給 GM。',
    download: '下載 TXT',
    copy: '複製',
    copied: '已複製 GM 台本。',
    copyFailed: '無法複製，請改用下載。',
    downloaded: (name: string) => `已下載 ${name}`,
    preview: 'GM 台本的內容',
    previewBlocked: '檢算還有錯誤，這份台本還不能用（修好之後會出現在這裡）。',
    head: '雙時代地圖謎題　GM 台本（只給 GM）',
    file: (code: string) => `FILE ${code}`,
    facts: {
      answer: (code: string, n: number) => `答案：${code}（${n} 位）`,
      title: (t: string) => `題目：${t}`,
      eras: (a: string, b: string) => `A：${a}　／　B：${b}`,
      clue: (c: string) => `線索：${c}`,
      starter: (side: string) => `起頭的人：${side}`,
      hand: (code: string) =>
        `發給玩家：地圖 A 給 A、地圖 B 給 B（兩張的 FILE 都是 ${code}，各自不給對方看）`,
    },
    notesTitle: '【GM 備忘】',
    tableTitle: '【一覽：六組地點與路線】',
    tableRow: (i: number, a: string, b: string, clue: string, route: string) =>
      `地點 ${i}｜A ${a}｜B ${b}｜${clue}｜${route}`,
    tableRoute: (k: number, side: string, digit: string) => `第 ${k} 位：${side} 念 ${digit}`,
    tableOff: '不在路線上',
    clueBoth: (a: string, b: string) => `${a} ↔ ${b}`,
    openTitle: '【開場】',
    noIntro: '（沒有寫導入，由 GM 自己開場）',
    stepsTitle: '【每一步】',
    say: (side: string, room: string, word: string, clue: string) =>
      `${side} 說：「${room}」的${word}是「${clue}」。`,
    stepStart: '起頭',
    stepLabel: (k: number) => `第 ${k} 位`,
    find: (side: string, room: string, digit: string) => `${side} 找到「${room}」→ 念「${digit}」`,
    thenNext: (room: string, say: string) => `　　下一個是「${room}」，${say}`,
    done: '　　湊齊了。',
    stuckTitle: '【卡住時】',
    stuckExtra: '也可以請兩人把目前湊到的數字念一遍，看看是不是輪錯人念了。',
    endTitle: '【結束後】',
    noEnding: '（沒有寫結局，由 GM 描述）',
    none: '（無）',
  },

  examples: {
    button: '範例與新題目',
    hint: '4 個範例（含開鎖演出）或從空白開始。',
    title: '範例與新題目',
    lead: '套用會取代目前的題目（可以復原）。範例的故事、房間名與痕跡都是本站自己寫的。',
    confirm: '套用會取代目前的題目，可以用「復原」回來。',
    blank: '空白題目',
    blankDesc: '答案、房間名都是空的，用內建的洋樓。',
    tagClue: (clue: string, n: number) => `${clue}・${n} 位數`,
    tagEffect: (name: string) => `開鎖演出：${name}`,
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
      n === 2 ? 'A、B 各用一張圖。' : '圖放好了；牌的位置不對的話，在預覽上拖過去。',
    addedSide: (side: string) => `已換上 ${side} 的圖。`,
    failed: '圖片無法讀取',
    failedNames: (names: readonly string[]) => `讀不了：${names.join('、')}`,
    tooMany: (n: number, used: number) =>
      used === 1 ? `選了 ${n} 張，只用第一張。` : `選了 ${n} 張，只用前兩張。`,
    rejected: '只收 PNG、JPEG、WebP 的圖片。',
    notSaved: '圖片存不進這個瀏覽器（重新整理後會不見），請另外存成專案檔。',
    missing: '有圖片在這個瀏覽器找不到（可能被清除了），請重新放一次。',
    dropHint: '放開即可換上地圖（1 張共用、2 張各用一張）',
  },

  /** 室內平面圖產生器送來的圖（規格 F117） */
  handoff: {
    title: '讀入室內平面圖產生器的圖？',
    desc: (name: string, pair: boolean) =>
      `${pair ? `「${name}」的事件後當地圖 A、事件前當地圖 B` : `「${name}」當 A、B 共用的地圖`}。目前的圖會換掉（可以復原）。`,
    descRooms: (name: string, pair: boolean, rooms: number, used: number) =>
      `${pair ? `「${name}」的事件後當地圖 A、事件前當地圖 B` : `「${name}」當 A、B 共用的地圖`}。圖上有 ${rooms} 間房間的位置${
        rooms > used ? `，照牌擺的話用面積大的 ${used} 間` : ''
      }：房間名寫進 A、B 兩邊，地點牌擺在房間的中間。目前的圖、房間名與牌的位置會換掉（可以復原）。`,
    imageOnly: '只換圖',
    withRooms: (n: number) => `換圖並照 ${n} 間房間擺牌`,
    load: '讀入',
    loaded: (pair: boolean) => (pair ? '已換上事件前後的兩張圖。' : '已換上平面圖。'),
    placed: (n: number, swapped: boolean) =>
      `${n} 張牌擺在房間上${swapped ? '（大房間擠在一起的地方換成了旁邊的房間）' : ''}，房間名 A、B 先寫一樣的，之後改成兩個時代各自的用途。`,
    crowded: (list: string) => `地點 ${list} 的牌疊在一起，請在預覽上拖開。`,
    waiting: '正在接收室內平面圖產生器的圖…',
    failedTitle: '室內平面圖產生器沒有送出圖',
    timeoutTitle: '等不到室內平面圖產生器的圖',
    retry: '回到室內平面圖產生器再按一次「送到雙時代地圖謎題」，或下載 PNG 之後放進「地圖」分頁。',
  },

  toast: {
    homesSet: '原位更新了（兩張圖、6 張牌）。',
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
