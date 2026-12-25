/** 地圖演出產生器的介面文字（說明、例子都是本站自己寫的） */
import type {
  BgMode,
  Border,
  CanvasPreset,
  CreditPos,
  CreditSize,
  EdgeFx,
  LayerId,
  Order,
  PhaseId,
  RedactMode,
} from '@/core/imagefx';
import type {
  FrameKind,
  MaskCorner,
  RedactStyle,
  RevealFx,
  RouteShape,
  RouteStyle,
  ZoomStyle,
} from './model';

const KINDS = { zoom: '區域放大', route: '路線・地點', redact: '房間遮罩' } satisfies Record<
  FrameKind,
  string
>;

export const S = {
  /* 分頁 */
  tabs: { image: '地圖', frames: '演出框', timing: '時間軸', walk: '進階 3D' },
  tabsLabel: '設定分類',

  /* 地圖 */
  sectionImage: '地圖',
  dropArea: '地圖載入區',
  drop: '把地圖或平面圖拖到這裡',
  dropHint: '換一張地圖會從頭開始：演出框和出處都會清掉（按復原可以拿回來）',
  choose: '選擇圖片',
  change: '更換地圖',
  current: '目前的地圖：',
  imageSize: (w: number, h: number) => `${w} × ${h} px`,
  removeImage: '拿掉地圖',
  sample: '範例地圖',
  demo: '示範演出',
  sampleHint: '「示範演出」會放一張範例平面圖，再加上幾個路線、遮罩與放大框。',
  sampleName: '範例：霧澤療養院一樓',
  sampleFailed: '範例地圖畫不出來，請改放自己的圖片。',
  demoCredit: '霧澤療養院　一樓平面圖（範例）',
  pastedName: '貼上的圖片',
  privacy: '地圖只在你的瀏覽器裡處理，不會上傳到任何地方。',

  /* 畫面 */
  sectionCanvas: '畫面',
  canvas: '畫面大小',
  presets: {
    '1920x1080': '1920 × 1080',
    '1080x1920': '1080 × 1920',
    '1200x900': '1200 × 900',
    original: '原圖大小',
  } satisfies Record<CanvasPreset, string>,
  presetHints: {
    '1920x1080': '橫的 16:9，做成說明影片時用。',
    '1080x1920': '直的 9:16，給手機直著看的短影片。',
    '1200x900': '4:3，放進投影片或團報剛好。',
    original: '和地圖一樣大，要直接放進 CCFOLIA 當前景或面板時用。',
  } satisfies Record<CanvasPreset, string>,
  outputSize: (w: number, h: number) => `輸出 ${w} × ${h} px`,
  originalHint: '地圖的長邊超過 4096 px 時等比縮小。',
  bgMode: '背景',
  bgModes: { blur: '模糊', transparent: '透明', solid: '單色' } satisfies Record<BgMode, string>,
  bgHint: {
    blur: '把地圖本身放大、模糊、壓暗，墊在後面。',
    transparent: '地圖以外都是透明的（影片會是透明的 WebM）。',
    solid: '一個顏色的背景；X 用 MP4 透明的地方也用這個顏色補。',
  } satisfies Record<BgMode, string>,
  blur: '模糊半徑',
  brightness: '背景亮度',
  bgColor: '背景顏色',

  /* 地圖的擺放 */
  sectionShot: '地圖的擺放',
  scale: '地圖大小',
  scaleHint: '地圖佔畫面的比例；越小，四周空出來的越多。',
  radius: '圓角',
  shadow: '陰影',
  spotlight: '聚光',
  spotlightHint: '區域放大彈出來時，其他地方變暗的程度。',

  /* 出處 */
  sectionCredit: '出處',
  creditText: '出處文字',
  creditPlaceholder: '例：《霧澤町事件簿》附錄地圖',
  creditPos: '位置',
  creditPositions: {
    below: '地圖下方',
    bottom: '畫面底部',
    badge: '地圖右下角',
  } satisfies Record<CreditPos, string>,
  creditPosHints: {
    below: '貼在地圖下緣，靠右。',
    bottom: '整個畫面的最下面，置中。',
    badge: '放進地圖右下角的深色小標籤。',
  } satisfies Record<CreditPos, string>,
  creditSize: '大小',
  creditSizes: { sm: '小', md: '中', lg: '大' } satisfies Record<CreditSize, string>,

  /* 演出框 */
  kinds: KINDS,
  kindHints: {
    zoom: '圈一個房間或區塊，讓它像卡片一樣浮起來放大',
    route: '移動路線、腳印、目的地圖釘、準星或危險區',
    redact: '把還沒探索的房間蓋起來，演出時再揭開',
  } satisfies Record<FrameKind, string>,
  toolLabel: '拖曳畫出',
  toolHint: '在地圖上拖曳畫出框；按住 Shift 可以疊在已有的框上再畫一個。',
  guides: '編輯輔助線',
  sectionDefaults: '新畫的框',
  defaultsHint: (kind: string) =>
    `接下來畫的「${kind}」會用這些設定；畫好之後可以在下面的清單個別調整。`,
  sectionFrames: (n: number) => `演出框（${n} 個）`,
  listLabel: '演出框',
  framesEmpty: '還沒有演出框：在預覽上拖曳畫一個，或用「點選建立路線」。',
  framesNeedImage: '先放一張地圖，才能畫演出框。',
  frameName: (kind: FrameKind, i: number) => `${KINDS[kind]} ${i}`,
  moveUp: '上移',
  moveDown: '下移',
  duplicate: '複製',
  remove: '刪除',
  clearAll: '全部刪除',
  clearAllTitle: '刪除所有演出框？',
  clearAllDesc: '清單裡的框全部刪掉（可以復原）。',
  frameLimit: (n: number) => `演出框最多 ${n} 個。`,
  followNote: '路線、遮罩和區域放大重疊的部分，會一起畫進彈出的卡片裡、跟著放大。',
  orderNote: '依序播放時，路線・地點與會動的遮罩照清單由上往下一個接一個。',
  privacyNote:
    '不想被玩家看到的房間，請用濃度 100% 的黑暗或禁止進入，而且設成「一直蓋著」：淡的遮罩、迷霧、馬賽克可能看得出底下的字，揭開與蓋上的過程中也會露出來。房間遮罩 ZIP 裡附了原本的地圖，給玩家之前先逐張看過。',

  /* 區域放大 */
  zoomScale: '倍率',
  zoomStyle: '框的樣式',
  zoomStyles: {
    plain: '白框',
    oldmap: '古地圖',
    tactical: '戰術面板',
    shadow: '只有陰影',
  } satisfies Record<ZoomStyle, string>,
  zoomStyleHints: {
    plain: '白色的邊、細細的深色內線，右上角一枚指北的小圓章。',
    oldmap: '毛邊的舊紙，裡面的地圖稍微泛黃。',
    tactical: '綠色發光的切角框，底下有一層網格。',
    shadow: '沒有框，只靠影子浮起來。',
  } satisfies Record<ZoomStyle, string>,
  border: '邊框粗細',
  borders: { 2: '細', 4: '標準', 6: '粗' } satisfies Record<Border, string>,
  borderAria: (b: number) => `${b} px`,

  /* 路線・地點 */
  routeStyle: '種類',
  routeGroups: { path: '路線', spot: '地點' },
  routeStyles: {
    dashed: '移動路線',
    footprints: '腳印',
    neon: '霓虹路線',
    march: '行軍箭頭',
    pin: '目的地圖釘',
    target: '鎖定準星',
    danger: '危險區',
  } satisfies Record<RouteStyle, string>,
  routeStyleHints: {
    dashed: '紅色的虛線一路畫過去，前端帶著箭頭。',
    footprints: '左右交替的腳印，一步一步走過去。',
    neon: '青色發光的線，前端有一顆亮點。',
    march: '金色的粗實線加大箭頭，像作戰圖上的推進方向。',
    pin: '紅色圖釘落在框的中央，周圍擴散出聲納般的圈。',
    target: '四角的括號轉著收攏，鎖定時從琥珀色變紅。',
    danger: '紅框沿著邊畫出來，再用斜線把整塊塗滿。',
  } satisfies Record<RouteStyle, string>,
  routeShape: '路線的形狀',
  routeShapes: {
    right: '直線：左 → 右',
    left: '直線：右 → 左',
    down: '直線：上 → 下',
    up: '直線：下 → 上',
    hv: 'L 字：先橫後直',
    vh: 'L 字：先直後橫',
    z: 'Z 字（曲柄）',
  } satisfies Record<RouteShape, string>,
  routeShapeHint:
    '直線照選的方向走框的中線；L 字與 Z 字從拖曳開始的那一角出發、走到對角（從右下往左上拖，就從右下出發）。',
  pointShape: '點選建立',
  pointShapeHint: (n: number) =>
    `照點的順序走過 ${n} 個點；在預覽上拖曳框可以整條移動、拉控點等比縮放。`,
  routeLabel: '標籤',
  routeLabelPlaceholder: '例：0:10 潛入、發現血跡',
  routeLabelHint: '路線寫在起點旁邊，地點寫在圖釘上方或準星下方。',
  pointStart: '點選建立路線',
  pointEdit: '編輯選取路線的點',
  pointEditThis: '編輯這條路線的點',
  pointFinish: '確定',
  pointBack: '退回上一點',
  pointCancel: '取消',
  pointDone: '結束編輯',
  pointDelete: '刪除這個點',
  pointCreateHint:
    '依序點出經過的地方（同一個位置可以再點一次，做 U 字或往返）；Enter 確定、Backspace 退回上一點、Esc 取消。',
  pointEditHint:
    '拖曳圓點移動；點一下選取後按 Delete 刪掉（至少留兩個）；在線上按兩下加一個點；Enter、Esc 或「結束編輯」結束。',
  pointCount: (n: number) => `已點 ${n} 個`,
  pointBar: '點選路線',
  pointLayer: '點選路線的編輯層',
  pointHandle: (i: number) => `第 ${i} 個點`,
  routeToolHint:
    '要繞路、折返或走 U 字時，按「點選建立路線」一點一點點出來；其他形狀與地點直接在地圖上拖一個框。',

  /* 房間遮罩 */
  redactStyle: '樣式',
  redactStyles: {
    dark: '黑暗',
    keepout: '禁止進入',
    fog: '戰爭迷霧',
    mosaic: '馬賽克',
  } satisfies Record<RedactStyle, string>,
  redactStyleHints: {
    dark: '整間塗黑，中間寫一個大大的「？」和房名。',
    keepout: '琥珀色的斜線帶，像拉起了封鎖線。',
    fog: '毛玻璃般的霧，隱約看得到輪廓。',
    mosaic: '打上馬賽克（粒大小以輸出畫面的像素計）。',
  } satisfies Record<RedactStyle, string>,
  redactMode: '動作',
  redactModes: {
    reveal: '揭開',
    static: '一直蓋著',
    conceal: '蓋上',
  } satisfies Record<RedactMode, string>,
  redactModeHints: {
    reveal: '先遮住；輪到這個框時遮罩消失，底下的房間顯示出來。',
    static: '不跟著時間軸動，影片從頭到尾都看不到裡面，也不佔動作的秒數。',
    conceal: '和揭開相反：先看得到，輪到它時才被遮住，可以用在門被鎖上、通道被堵住之類的轉折。',
  } satisfies Record<RedactMode, string>,
  revealFx: '揭開的效果',
  revealFxs: {
    fade: '淡出',
    h: '由左往右掃描',
    v: '由上往下掃描',
  } satisfies Record<RevealFx, string>,
  revealFxHint: '蓋上時反過來：淡入，或從同一側開始掃過去蓋住。',
  roomName: '房名',
  roomNamePlaceholder: '例：地下儲藏室、上鎖中',
  roomNameHint: '黑暗寫在「？」下面，其他樣式寫在中間的小牌子上；房間遮罩 ZIP 的檔名也會用它。',
  /* L 形的房間遮罩（2026-10-29，F86） */
  maskShape: '形狀',
  maskShapes: {
    rect: '長方形',
    nw: 'L 形（缺左上角）',
    ne: 'L 形（缺右上角）',
    se: 'L 形（缺右下角）',
    sw: 'L 形（缺左下角）',
  } satisfies Record<'rect' | MaskCorner, string>,
  maskShapeHint:
    'L 形＝外框缺一個角（平面圖產生器送來的 L 形房間就是這樣）；拖外框的控點改大小時缺角照比例跟著。「？」與房名放在最大的那一塊。',
  maskCutW: '缺角的寬',
  maskCutH: '缺角的深',
  maskL: 'L 形',
  /* 曲線的房間遮罩（2026-11-05，F89） */
  maskCurve: '曲線',
  maskShapeCurve: '曲線（平面圖送來的外形）',
  maskCurveHint:
    '平面圖產生器送來的曲線的房間（圓、圓頂、船體…）：遮罩只蓋在外形裡；拖外框的控點改大小時外形照比例跟著。改成長方形或 L 形之後回不來（可以復原）。',
  density: '濃度',
  densityHint: '遮罩的深淺、迷霧的濃淡。',
  grain: '粒大小',
  grainHint: '馬賽克一格的大小（以輸出畫面的像素計）。',
  edge: '邊界演出',
  edges: { glow: '金光', scan: '掃描線', none: '不加' } satisfies Record<EdgeFx, string>,
  edgeHint:
    '掃描揭開或蓋上時，移動中的那條邊要不要加效果；動作結束就消失。改這裡時預覽會停在動作的一半。',
  glow: '發光強度',

  /* 時間軸 */
  sectionTiming: '時間軸',
  phases: { intro: '開場', popup: '彈出', action: '動作', outro: '結尾' } satisfies Record<
    PhaseId,
    string
  >,
  phaseFields: {
    intro: '開場',
    popup: '彈出',
    action: '動作',
    outro: '結尾',
  } satisfies Record<PhaseId, string>,
  phaseHints: {
    intro: '一開始停住不動的時間。',
    popup: '區域放大一起彈出、四周變暗。',
    action: '每條路線畫完、每個遮罩揭開或蓋上要花的時間。',
    outro: '全部演完之後停留的時間。',
  } satisfies Record<PhaseId, string>,
  order: '多個框的順序',
  orders: { sequential: '依序', simultaneous: '同時' } satisfies Record<Order, string>,
  orderHints: {
    sequential: '照清單一個接一個（每個佔「動作」的秒數）。',
    simultaneous: '全部一起動。',
  } satisfies Record<Order, string>,
  fps: 'APNG 的影格率',
  fpsHint: '15 fps 檔案最小；30、60 fps 比較順。影片的影格率在匯出區選。',
  apngFpsHint: '在「時間軸」分頁設定（15 fps 檔案最小）。',
  total: (sec: number) => `總長 ${sec.toFixed(2)} 秒`,
  actionMarker: (name: string) => `${name} 開始`,

  /* 預覽 */
  stageLabel: '預覽畫面',
  editorLabel: '演出框編輯',
  frameAria: (n: number, name: string) => `第 ${n} 個框：${name}`,
  emptyTitle: '放一張地圖開始',
  emptyDesc: '選檔、拖到視窗裡，或直接貼上地圖、平面圖。',
  toEnd: '完成的樣子',
  toEndHint: '跳到結尾（全部演完的畫面）',
  cameraPreviewing: '運鏡確認中',
  cameraBack: '回到編輯',
  cameraBackHint: '回到編輯（Esc）',

  /* 編輯區（不影響輸出） */
  viewBar: '編輯區',
  viewZoom: '倍率',
  viewZoomOption: (z: number) => `${Math.round(z * 100)}%`,
  viewZoomOut: '縮小',
  viewZoomIn: '放大',
  viewFit: '全圖',
  viewSelected: '到選取的框',
  viewRegion: '框選放大',
  viewHand: '手形',
  viewExpand: '放大編輯區',
  viewHint: '按住 Ctrl 轉滾輪拉近拉遠，按住滾輪拖曳換位置；只影響編輯時看到的畫面。',
  copy: '複製圖片',
  copied: '已複製完成圖',
  copyUnsupported: '這個瀏覽器不能複製圖片，請改用匯出 PNG。',
  copyFailed: '複製失敗',
  windowDrop: '放開換上地圖',
  windowDropHint: '只用第一張圖片',
  missingImage: '上次的地圖讀不到了（可能已從這個瀏覽器清除），請重新選擇。',

  /* 載入 */
  notImage: (name: string) => `「${name}」不是圖片`,
  onlyFirst: (names: string) => `只用第一張圖片，「${names}」沒有用到`,
  readError: (name: string) => `讀不到「${name}」`,
  decodeError: (name: string) => `「${name}」無法顯示（檔案可能損壞）`,
  imageFailed: '沒有換地圖',
  imageApplied: (name: string) => `已換上「${name}」`,
  imageNotSaved: '瀏覽器空間不足或無法存檔：地圖這次可以用，但重新整理之後就不見了。',
  saveFailed: '自動儲存失敗：瀏覽器空間不足或無法存檔，重新整理後可能會遺失修改。',

  /* 室內平面圖產生器送來的圖（2026-10-29，F84；共用的 core/handoff） */
  handoff: {
    replaceTitle: '要用平面圖產生器送來的圖取代目前的地圖嗎？',
    loadTitle: '要讀入平面圖產生器送來的圖嗎？',
    desc: (name: string, hasImage: boolean) =>
      hasImage
        ? `「${name}」會換掉目前的地圖，演出框與出處會清空（可以用「復原」拿回來）。取消的話送來的圖就丟掉。`
        : `「${name}」會放進地圖。取消的話送來的圖就丟掉。`,
    replace: '取代',
    load: '讀入',
    loaded: (name: string) => `已讀入平面圖產生器送來的「${name}」`,
    /* 平面圖帶來房間的範圍時（2026-10-29，F85） */
    descRooms: (
      name: string,
      hasImage: boolean,
      rooms: number,
      made: number,
      limit: number,
      hasGm: boolean,
    ) =>
      `${
        hasImage
          ? `「${name}」會換掉目前的地圖，演出框與出處會清空（可以用「復原」拿回來）。`
          : `「${name}」會放進地圖。`
      }平面圖帶來 ${rooms} 間房間的範圍與名字，可以一起做成房間遮罩（用「新畫的框的預設」${
        hasGm ? '；GM 專用的房間設成一直蓋著、不寫房名' : ''
      }）${made < rooms ? `；演出框最多 ${limit} 個，只做前 ${made} 間` : ''}。取消的話送來的圖就丟掉。`,
    withRooms: (hasImage: boolean, n: number) =>
      hasImage ? `取代並建立 ${n} 個房間遮罩` : `讀入並建立 ${n} 個房間遮罩`,
    imageOnly: (hasImage: boolean) => (hasImage ? '只取代地圖' : '只讀入圖'),
    madeMasks: (n: number) => `照平面圖的房間範圍與名字建立了 ${n} 個房間遮罩。`,
    grid: (px: number) => `房間遮罩 ZIP 的「1 格幾 px」改成 ${px} px（和平面圖的格子對齊）。`,
    /* 平面圖產生器先開這個分頁、圖晚一點才送到（2026-10-29 主控追加） */
    waiting: '正在接收平面圖產生器送來的圖…',
    timeoutTitle: '沒有收到平面圖送來的圖',
    failedTitle: '平面圖產生器沒能把圖送過來',
    retry: '請回平面圖再送一次，或在平面圖「下載 PNG」之後在這裡讀入。',
    /* 世界地圖產生器送來的圖（2026-11-05，world-map F55；沒有房間的範圍與格子） */
    world: {
      replaceTitle: '要用世界地圖產生器送來的圖取代目前的地圖嗎？',
      loadTitle: '要讀入世界地圖產生器送來的圖嗎？',
      loaded: (name: string) => `已讀入世界地圖產生器送來的「${name}」`,
      waiting: '正在接收世界地圖產生器送來的圖…',
      timeoutTitle: '沒有收到世界地圖送來的圖',
      failedTitle: '世界地圖產生器沒能把圖送過來',
      retry: '請回世界地圖再送一次，或在世界地圖「下載 PNG」之後在這裡讀入。',
    },
    /* 圖塊地圖編輯器送來的圖（2026-11-05，tile-map F61；沒有房間的範圍，有格子） */
    tile: {
      replaceTitle: '要用圖塊地圖編輯器送來的圖取代目前的地圖嗎？',
      loadTitle: '要讀入圖塊地圖編輯器送來的圖嗎？',
      loaded: (name: string) => `已讀入圖塊地圖編輯器送來的「${name}」`,
      grid: (px: number) => `房間遮罩 ZIP 的「1 格幾 px」改成 ${px} px（和圖塊地圖的格子對齊）。`,
      waiting: '正在接收圖塊地圖編輯器送來的圖…',
      timeoutTitle: '沒有收到圖塊地圖編輯器送來的圖',
      failedTitle: '圖塊地圖編輯器沒能把圖送過來',
      retry: '請回圖塊地圖編輯器再送一次，或在那裡匯出 PNG 之後在這裡讀入。',
    },
    /* 其他畫地圖的工具（2026-12-25，共用的「送到跑團工具」；有格子，沒有房間的範圍） */
    other: (tool: string) => ({
      replaceTitle: `要用${tool}送來的圖取代目前的地圖嗎？`,
      loadTitle: `要讀入${tool}送來的圖嗎？`,
      loaded: (name: string) => `已讀入${tool}送來的「${name}」`,
      grid: (px: number) => `房間遮罩 ZIP 的「1 格幾 px」改成 ${px} px（和地圖的格子對齊）。`,
      waiting: `正在接收${tool}送來的圖…`,
      timeoutTitle: `沒有收到${tool}送來的圖`,
      failedTitle: `${tool}沒能把圖送過來`,
      retry: `請回${tool}再送一次，或在那裡存成 PNG 之後在這裡讀入。`,
    }),
  },

  /* 匯出 */
  formats: {
    png: 'PNG',
    apng: 'APNG',
    mp4: 'MP4',
    webm: 'WebM（透明）',
    xmp4: 'X 用 MP4',
    rooms: '房間遮罩 ZIP',
    steps: '逐步公開 ZIP',
    layers: '圖層 ZIP',
    sequence: '連番 PNG ZIP',
  },
  formatDesc: {
    png: '演完的樣子（結尾那一格）一張靜態圖。',
    apng: '會動的圖片檔，放進 CCFOLIA、OBS 就會播。',
    mp4: '一般的 MP4 影片，播放器、剪輯軟體都開得了。',
    webm: '保留透明背景的 WebM，疊在剪輯軟體的其他畫面上用；要直接發到社群網站，改用「X 用 MP4」或先把背景換成模糊、單色。',
    xmp4: '直接貼上 X 的影片：H.264 編碼、每秒 30 格。比 1280 px 大的畫面整張等比縮小，不裁切；背景是透明的時候用「單色」那個顏色墊底。縮小只套在這個檔案，畫面設定不受影響。',
  },
  roomsDesc: (n: number, grid: number) =>
    `ZIP 裡有原地圖，和 ${n} 個房間遮罩的兩種版本：整張版跟地圖一樣大，蓋上去位置就對；裁切版往外擴到整格（1 格＝${grid} px，從地圖左上角數，多出來的地方透明），檔名標了起點格與格數（例如 x5y2_6x4），在 CCFOLIA 放面板時照格子擺。PL 探索到哪間，就把那片遮罩拿掉。`,
  roomsNone: '還沒有房間遮罩：先用「房間遮罩」畫幾個房間。',
  roomsValue: (n: number) => `原地圖 1 張＋房間 ${n} 個 × 2 張`,
  gridLabel: '1 格幾 px',
  gridHint:
    'CCFOLIA 的一格是 24 px；地圖本身的格子是別的大小時改這裡（影響裁切的範圍與檔名裡的格數）。',
  gridValue: (n: number) => `1 格＝${n} px`,
  detailGrid: '格的大小',
  xNoH264:
    '這個瀏覽器沒有 H.264 編碼器，做不出 X 能收的影片，所以先關掉這個格式；Chrome、Edge、Safari 通常可以。一般的 MP4、WebM 不受影響。',
  xFpsHint: 'X 用 MP4 固定每秒 30 格。',
  stepsDesc: (n: number) =>
    `${n} 張靜態圖：第一張什麼都還沒發生，之後每一張多演完一個框。探索時可以照進度一張張貼出來。`,
  layersDesc:
    '拆成 4 張 PNG，在剪輯軟體裡分開加動畫：背景、區域放大、路線與地點、完成圖。注意：會動的遮罩不在分層裡，前兩張看得到遮罩底下的房間。',
  sequenceDesc: (n: number) =>
    `每一格各存一張 PNG，共 ${n} 張，檔名從 frame_0001.png 起算；影格率跟 APNG 一樣。`,
  layerNames: {
    background: '背景',
    cutouts: '區域放大',
    markers: '路線與地點',
    final: '完成',
  } satisfies Record<LayerId, string>,
  detailFiles: '內容',
  stepsValue: (n: number) => `${n} 張（step_00～step_${String(n - 1).padStart(2, '0')}）`,
  sequenceTooMany: (n: number, max: number) =>
    `共 ${n} 格，連番 PNG 最多 ${max} 格：請降低影格率或縮短時間。`,
  zipping: '打包 ZIP',
  needImage: '還沒有地圖，無法匯出。',
  videoUnsupported: '這個瀏覽器不能把動畫編成影片。',
  webmUnsupported: '這個瀏覽器不能編出透明的 WebM。',
  videoChecking: '檢查這個瀏覽器能不能編影片…',
  loopHint: '只想播一遍：關掉「無限循環」、次數填 1，最後一格會停住。',
  colorsHint: '128 色通常最划算；顏色漸層多的地圖可以用 256 色或全彩。',
  estimate: '預估大小',
  estimateRun: '試算',
  estimateRunning: '試算中…',
  estimateIdle: '按「試算」用目前的設定實際編碼一次，看看檔案多大。',
  estimateBadge: {
    light: '輕巧（1 MB 以下）',
    mid: '適中',
    heavy: '偏大：可以降低色數、影格率或縮短時間',
  },
  estimateFailed: '試算失敗',
  rendering: (i: number, n: number) => `畫第 ${i} / ${n} 格`,
  encoding: '編碼中',
  detailColors: '色數',
  colorCount: (n: number) => `${n} 色`,
  lossless: (n: number) => `全彩（${n} 色以內，無損）`,
  fullColor: '全彩',
  detailFps: '影格率',
  detailCodec: '編碼',
  detailLoop: '播放',
  loopInfinite: '無限循環',
  loopTimes: (n: number) => `${n} 次`,
  tooLarge: '影片太大，請縮短時間或改用 30 fps。',
  encoderFailed: '影片編碼失敗，請改用 APNG 或換一個瀏覽器。',

  /* 快捷鍵 */
  undo: '復原',
  redo: '重做',
  groupEdit: '編輯',
  groupFrame: '演出框',
  groupPlay: '預覽',
  groupPoints: '點選路線',
  playShortcut: '播放／暫停',
  dupShortcut: '複製選取的框',
  delShortcut: '刪除選取的框',
  nudgeShortcut: '移動選取的框 1 px（Shift：10 px）',
  escShortcut: '取消選取',
  shiftShortcut: '按住 Shift 拖曳：在已有的框上畫新框',
  escViewShortcut: '結束框選放大、放大編輯區',
  enterShortcut: '點選建立路線：確定',
  backShortcut: '點選建立路線：退回上一點',
  escPointShortcut: '點選建立路線：取消；編輯點：結束',

  /* 進階 3D */
  walk: {
    intro:
      '把平面圖變成走得進去的線框立體空間：鏡頭從現在位置沿著路線走到目的地，可以存成影片，用在探索的引導或團報。',
    steps: [
      '框出房間與走廊（可以拿畫好的房間遮罩當草稿）',
      '在要穿過的牆上放入口',
      '依序點出現在位置、轉角、目的地',
      '播放確認，再匯出影片',
    ],
    stepsLabel: '做法',
    needImage: '先在「地圖」分頁放一張地圖或平面圖，才能框出房間。',
    emptyTitle: '還沒有地圖',
    sectionRooms: '房間與走廊',
    fromMasks: '從房間遮罩建立',
    fromMasksHint:
      '「演出框」裡的房間遮罩照清單順序做成房間，房名一起帶過來；範圍相同的不會重複加。',
    fromMasksDone: (n: number) => `從房間遮罩加了 ${n} 個房間`,
    fromMasksNone: '沒有可以加的房間遮罩：還沒畫，或都已經加過了。',
    roomsEmpty: '還沒有房間：在預覽上選「房間」或「走廊」，在地圖上拖曳框出範圍。',
    roomCount: (n: number, max: number) => `${n}／${max} 個`,
    kinds: { room: '房間', hall: '走廊' },
    kindLabel: '種類',
    roomName: '房名',
    roomNamePlaceholder: '例：書房',
    roomItem: (i: number, kind: string, name: string) => `${kind} ${i}${name ? `：${name}` : ''}`,
    removeRoom: '刪除',
    removeRoomLabel: (name: string) => `刪除「${name}」`,
    sectionDoors: '入口',
    doorsHint:
      '選「入口」工具，在房間或走廊的牆上點一下放入口；拖曳可以沿著牆移動，也能換到別面牆。相鄰的兩間共用一面牆時放在其中一邊就好，兩邊都會開口。',
    doorCount: (n: number) => `${n} 個入口`,
    clearDoors: '清除所有入口',
    sectionPath: '移動路線',
    pathHint:
      '選「路線」工具，依序點出現在位置、轉角、目的地；拖曳點可以移動，Backspace 退回上一點。',
    pathCount: (n: number) => (n ? `${n} 個點` : '還沒有點'),
    pathUndo: '退回上一點',
    clearPath: '清除路線',
    needPath: '路線至少要兩個不同的點（現在位置與目的地）才能走。',
    sectionLook: '立體的樣子',
    wall: '牆高',
    door: '入口寬',
    names: '顯示房名',
    floor: '地圖鋪在地上',
    sectionWalk: '走過去',
    duration: '走完路線的秒數',
    durationHint: (total: string) =>
      `開頭在現在位置停 0.8 秒、到了目的地停 1.2 秒，整段 ${total} 秒。`,
    tools: { room: '房間', hall: '走廊', door: '入口', path: '路線' },
    toolLabel: '平面圖的工具',
    toolHints: {
      room: '在地圖上拖曳框出房間；拖曳已有的房間移動，拉四個角改大小',
      hall: '在地圖上拖曳框出走廊；拖曳已有的走廊移動，拉四個角改大小',
      door: '在房間或走廊的牆上點一下放入口；拖曳入口沿著牆移動',
      path: '依序點出現在位置、轉角、目的地；拖曳點移動，Backspace 退回上一點',
    },
    planLabel: '平面圖：框出房間與走廊、放入口、點出路線',
    planBar: '平面圖',
    deleteSelected: '刪除選取的',
    deleteHint: 'Delete 刪除選取的房間或入口，Esc 取消選取。',
    cameraLabel: '鏡頭',
    camera: { orbit: '俯瞰', walk: '沿路線' },
    resetCamera: '重設鏡頭',
    viewLabel: '3D 預覽：俯瞰時拖曳轉動、右鍵拖曳平移、滾輪拉近；沿路線時用下面的播放列',
    viewSection: '3D 預覽',
    building: '組立體空間中…',
    webglFailed:
      '這個瀏覽器不能顯示 3D（WebGL 無法使用），也就不能做 3D 移動影片；2D 的演出照常可以用。',
    exportFailed:
      '3D 移動影片做到一半失敗了。可以再試一次；一直失敗的話，換一個瀏覽器或把「畫面」改小。',
    loadFailedTitle: '進階 3D 沒有載入',
    loadFailed:
      '3D 的程式沒有下載完成，可能是網路暫時斷了。按「重試」再下載一次（一直不行就重新整理頁面，內容會自動儲存）；其他分頁（2D 的演出）照常可以用。',
    sizeHint: '檔案比較大：可以縮短「走完路線的秒數」，或在「地圖」分頁把「畫面大小」改小。',
    start: '現在位置',
    goal: '目的地',
    formatLabel: '3D 移動影片',
    formatDesc: (w: number, h: number) =>
      `鏡頭從現在位置沿著路線走到目的地的影片：MP4、30 fps，大小跟著「畫面」（長邊最多 1920 px；目前 ${w}×${h}）。`,
    fpsHint: '3D 移動影片固定 30 fps。',
    segStart: '停在現在位置',
    segWalk: '走過去',
    segEnd: '停在目的地',
    groupWalk: '進階 3D',
    delShortcut: '刪除選取的房間或入口',
    backShortcut: '路線：退回上一點',
    escShortcut: '取消選取',
  },

  /* 專案 */
  projectSaved: '已存成專案檔',
  projectOpened: '已開啟專案檔。',
  projectOpenFailed: '無法開啟專案檔',
  projectReset: '已重設',
  projectBad: '專案檔的內容無法使用。',
  projectMissingImage: '專案檔裡缺少地圖（或地圖無法讀取），沒有開啟。',
  projectNotSaved: '專案檔的地圖存不進這個瀏覽器：這次可以用，但重新整理之後就不見了。',
  openConfirmTitle: '開啟專案檔？',
  openConfirmDesc: '目前的地圖、演出框與設定會被換掉（可以復原）。',
  openConfirmLabel: '開啟',
  resetTitle: '重設？',
  resetDesc: '地圖、演出框與設定都回到預設（可以復原）。',

  /* 使用方式 */
  usage: [
    '先放一張地圖或平面圖：選檔、拖進視窗或貼上都可以。想先看看效果，按「示範演出」。',
    '在預覽上方選「區域放大」「路線・地點」或「房間遮罩」，在地圖上拖曳畫出框；已有的框可以拖曳移動、拉邊角改大小，方向鍵移動 1 px（Shift 10 px）。',
    '路線・地點：選種類（移動路線、腳印、霓虹路線、行軍箭頭、目的地圖釘、鎖定準星、危險區）與路線的形狀後拖曳。要繞路、U 字或往返，按「點選建立路線」依序點出經過的地方，Enter 確定；之後可以「編輯選取路線的點」。',
    '房間遮罩：選樣式（黑暗、禁止進入、戰爭迷霧、馬賽克）與動作——揭開（房間露出來）、一直蓋著、蓋上；揭開可以淡出或由左往右、由上往下掃描。房名寫在遮罩上，也會用在房間遮罩 ZIP 的檔名。',
    '「時間軸」分頁調開場、彈出、動作、結尾的秒數，以及多個框要依序還是同時；空白鍵播放。',
    '框很小不好調時，用預覽上方那一排把編輯區拉近：選倍率、到選取的框、框選放大，再用手形或按住滾輪移動；「全圖」回到整張。',
    '匯出完成圖 PNG、會動的 APNG、MP4 影片（背景透明時是透明的 WebM）、發到 X 用的 MP4，或逐步公開、圖層、連番 PNG 三種 ZIP。',
    '要在 CCFOLIA 讓玩家自由探索：把每個房間用「房間遮罩」蓋起來，匯出「房間遮罩 ZIP」——地圖當背景，每個房間的遮罩各放一張面板，玩家進了哪間就把那張拿掉。',
    '注意：淡的遮罩、迷霧、馬賽克可能還看得出底下的內容；ZIP 裡附了原本的地圖。給玩家之前自己逐張檢查過。',
    '「進階 3D」分頁：在平面圖上框出房間與走廊（可以從房間遮罩建立）、在牆上放入口、依序點出現在位置、轉角與目的地，就能看鏡頭沿著路線走過去，並匯出 MP4 影片。',
    '地圖、演出框與設定（包括進階 3D）會自動儲存在這個瀏覽器；也可以從「專案」選單存成專案檔，帶到別台電腦。',
  ],
} as const;
