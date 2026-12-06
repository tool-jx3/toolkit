/**
 * 介面文字（台灣繁體中文；用詞照 DESIGN.md 第 5 節）。效果的名稱與說明在 effects.ts，字型名稱在 fonts.ts。
 */
import type { Direction8 } from '@/core/transition';
import type { CellOrderId, CurveId, EffectShape, Fps, Mode, SizeId, TextPos } from './settings';

/** 檔案大小（1 MB＝10⁶ 位元組，和「超過 5 MB」的提醒同一種算法；2026-12 統一，以前是 1024²） */
const kb = (bytes: number) =>
  Number((bytes / 1000).toFixed(1)) >= 1000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${(bytes / 1000).toFixed(1)} KB`;

export const S = {
  /* ---------- 效果 ---------- */
  effectSection: '效果',
  effect: '選擇效果',
  keepNote: '切換效果時，輸出尺寸、每秒格數、格式與自己輸入的字幕都會保留。',

  /* ---------- 外觀 ---------- */
  lookSection: '外觀',
  color: '顏色',
  /** 顏色欄依效果換名稱（2026-12-05：玻璃裂開沒有一片顏色，顏色就是裂痕的顏色） */
  colorLabel: { glassCrack: '裂痕的顏色' } as Partial<Record<EffectShape, string>>,
  lineColor: '裂痕的顏色',
  glow: '邊緣發光',
  glowHint: '推進中的邊界帶著另一種顏色的光。',
  glowColor: '發光顏色',
  strobe: '雙色閃換',
  strobeOff: '不使用',
  strobeTimes: (n: number) => `${n} 次`,
  strobeHint: '動作的前 75% 在「顏色」與「第二顏色」之間輪流切換。',
  color2: '第二顏色',
  size: '輸出尺寸',
  sizes: {
    '1280x720': '1280 × 720',
    '1920x1080': '1920 × 1080',
    '960x540': '960 × 540',
    '640x360': '640 × 360（輕量）',
  } satisfies Record<SizeId, string>,
  softness: '邊緣柔和度',
  softnessHint: '數字越大，邊界的漸層越寬越柔和；1 是硬邊。',

  /* ---------- 形狀 ---------- */
  shapeSection: '形狀設定',
  optionLabel: {
    figure: '圖形',
    clock: '轉法',
    wave: '邊緣形狀',
    grid: '格子形狀',
    ink: '擴散方式',
    petals: '花形',
    blink: '閉合方式',
    bats: '飛來的方式',
    burn: '起火的位置',
    glass: '碎法',
    wallCrack: '裂法',
    wallBreak: '崩塌前的裂痕',
  } as Partial<Record<EffectShape, string>>,
  optionNames: {
    figure: { star: '星形', heart: '心形', diamond: '菱形', square: '方形', hexagon: '六角形' },
    clock: { clockwise: '順時針', symmetric: '左右對稱' },
    wave: { sine: '圓滑波', saw: '鋸齒', square: '方波' },
    grid: { square: '方形', circle: '圓形', diamond: '菱形' },
    ink: { direction: '沿方向', center: '從中心' },
    petals: { sakura: '櫻花瓣', round: '圓瓣' },
    blink: { flutter: '先眨一下', once: '直接閉上' },
    bats: { rise: '從下方湧上', close: '從四周合攏', direction: '沿方向' },
    burn: { direction: '沿方向', center: '從中心', spots: '到處起火' },
    glass: { cracked: '從裂開的樣子碎掉', shatter: '先裂開再碎掉' },
    wallCrack: { bang: '一擊', run: '慢慢裂開' },
    wallBreak: { bang: '一擊', run: '慢慢裂開', none: '不先裂開' },
  } as Partial<Record<EffectShape, Record<string, string>>>,
  /** 形狀選項的說明（選單下方；沒有的不顯示） */
  optionHints: {
    blink: '「先眨一下」：闔到一半先微微睜開再閉上（揭開時是醒來時眨一下才睜開）。',
    bats: '揭開時黑暗散成蝙蝠飛走：「從下方湧上」的往上飛，其他的照飛來的路飛回去。',
    burn: '「到處起火」：畫面上幾個地方先後燒起來，燒開的洞連成一片（位置跟著花紋）。',
    glass:
      '「從裂開的樣子碎掉」第一格就是裂好的玻璃，接在「玻璃裂開」後面用（同一個撞擊點、裂痕條數、花紋編號，裂痕就一樣）。',
    wallCrack: '「一擊」一下子整面裂開、一道光沿著裂痕跑過；「慢慢裂開」從撞擊點往外裂。',
    wallBreak:
      '同一個撞擊點、碎塊數、花紋編號時，裂痕和「牆面龜裂」一樣；崩塌前會從完整的牆重新裂開（不是接著「牆面龜裂」的最後一格）。',
  } as Partial<Record<EffectShape, string>>,
  order: '出現順序',
  orders: {
    direction: '沿方向',
    center: '從中心',
    random: '隨機',
    alternate: '交錯分組',
  } satisfies Record<CellOrderId, string>,
  orderHints: {
    direction: undefined,
    center: undefined,
    random: undefined,
    alternate: '格子分兩組（棋盤格）、六角格分三組，一組長滿再換下一組。',
  } as Record<CellOrderId, string | undefined>,
  /** 剪影（花瓣、羽毛）的「交錯分組」說明 */
  orderHintPieces: '分成棋盤格的兩組：一組先落定，另一組再飛進來補滿。',
  direction: '方向',
  directions: {
    right: '從左到右',
    left: '從右到左',
    down: '從上到下',
    up: '從下到上',
    'down-right': '從左上到右下',
    'down-left': '從右上到左下',
    'up-right': '從左下到右上',
    'up-left': '從右下到左上',
  } satisfies Record<Direction8, string>,
  axis: '軸向',
  axes: { vertical: '上下', horizontal: '左右' },
  countLabel: {
    blinds: '帶數',
    wave: '波數',
    drip: '液滴數',
    grid: '橫向格數',
    spiral: '圈數',
    tear: '水平帶數',
    rain: '直欄數',
    interlace: '掃描線數',
    hex: '橫向格數',
    rings: '環數',
    petals: '橫向片數',
    feathers: '橫向片數',
    bats: '橫向隻數',
    glassCrack: '裂痕條數',
    glass: '裂痕條數',
    wallCrack: '碎塊數（約）',
    wallBreak: '碎塊數（約）',
  } as Partial<Record<EffectShape, string>>,
  /** 數量的說明（沒有的不顯示） */
  countHints: {
    petals: '橫向排幾片；越多片越小。',
    feathers: '橫向排幾片；越多片越小。',
    bats: '橫向排幾隻；越多隻越小。',
    glassCrack: '從撞擊點放射出去的裂痕有幾條；越多碎得越細。',
    glass: '從撞擊點放射出去的裂痕有幾條；越多碎得越細。',
    wallCrack: '越多裂得越細（撞擊點附近比較密）。',
    wallBreak: '越多裂得越細（撞擊點附近比較密）。',
  } as Partial<Record<EffectShape, string>>,
  strengthLabel: {
    wave: '起伏高度',
    ink: '不規則程度',
    drip: '液滴長度',
    rotate: '轉動角度',
    petals: '飄動幅度',
    feathers: '飄動幅度',
    blink: '眼皮弧度',
    burn: '火星與灰',
    glassCrack: '震動',
    glass: '震動',
    wallCrack: '震動',
    wallBreak: '震動',
  } as Partial<Record<EffectShape, string>>,
  /** 強度的說明（沒有的不顯示） */
  strengthHints: {
    petals: '0：在原位長出來；越大飛得越遠、轉得越多。',
    feathers: '0：在原位長出來；越大飄得越遠、擺得越大。',
    blink: '0：眼皮是平直的；越大越彎，越像眼睛的形狀。',
    burn: '0：沒有火星與灰；越大越多。關掉「邊緣發光」時沒有火線與火星，只剩焦痕與灰。',
    glassCrack: '每次裂開時裂痕抖一下的幅度；0 不震動。',
    glass: '裂開時裂痕抖一下的幅度；0 不震動。',
    wallCrack: '裂開時裂痕抖一下的幅度；0 不震動。',
    wallBreak: '裂開、崩落時抖一下的幅度；0 不震動。',
  } as Partial<Record<EffectShape, string>>,
  degrees: (v: number) => `${Math.round(v * 3.6 * 10) / 10}°`,
  blockSize: '方塊大小',
  blockHint: '以輸出尺寸的 px 計。',
  ellipse: '圓的比例',
  ellipses: { circle: '正圓', ellipse: '橢圓（配合畫面長寬）' },
  center: '中心',
  /** 中心欄依效果換名稱（2026-12-05） */
  centerLabel: {
    burn: '起火點',
    glassCrack: '撞擊點',
    glass: '撞擊點',
    wallCrack: '撞擊點',
    wallBreak: '撞擊點',
  } as Partial<Record<EffectShape, string>>,
  /** 中心的兩個滑桿（name：中心欄的名稱，碎裂與燃燒是「撞擊點」「起火點」） */
  centerX: (name = '中心') => `${name}（左右位置）`,
  centerY: (name = '中心') => `${name}（上下位置）`,
  bandWidth: '帶寬',
  bandHint: '「掃過」的帶有多寬（數字越大越寬）。',
  seed: '花紋',
  seedNo: (n: number) => `#${n}`,
  reseed: '換花紋',
  seedHint: '同一個編號每次產生一樣的花紋。',
  /** 效果用的圖（紙張燃燒、玻璃粉碎，2026-12-05） */
  image: {
    label: '圖片（可以不放）',
    pick: '選擇圖片',
    replace: '換一張',
    remove: '拿掉圖片',
    none: '沒有圖片：用上面的顏色。',
    hints: {
      burn: '燒過的地方（蓋上）或被燒掉的那一片（揭開）用這張圖代替顏色，例如下一個場景的圖。圖會裁切填滿畫面、一起匯出，檔案會變大。',
      glass:
        '碎掉的那一片用這張圖：蓋上時放現在的場景圖，就像場景本身碎掉、後面露出顏色；揭開時代替顏色。圖會裁切填滿畫面、一起匯出，檔案會變大。',
    } as Partial<Record<EffectShape, string>>,
    unreadable: (name: string) => `讀不到這張圖片${name ? `（${name}）` : ''}。`,
    missing: '這張圖已經從這個瀏覽器清掉了，匯出時改用顏色；要的話請重新選。',
    notSaved: '瀏覽器的空間不足或不能保存圖片：這次可以用，重新整理後圖片會不見。',
    alt: '效果用的圖片',
  },

  /* ---------- 時間 ---------- */
  timeSection: '時間',
  duration: '動作時間',
  durationHint: '一段動作的長度（決定影格數）。',
  hold: '停留時間',
  holdRoundTrip: '中途停留時間',
  holdHint: '整段動作播完後，最後一格多停留的時間（換場的空檔）。',
  holdRoundTripHint: '完全蓋上之後停住的時間，接著再揭開。',
  curve: '速度曲線',
  curves: {
    smoothstep: '慢進慢出',
    linear: '等速',
    quadIn: '加速',
    quadOut: '減速',
    bounceOut: '彈跳',
    flicker: '明滅後蓋上',
    lightning: '雷閃',
    heartbeat: '心跳',
  } satisfies Record<CurveId, string>,
  curveNotes: {
    smoothstep: undefined,
    linear: undefined,
    quadIn: undefined,
    quadOut: undefined,
    bounceOut: '到底後彈回幾次',
    flicker: '忽明忽暗後蓋滿',
    lightning: '閃幾下就消失',
    heartbeat: '撲通、撲通跳兩下',
  } as Record<CurveId, string | undefined>,
  fps: '每秒格數',
  fpsLabel: (f: Fps) => (f === 12 ? '12（輕量）' : String(f)),
  loop: '循環播放',
  loopHint: '開：檔案無限循環。關：播放一次，結束時停在最後一格。',

  /* ---------- 字幕 ---------- */
  captionSection: '字幕',
  caption: '字幕文字',
  captionPlaceholder: '例：——　隔天早上　——（留空就不顯示字幕）',
  captionHint: '換行就是分行；不會自動換行或縮小。',
  textColor: '文字顏色',
  fontSize: '字級',
  fontSizeHint: '以輸出尺寸的 px 計。',
  font: '字型',
  fontHint:
    '選到 Google 字型時才從 Google 下載那套字型（只下載字幕用到的字），不會上傳字幕內容或任何圖片。電腦字型可以直接輸入名稱，或從清單挑。',
  fontName: '字型名稱',
  fontNamePlaceholder: '例：Noto Sans TC',
  fontNameHint: '空白時用黑體。',
  pickFont: '從清單選',
  pickFontTitle: '從電腦的字型中挑選',
  textPos: '字幕位置',
  textPositions: { center: '正中央', bottom: '下方', top: '上方' } satisfies Record<
    TextPos,
    string
  >,
  outline: '外框',
  outlineHint: '自動加上黑或白的外框，畫面透出來時也看得清楚。',

  /* ---------- 進階 ---------- */
  advancedSection: '進階',
  mode: '轉場方式',
  modes: {
    cover: '蓋上',
    reveal: '揭開',
    sweep: '掃過',
    roundtrip: '蓋上再揭開',
  } satisfies Record<Mode, string>,
  modeNotes: {
    cover: '把畫面遮住',
    reveal: '把畫面露出來',
    sweep: '一條帶掃過去',
    roundtrip: '遮住、停一下、再露出來',
  } satisfies Record<Mode, string>,
  reach: '推進比例',
  reachHint: '100% 走完整段；調低時只走到一部分就停住，例如寬銀幕的上下黑邊、只讓四周變暗的暗角。',
  reverseOrder: '反向順序',
  reverseOrderHint: '先後顛倒：本來最後被蓋上的地方最先。',
  reversePlay: '倒著播放',
  reversePlayHint: '整段從最後一格播到第一格，用來做成對的素材。',

  /* ---------- 預覽與狀態 ---------- */
  previewLabel: '轉場預覽',
  /** 預覽的立繪（2026-11-20） */
  portrait: {
    title: '立繪（只供預覽）',
    layer: '立繪的位置',
    item: '立繪',
    add: '加入立繪',
    size: '大小',
    sizeLabel: '立繪大小',
    move: '選取立繪（可以用方向鍵移動）',
    replace: '換一張立繪',
    remove: '拿掉立繪',
    emptyHint:
      '放一張角色立繪（透明 PNG 也可以），看看轉場蓋在 CCFOLIA 畫面上的樣子：背景在最下面、立繪在中間、轉場在最上面。只在預覽，不會匯出。',
    hint: '在預覽上拖曳移動、拖四個角調大小；按「選取」後可以用方向鍵移動（Shift 一次多移一點），Esc 取消選取。只在預覽，不會匯出。',
    notSaved: '瀏覽器的空間不足或不能保存圖片：這次可以用，重新整理後立繪會不見。',
    unreadable: (name: string) => `讀不到這張圖片${name ? `（${name}）` : ''}。`,
    missing: '上次放的立繪已經從這個瀏覽器清掉了，要的話請重新加入。',
  },
  undo: '復原',
  redo: '重做',
  status: {
    summary: (size: string, frames: number, seconds: number, loop: boolean) =>
      `輸出 ${size}・${frames} 格・${seconds.toFixed(2)} 秒・${loop ? '無限循環' : '只播一次（預覽會反覆播放）'}`,
    fontLoading: '載入字型中…',
    /** 碎裂與燃燒的預覽分段算影格時（換了效果、還沒算完） */
    computing: '計算影格中…',
    fontMissing: '（字型沒有載入，已改用後備字型；請檢查網路連線）',
    exporting: '正在匯出…',
    exportingFrame: (done: number, total: number) => `正在匯出… 第 ${done}／${total} 格`,
    /** 匯出中按了取消（2026-12：和 loading-maker、char-cutin 一樣寫在狀態列） */
    cancelled: '已取消匯出。',
    saved: (name: string, size: string, frames: number, bytes: number) =>
      `已匯出 ${name}（${size}・${frames} 格・${kb(bytes)}）`,
    tooBigWebp: (block: boolean) =>
      `檔案超過 5 MB，CCFOLIA 無法上傳。可以把輸出尺寸改小、每秒格數改低、動作時間改短${block ? '、方塊改大' : ''}。`,
    tooBigApng: (webp: boolean, block: boolean) =>
      `檔案超過 5 MB，上傳到 CCFOLIA 會變成不會動的圖。${
        webp
          ? '改用 WebP 格式會小很多。'
          : `可以把輸出尺寸改小、每秒格數改低、動作時間改短${block ? '、方塊改大' : ''}。`
      }`,
    error: (msg: string) => `錯誤：${msg}`,
  },

  /* ---------- 匯出 ---------- */
  formats: {
    webp: 'WebP（建議）',
    apng: 'APNG（.png）',
  },
  formatNotes: {
    webp: '檔案比 APNG 小很多，CCFOLIA 可以直接播放。',
    apng: 'APNG 超過 5 MB 時，CCFOLIA 會把它變成不會動的圖；適合無法使用 WebP 的場合。',
  },
  noWebp: '這個瀏覽器無法匯出 WebP（例如 Safari），只能存成 APNG；Chrome、Edge 可以匯出 WebP。',
  exportedFps: '由「時間」的每秒格數決定',
  /** 結果卡的 5 MB 提醒後面接的減量建議 */
  sizeHint: {
    webp: (block: boolean) =>
      `可以把輸出尺寸改小、每秒格數改低、動作時間改短${block ? '、方塊改大' : ''}。`,
    apng: (webp: boolean, block: boolean) =>
      `APNG 在 CCFOLIA 會變成不會動的圖；${
        webp
          ? '改用 WebP 會小很多。'
          : `可以把輸出尺寸改小、每秒格數改低、動作時間改短${block ? '、方塊改大' : ''}。`
      }`,
  },

  /* ---------- 使用方式（規格 4.8） ---------- */
  usage: [
    '先挑一個效果，再調整顏色與時間，最後按「匯出」下載。',
    'CCFOLIA 能上傳的圖片最大 5 MB；APNG 超過上限時會被變成靜止圖。WebP 通常只有 APNG 的幾分之一到百分之一，CCFOLIA 也能播放，所以建議用 WebP。',
    '檔案預設只播一次並停在最後一格：「蓋上」類最後是一片顏色，「揭開」類最後是透明；預覽則會一直重複，方便檢查。',
    '兩張一組最自然：先放「蓋上」的素材把畫面遮住、換掉場景，再放「揭開」的素材。同一個效果勾「倒著播放」再匯出一次，就是成對的另一張。',
    '預覽背景可以換成自己的圖片，也可以放一張立繪，看看疊在 CCFOLIA 畫面上的樣子（背景 → 立繪 → 轉場）；圖片只記在這個瀏覽器，不會上傳或匯出。',
    '素材是拉滿整個畫面使用的。單色的效果用 640 × 360 也不會失真，檔案小很多。',
    '「碎裂與燃燒」：「玻璃裂開」播完停在裂開的樣子，接著放「玻璃粉碎」（從裂開的樣子碎掉）就從同一個樣子碎掉（撞擊點、裂痕條數、花紋編號相同時）。「牆面龜裂」也停在裂開的牆；「牆面崩塌」的裂痕和它一樣，但會從完整的牆重新裂開再崩落。要牆出現，把「牆面崩塌」勾「倒著播放」。「紙張燒盡」「玻璃粉碎」可以放一張圖代替顏色（例如下一個場景），圖會一起匯出，檔案會變大。',
    '「邊緣柔和度」調邊界的軟硬；「停留時間」留出換場的空檔（蓋上再揭開時是完全蓋住的時間）；「推進比例」做只走一部分的效果；「邊緣發光」讓邊界帶光；隨機花紋的效果可以按「換花紋」。',
    '全部在瀏覽器裡完成，不需要伺服器，圖片不會離開你的電腦。',
  ],
} as const;
