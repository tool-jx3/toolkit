/** 錄影帶畫面產生器的介面文字 */

import type { DigitalCodec, DigitalFormat, MaskKind } from './look';
import type {
  Aspect,
  CaptionFont,
  CaptionLook,
  CaptionPosition,
  EffectKey,
  ExportFormat,
  OsdFont,
  StampColor,
  StampFormat,
  StampSide,
  TimecodeMode,
  Tone,
} from './model';
import type { TapeSpeed } from './ntsc';
import type { LookPresetId } from './presets';
import type { PreviewMode } from './store';

export const S = {
  /* 照片 */
  sectionPhoto: '照片',
  dropArea: '照片載入區',
  drop: '把照片拖到這裡',
  dropHint: '任何圖片格式；換照片時位置回到置中',
  choosePhoto: '選擇照片',
  changePhoto: '更換照片',
  currentPhoto: '目前的照片：',
  noPhotoNote: '沒有照片時是藍色的「NO SIGNAL」畫面，也可以照樣匯出。',
  resetView: '重設位置',
  removePhoto: '拿掉照片',
  zoom: '縮放',
  zoomHint: '100%＝照片剛好蓋滿畫面；縮小到最小時整張照片都放得進去（多出來的是黑底）。',
  flip: '左右反轉',
  privacy: '照片只在你的瀏覽器裡處理，不會上傳到任何地方。',

  /* 字幕 */
  sectionCaption: '字幕',
  caption: '字幕',
  captionPlaceholder: '例：……你也看到了嗎？\n\n（空一行，就是下一個場景）',
  captionHint:
    '每個場景最多兩行（按 Enter 換行）；空一行開始下一個場景。GIF 會依序換場景，一個字一個字打出來。',
  captionExtraLines: '每個場景只用前兩行，多出來的行不會出現在畫面上。',
  captionExtraScenes: '最多 10 個場景，之後的不會用到。',
  captionCount: (n: number, max: number) => `${n} / ${max}`,
  sceneCount: (n: number) => `${n} 個場景`,
  scene: '預覽與 PNG 的場景',
  sceneHint: 'GIF、APNG、WebP 會依序播放全部的場景。',
  sceneAria: (i: number) => `第 ${i} 個場景`,
  captionLook: '樣子',
  captionLooks: { outline: '白字黑邊', yellow: '黃字黑邊', box: '黑底白字' } satisfies Record<
    CaptionLook,
    string
  >,
  captionFont: '字型',
  captionFonts: { sans: '黑體', serif: '明體' } satisfies Record<CaptionFont, string>,
  captionFontAria: {
    sans: '黑體（思源黑體）',
    serif: '明體（思源宋體）',
  } satisfies Record<CaptionFont, string>,
  captionSize: '大小',
  captionPosition: '位置',
  captionPositions: { bottom: '下方', top: '上方' } satisfies Record<CaptionPosition, string>,

  /* 左上與右上 */
  sectionOsd: '左上與右上',
  osd: '左上文字',
  osdPlaceholder: '空白＝不顯示',
  osdHint: '「●」會畫成紅色。',
  osdPresets: '常用文字',
  osdPreset: (t: string) => `換成「${t}」`,
  osdMotion: '左上文字的動態',
  osdMotionHint: '「●」會閃爍；有「PAUSE」（或「暫停」）時畫面下方出現暫停的雜訊帶、沒有追蹤條。',
  osdFont: '左上與右上的字型',
  osdFonts: { mono: '等寬', pixel: '像素' } satisfies Record<OsdFont, string>,
  osdFontAria: {
    mono: '等寬字型（Noto Sans Mono）',
    pixel: '像素字型（VT323）',
  } satisfies Record<OsdFont, string>,
  timecode: '右上角',
  timecodeModes: {
    tape: '播放時間',
    clock: '日期時間',
    channel: '頻道',
    off: '不顯示',
  } satisfies Record<TimecodeMode, string>,
  channel: '頻道',
  channelHint: '數字顯示成「CH 03」，也可以寫英文（例如 AV）；開場轉台時從前兩台轉過來。',
  timecodeStart: '起點',
  tapeStartHint: '「時:分:秒」，例如 0:00:14；畫面上的時間從這裡開始走。',
  tapeStartInvalid: '請寫成「時:分:秒」（例如 1:23:45），最多 99:59:59。',
  clockStartHint: '監視器的日期時間，例如 2026-10-31 03:14:15。',
  clockStartInvalid: '請寫成「年-月-日 時:分:秒」，而且日期要真的存在。',
  startReverted: (v: string) => `起點寫得不對，已改回 ${v}。`,

  /* 日期戳記 */
  sectionStamp: '日期戳記',
  stampOn: '顯示日期戳記',
  stampOnHint: '攝影機的日期；改成以前的年份，就像老家庭錄影帶。',
  stampValue: '日期與時間',
  stampValueHint: '「年-月-日 時:分」，例如 1999-08-14 16:20；不寫時間就只顯示日期。',
  stampInvalid: '請寫成「年-月-日 時:分」（時間可以不寫），而且日期要真的存在。',
  stampReverted: (v: string) => `日期寫得不對，已改回 ${v}。`,
  stampFormat: '寫法',
  stampFormats: { en: '英文月份', num: '數字' } satisfies Record<StampFormat, string>,
  stampFormatAria: {
    en: '英文月份（例：AUG. 14 1999）',
    num: '數字（例：1999.08.14）',
  } satisfies Record<StampFormat, string>,
  stampColor: '顏色',
  stampColors: { orange: '橘色', white: '白色' } satisfies Record<StampColor, string>,
  stampSide: '位置',
  stampSides: { left: '左下', right: '右下' } satisfies Record<StampSide, string>,

  /* 畫面 */
  sectionScreen: '畫面',
  wear: '磨損度',
  wearWords: ['幾乎全新', '有點舊了', '看得出年代', '磨損嚴重', '快看不清楚'],
  wearMin: '全新',
  wearMax: '磨爛了',
  aspect: '畫面比例',
  aspects: { '4:3': '4:3', '16:9': '16:9' } satisfies Record<Aspect, string>,
  aspectAria: {
    '4:3': '4:3（1280 × 960，錄影帶與舊電視）',
    '16:9': '16:9（1280 × 720）',
  } satisfies Record<Aspect, string>,
  tone: '色調',
  tones: {
    vhs: 'VHS',
    warm: '暖色',
    cool: '冷色',
    faded: '褪色',
    mono: '黑白',
    night: '夜視',
  } satisfies Record<Tone, string>,
  toneAria: {
    vhs: 'VHS（原本的色調）',
    warm: '暖色（偏黃）',
    cool: '冷色（偏藍）',
    faded: '褪色',
    mono: '黑白',
    night: '夜視（綠色）',
  } satisfies Record<Tone, string>,
  brightness: '亮度',
  saturation: '飽和度',
  curve: '弧面',
  curveHint: '映像管中間鼓起的程度（0＝平的）。',
  vignette: '暗角',
  corners: '圓角',
  cornersHint: '四角裁成圓角；PNG、APNG、WebP 的四角是透明的。',
  effects: '效果',
  effectsHint: '磨損度決定色差、撕裂、掉訊與雜訊有多嚴重；關掉的效果不畫。',
  effectNames: {
    chroma: '色差',
    tear: '撕裂',
    dropout: '掉訊',
    tracking: '追蹤條',
    noise: '雜訊',
    scan: '掃描線',
    hum: '亮帶',
    flicker: '閃爍',
  } satisfies Record<EffectKey, string>,

  /* 動畫 */
  sectionAnim: '動畫',
  animLength: '長度',
  animLengthOption: (sec: string) => `${sec} 秒`,
  animLengthAria: (frames: number, sec: string) => `${frames} 格（${sec} 秒）`,
  animLengthHint: '有好幾個場景時，每個場景至少 16 格（1.44 秒）。',
  typing: '字幕逐字打出',
  intro: '開場：轉台',
  introHint: '雪花雜訊、畫面上下捲動之後收到訊號，右上是頻道（多 18 格，1.62 秒）。',
  outro: '收尾：關機',
  outroHint: '映像管關機：壓扁成一條光、剩一個亮點之後變黑（多 8 格，0.72 秒）。',

  /* 載入 */
  windowDrop: '放開換上這張照片',
  windowDropHint: '只用第一張圖片',
  notImage: (name: string) => `「${name}」不是圖片檔`,
  decodeError: (name: string) => `「${name}」無法讀取，檔案可能已損壞`,
  readError: (name: string) => `「${name}」讀取失敗（檔案可能已經移走或沒有權限讀取），請再選一次`,
  onlyFirst: (names: string) => `一次只能放一張照片，沒有使用「${names}」`,
  photoFailed: '沒有換照片',
  photoApplied: (name: string) => `已換上照片「${name}」`,
  photoNotSaved: '瀏覽器空間不足或無法存檔：照片這次可以用，但重新整理之後就不見了。',
  photoMissing: '上次的照片讀不到了（可能已從這個瀏覽器清除），請重新選擇照片。',
  saveFailed: '自動儲存失敗：瀏覽器空間不足或無法存檔，重新整理後可能會遺失修改。',

  /* 預覽 */
  previewMode: '預覽',
  previewModes: { tape: '錄影帶', gif: 'GIF 動畫' } satisfies Record<PreviewMode, string>,
  previewModeAria: {
    tape: '錄影帶（PNG 存目前這一格）',
    gif: 'GIF 動畫（字幕逐字打出）',
  } satisfies Record<PreviewMode, string>,
  screenLabel:
    '預覽畫面：拖曳移動照片，滾輪或兩指縮放；聚焦時方向鍵移動（Shift 移動得多）、＋／－ 縮放',
  hintPhoto: '在預覽上拖曳移動照片，滾輪或兩指縮放；點一下預覽後可以用方向鍵移動、＋／－ 縮放。',
  hintNoPhoto: '把照片拖到視窗裡任何地方、貼上（Ctrl＋V），或在左邊選擇照片。',
  hintTape: '「錄影帶」一直在播；PNG 存的是目前這一格，暫停就能挑一格。',
  hintGif: (n: number) =>
    `「GIF 動畫」是匯出 GIF、APNG、WebP 的 ${n} 格（${(n * 0.09).toFixed(2)} 秒）。`,
  segmentTape: '錄影帶',

  /* 匯出 */
  exportTitle: '匯出',
  formats: { png: 'PNG', gif: 'GIF', apng: 'APNG', webp: 'WebP' } satisfies Record<
    ExportFormat,
    string
  >,
  formatDesc: {
    png: '靜態圖片：預覽「錄影帶」目前的那一格，四角透明。',
    gif: '動態圖片：「GIF 動畫」的影格（字幕逐字打出），四角黑色。',
    apng: '動態圖片：同 GIF 的影格，全彩、四角透明；CCFOLIA 可以直接用。',
    webp: '動態圖片：同 GIF 的影格，檔案較小；Safari 無法匯出。',
  } satisfies Record<ExportFormat, string>,
  webpUnsupported: '這個瀏覽器無法匯出 WebP（Safari 不支援），請改用 Chrome、Edge 或 Firefox。',
  pngSize: (w: number, h: number) => `${w} × ${h} px`,
  pngFrame: (t: string) => `存「錄影帶」${t} 這一格。`,
  pngFramePlaying: '播放中：存按下匯出那一刻的畫面（先暫停可以挑一格）。',
  pngSizeLabel: 'PNG 大小',
  pngSizes: ['小', '標準', '大'],
  animSize: '動畫大小',
  animSizes: ['小', '中', '大'],
  animSizeOption: (label: string, w: number, h: number, isDefault: boolean) =>
    `${label} ${w} × ${h}${isDefault ? '（預設）' : ''}`,
  animFrames: (n: number) => `${n} 格、每格 0.09 秒（共 ${(n * 0.09).toFixed(2)} 秒）。`,
  gifColors: '色數',
  gifColorOption: (n: number, isDefault: boolean) => `${n} 色${isDefault ? '（預設）' : ''}`,
  gifColorsHint: '色數越多越接近原本的畫面，檔案也越大。',
  loopHint: 'GIF 預設無限循環。',
  rendering: (i: number, n: number) => `畫第 ${i}／${n} 格`,
  encoding: '編碼中',
  colorsDetail: '色數',
  colorCount: (n: number) => `${n} 色`,
  lossless: (n: number) => `${n} 色（無損）`,
  frameDetail: '畫面',
  frameAt: (t: string) => `錄影帶 ${t}`,
  seconds: (t: number) => `${t.toFixed(2)} 秒`,

  /* 復原、專案 */
  undo: '復原',
  redo: '重做',
  groupEdit: '編輯',
  groupPlay: '預覽',
  playPause: '播放／暫停預覽',
  projectSaved: '已存成專案檔',
  projectOpened: '已開啟專案檔。',
  projectOpenFailed: '無法開啟專案檔',
  projectReset: '已重設',
  projectBad: '專案檔的內容無法使用。',
  projectMissingImage: '專案檔裡缺少照片（或照片無法讀取），沒有開啟。',
  projectNotSaved: '專案檔的照片存不進這個瀏覽器：這次可以用，但重新整理之後就不見了。',
  openConfirmTitle: '開啟專案檔？',
  openConfirmDesc: '目前的照片、文字與設定會被換掉（可以復原）。',
  openConfirmLabel: '開啟',
  resetTitle: '重設？',
  resetDesc: '照片、文字與設定都回到預設（可以復原）。',

  /* 樣子（2026-11-10） */
  sectionLooks: '樣子',
  looksHint:
    '一鍵套用一組調好的樣子：磨損度、效果、映像管、數位攝影、NTSC 訊號與 Screen Loop 一起換（照片、文字、色調與動畫不變，可以復原）。',
  lookNames: {
    plain: '原本的錄影帶',
    clean: '乾淨的 CRT',
    webcam: '網路攝影機轉錄',
    ntsc: 'NTSC 錄影帶',
    minidv: '家庭錄影（MiniDV）',
    loop: 'Screen Loop',
    chunky: '粗方塊的網路攝影機',
    cdrom: 'CD-ROM（低畫質）',
    camcorder: '便宜的攝影機',
    mild: '輕微的錄影帶',
    static: '色彩雜訊',
    corner: 'Screen Loop（左下角）',
    aperture: 'CRT 光柵（EP 錄影帶）',
    dvcam: 'DV 攝影機（4:1:1）',
    dataloss: '掉資料的網路攝影機',
  } satisfies Record<LookPresetId, string>,
  lookDesc: {
    plain: '映像管、數位攝影、NTSC 訊號、Screen Loop 都關掉，磨損度與效果回到預設。',
    clean: '幾乎沒有磨損的訊號，近看看得到映像管的光柵與光暈。',
    webcam: '昏暗房間裡的網路攝影機（偏暗、藍綠、雜訊多），再轉錄到錄影帶。',
    ntsc: '顏色滲開、雪花、邊緣波動與色彩脫落的類比訊號。',
    minidv: '家用 DV 拍的白天戶外（乾淨、偏冷、細紋有摩爾紋），播在槽孔的映像管上。',
    loop: '攝影機拍著播放自己畫面的電視，一層一層縮進去的隧道。',
    chunky:
      '只有數位攝影：256 寬的網路攝影機，曝光拉得很亮、細紋變成彩虹、硬的白邊、粗方塊，常常掉資料。',
    cdrom: '只有數位攝影：90 年代 CD-ROM 的影片，4 × 4 的方塊色、一段一段的色帶、每秒 12 格。',
    camcorder: '只有數位攝影：2000 年代的家用攝影機，亮部爆白、黑色浮成乳灰、暗的地方雜訊變多。',
    mild: '幾乎乾淨的 SP 錄影帶，只有一點訊號雜訊，映像管有光暈。',
    static: 'EP 錄影帶：顏色拖得長長的、錯開一點，畫面上一條一條的橫紋與邊緣波動，映像管有光暈。',
    corner: '隧道收進左下角、層數很多、偏冷、手持晃動（不循環）。',
    aperture:
      '磨損的 EP 錄影帶播在看得到光柵的映像管上：細細的紅綠藍直條、粗的掃描線，畫面柔、有一點雜訊與掉訊。',
    dvcam:
      '只有數位攝影：DV 攝影機拍的，4:1:1 的顏色只有四分之一寬、一格一格，每秒 24 格，細紋有很強的彩虹鋸齒，一點顆粒。',
    dataloss:
      '只有數位攝影：連線很差的網路攝影機，每秒 8 格、硬的白邊，掉的資料變成錯位的方塊、留到下一個關鍵影格。',
  } satisfies Record<LookPresetId, string>,

  /* 收起來的區塊標題列右邊的目前的值（介面質感第四批，規格 D 項） */
  summaryOff: '關閉',
  summaryLayers: (n: number) => `${n} 層`,

  /* 映像管 */
  sectionCrt: '映像管',
  mask: '螢光粉遮罩',
  maskKinds: { none: '無', aperture: '光柵', slot: '槽孔', shadow: '點狀' } satisfies Record<
    MaskKind,
    string
  >,
  maskAria: {
    none: '沒有遮罩',
    aperture: '光柵（直條）',
    slot: '槽孔（直條分格）',
    shadow: '點狀（蔭罩）',
  } satisfies Record<MaskKind, string>,
  maskHint:
    '近看映像管時的紅綠藍小格子。PNG 1280 寬時最清楚；畫面小的時候一組至少 3 px，看起來比較粗。',
  maskStrength: '遮罩的強度',
  maskSize: '遮罩的大小',
  maskSizeHint: '一組紅綠藍的寬（以 1280 寬的畫面計）。',
  maskBoost: '亮度補償',
  maskBoostHint: '把遮罩變暗的部分補回來（亮的地方會飽和成白）。',
  glow: '光暈',
  glowHint: '亮的地方在映像管的玻璃上暈開。',
  glowSize: '光暈的範圍',

  /* 數位攝影 */
  sectionDigital: '數位攝影',
  digitalOn: '先用數位攝影機拍',
  digitalHint:
    '照片先被數位攝影機拍下、壓縮成方塊（像網路攝影機的影片），再錄上錄影帶。靜態照片沒有動作，datamosh 的移動是畫面自己造的。',
  digitalFormat: '格式',
  digitalFormats: {
    webcam: '網路攝影機',
    call: '視訊通話',
    minidv: 'MiniDV',
    web: '早期網路影片',
    mosh: 'Datamosh',
    cdrom: 'CD-ROM',
  } satisfies Record<DigitalFormat, string>,
  digitalFormatDesc: {
    webcam: '網路攝影機（320 × 240）：昏暗的房間裡增益拉滿——偏暗、藍綠、雜訊很多、黑色變灰。',
    call: '視訊通話（352 × 288、每秒 10 格）：臉打太亮、偏暖、降噪抹成塑膠臉，常常掉資料。',
    minidv:
      'MiniDV（720 × 480、4:1:1、交錯）：家用 DV 拍白天戶外——乾淨偏冷、畫質高，偶爾磁帶掉訊的方塊。',
    web: '早期網路影片（320 × 240）：位元很少，方塊與色帶很明顯；關鍵影格之後幾格慢慢補上細節。',
    mosh: 'Datamosh：大多數關鍵影格被丟掉，鮮豔的顏色被拖著流開。',
    cdrom:
      'CD-ROM（240 寬、每秒 12 格、方塊色）：90 年代光碟上的影片——4 × 4 的雙色方塊、一段一段的色帶。',
  } satisfies Record<DigitalFormat, string>,
  digitalCodec: '編碼',
  digitalCodecs: {
    dct: '方塊雜訊（DCT）',
    video1: '方塊色（Video 1）',
  } satisfies Record<DigitalCodec, string>,
  digitalCodecDesc: {
    dct: 'MPEG、H.263、DV 這一類：8 × 8 的方塊裡細節變糊、邊緣有蚊式雜訊。',
    video1:
      'Microsoft Video 1（1992 年的 Video for Windows）：每個 4 × 4 的方塊換成一、二或八個 15 位元色，硬的雙色邊與一段一段的色帶；沒有色彩取樣、柔化方塊的邊與 datamosh。',
  } satisfies Record<DigitalCodec, string>,
  digitalCapture: '擷取',
  digitalCamera: '相機',
  digitalCompress: '壓縮',
  interlace: '單場（只用一個圖場）',
  interlaceHint: '只留一個圖場、每一行重複兩次：斜線變成階梯。',
  fieldScan: '掃描線一行一條（240p）',
  fieldScanHint: (rows: number) =>
    `單場的每一行在映像管上畫一條掃描線（${rows} 行，行數＝擷取的高 ÷ 2）；要開著「畫面」的掃描線。`,
  alias: '鋸齒',
  aliasHint: '沒有先模糊就取樣：細紋變成摩爾紋與彩虹邊。',
  rainbow: '彩虹鋸齒',
  rainbowHint:
    '紅綠藍各差三分之一格取樣：慢慢飄的摩爾紋變成彩虹；超過 50% 再加強細節（照片要比擷取的大小細）。',
  lowLight: '低光雜訊',
  lowLightHint: '畫面越暗（看亮度的中位數），感光雜訊越強，最多 8 倍；要有感光雜訊。',
  ccd: 'CCD 的反應',
  ccdHint:
    '90 年代 3CCD 攝影機的色調：自動曝光拍得亮、亮部一色一色先爆白（膚色、天空先黃再白）、黑色浮成乳灰。',
  halo: '銳利化的寬度',
  haloHint: '白邊伸多遠：1 px 是硬邊（原本的），越寬越像便宜攝影機的軟白邊。',
  exposure: '曝光',
  exposureUnit: ' 級',
  warmth: '色溫',
  warmthHint: '＋偏暖、－偏冷。',
  digitalSaturation: '飽和度',
  black: '黑位',
  blackHint: '黑色浮起來變灰。',
  sharpen: '銳利化',
  sensorNoise: '感光雜訊',
  quality: '畫質',
  qualityHint: '越低方塊越明顯，邊緣有蚊式雜訊。',
  qualityHintVideo1: '越低越多方塊只剩一、兩色，預測影格裡沒變多少的方塊直接沿用上一張。',
  keyframe: '關鍵影格間隔',
  keyframeUnit: ' 秒',
  keyframeHint:
    '0＝每一格都是完整的一張；大於 0 時中間的影格只記變化（關鍵影格之後幾格慢慢變細），資料遺失與 datamosh 會一直留到下一個關鍵影格。',
  keyframeHintVideo1:
    '0＝每一格都是完整的一張；大於 0 時中間的影格裡沒變多少的方塊直接沿用上一張，遺失的方塊一直留到那一塊重新編碼或下一個關鍵影格。',
  keyframeSlow:
    '擷取寬度大又停在間隔的後段時，要從關鍵影格一格一格算過來，會等比較久（在背景算，算的時候照樣可以操作）。',
  loss: '資料遺失',
  lossHint: '一段一段的方塊沒收到，拿錯的內容補上。',
  mosh: 'Datamosh',
  moshHint: '關鍵影格被丟掉的機率（關鍵影格間隔要大於 0）。',
  captureWidth: '擷取寬度',
  fps: '每秒格數',
  chromaSub: '色彩取樣',
  chromaSubs: [
    '4:4:4（完整）',
    '4:2:2（橫向一半）',
    '4:2:0（四分之一）',
    '4:1:1（DV，橫向四分之一）',
  ],
  lens: '鏡頭柔焦',
  denoise: '降噪',
  tint: '色調',
  tintHint: '＋偏洋紅、－偏綠。',
  blockSmooth: '柔化方塊的邊',
  advanced: '更多設定',
  /* 2026-12-09：數位攝影在背景算（預覽上的提示、匯出的進度） */
  digitalBusy: (i: number, n: number) =>
    n > 1 ? `數位攝影處理中（${i}／${n} 格）` : '數位攝影處理中…',

  /* NTSC 訊號 */
  sectionNtsc: 'NTSC 訊號',
  ntscOn: '模擬 NTSC 訊號',
  ntscHint:
    '照 ntsc-rs 的做法模擬類比的複合訊號：顏色滲開、細節變糊、雜訊、雪花與磁頭切換。以 720 × 480 計算，比較慢。',
  tape: '磁帶速度',
  tapes: {
    none: '不模擬磁帶',
    sp: 'SP（標準）',
    lp: 'LP（2 倍）',
    ep: 'EP（3 倍）',
  } satisfies Record<TapeSpeed, string>,
  tapeHint: '錄得越久的速度，畫面越糊、顏色越晚出現。',
  smear: '亮度拖影',
  bleed: '色彩錯位',
  bleedHint: '顏色往右（負數往左）偏幾個取樣。',
  signalNoise: '訊號雜訊',
  snow: '雪花',
  wave: '邊緣波動',
  chromaLoss: '色彩脫落',
  chromaLossHint: '隨機幾條掃描線沒有顏色。',
  headSwitch: '磁頭切換雜訊（畫面最下面）',
  tracking: '追蹤雜訊（畫面最下面）',
  ringing: '振鈴（邊緣旁的波紋）',

  /* Screen Loop */
  sectionLoop: 'Screen Loop',
  loopOn: '攝影機拍電視（畫面隧道）',
  loopOnHint:
    '攝影機對著播放自己畫面的電視拍：畫面裡一層一層縮進去，每一層多套一次整個效果。在預覽上拖曳綠點移動消失點。',
  loopNeedsPhoto: '要先放照片。',
  loopCost: (n: number) =>
    `每一格要畫 ${n + 1} 次，層數越多越慢。播放中與拖曳消失點時是簡化的預覽（最多 3 層），停下來之後與匯出照設定的層數。`,
  depth: '層數',
  loopZoom: '每一層的大小',
  vanish: '消失點',
  vanishReset: '回到中間',
  vanishText: (x: number, y: number) => {
    const part = (v: number, neg: string, pos: string) =>
      v === 0 ? '' : `${v < 0 ? neg : pos} ${Math.abs(v)}%`;
    const t = [part(x, '左', '右'), part(y, '上', '下')].filter(Boolean).join('、');
    return t || '正中間';
  },
  vanishHandle: (text: string) => `Screen Loop 的消失點：${text}（方向鍵移動，Shift 移動得多）`,
  roll: '角度',
  rollHint: '電視相對攝影機轉了幾度；每一層再轉一次，隧道變成螺旋。',
  shake: '手持晃動',
  push: '推進',
  pushHint: '動畫裡從設定的大小往前推（＋）或往後拉（－）。',
  spin: '旋轉',
  spinHint: '動畫裡攝影機轉多少度。',
  soft: '柔化',
  loopColor: '色彩',
  loopColorHint: '＋偏暖、－偏冷，每一層累積。',
  gain: '亮度',
  gainHint: '每一層乘一次：低於 100% 越裡面越暗、高於越亮。',
  key: '亮度鍵',
  keyHint: '照片亮的地方蓋在隧道上面，主體保持實心。',
  keyInvert: '亮度鍵反過來',
  keyInvertHint: '改成照片暗的地方蓋在上面、隧道從亮的地方透出來（亮的背景、暗的主體時用）。',
  seamless: '無縫循環',
  seamlessHint: '動作出去再回來、晃動照動畫的長度重複，GIF 接回開頭時不會跳。',

  /* 比較原圖 */
  compare: '比較原圖',
  compareAria: '比較原圖：預覽左邊是效果、右邊是原圖',
  compareHint: '預覽的左邊是效果、右邊是原圖（拖曳分割線調整；只影響預覽，不影響匯出）。',
  compareNeedsPhoto: '放了照片之後才能比較。',
  compareLine: '比較的分割線（左右方向鍵移動）',
  compareLeft: '效果',
  compareRight: '原圖',

  degree: '°',

  /* 使用方式 */
  usage: [
    '放一張照片（選檔、拖到視窗裡、或直接貼上），在預覽上拖曳移動、滾輪或兩指縮放，調整要拍到的範圍。',
    '寫下字幕（每個場景最多兩行，空一行換下一個場景）與左上角的文字；右上角可以是播放時間、監視器的日期時間或頻道，也可以加上攝影機的日期戳記。',
    '「磨損度」決定畫面壞得多嚴重：越高色差、撕裂、掉訊與雜訊越多；色調、弧面、暗角與各種效果也可以調。',
    '「樣子」一鍵換一組調好的效果；「映像管」加上螢光粉遮罩與光暈，「數位攝影」先用網路攝影機、MiniDV、CD-ROM 影片這類數位攝影機與編碼拍（方塊雜訊、方塊色、datamosh），「NTSC 訊號」模擬類比訊號的滲色與雜訊，「Screen Loop」是攝影機拍電視的畫面隧道。預覽上方的「比較原圖」可以左右對照。',
    '預覽「錄影帶」一直在播，PNG 存的是目前這一格（暫停就能挑一格）；「GIF 動畫」是匯出 GIF、APNG、WebP 的影格：場景依序換、字幕一個字一個字打出來，可以加上轉台的開場與關機的收尾。',
    '照片與設定會自動儲存在這個瀏覽器；也可以從「專案」選單存成專案檔，帶到別台電腦。',
  ],
} as const;
