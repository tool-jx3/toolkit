/** Flash 播放與轉檔的介面文字（台灣繁中） */
import type { CropMode } from './clip';
import type { PlayerProblem, Quality } from './engine/host';
import type { SampleId } from './samples';

export const S = {
  name: 'Flash 播放與轉檔',
  usage: [
    '把 .swf 拖進來就會開始播放，遊戲也可以直接玩。分成好幾個檔的，整個資料夾壓成 ZIP 放進來。',
    '到「錄製」選幾秒、放大幾倍，按「錄下這一段」。要自己操作才會動的，用「邊玩邊錄」。',
    '錄好之後會跳到「修剪」：剪掉頭尾、裁掉不要的邊，再存成透明動圖、影片或圖片。',
    '「素材」可以把動畫裡的圖片和聲音一個一個取出來。',
  ],
  about:
    '檔案只在你的瀏覽器裡處理，不會上傳，也不會留下來；下次要再放一次。動畫想連到外面的網站時一律擋下。別人的作品請先確認可不可以拿來用。',

  /* ---- 開檔 ---- */
  dropLabel: '把 Flash 動畫（.swf）拖到這裡',
  dropButton: '選擇檔案',
  dropHint: '也可以放包成 .exe 的 Flash，或裝著好幾個檔的 ZIP。',
  dropAccept: '.swf,.exe,.zip',
  replaceLabel: '換一部動畫',
  samples: '沒有檔案？先用示範動畫試試看',
  samplesShort: '示範動畫',
  firstTime: '第一次播放要先下載播放器，約 5 MB。',
  tabs: { file: '檔案', record: '錄製', trim: '修剪', contents: '素材' },
  tabsLabel: '設定分類',
  fileSection: '這部動畫',
  which: '要播哪一個',
  info: {
    size: '畫面',
    fps: '每秒',
    length: '長度',
    version: '版本',
    frames: (n: number) => `${n} 格`,
    seconds: (s: number) => `${s < 10 ? s.toFixed(1) : Math.round(s)} 秒`,
    one: '由程式控制',
    flash: (v: number, as3: boolean) => `Flash ${v}${as3 ? '（AS3）' : ''}`,
  },
  look: '畫面',
  transparent: '背景透明',
  transparentHint: '拿掉動畫的底色，從頭播放。動畫自己畫的背景還會在。',
  quality: '線條',
  qualities: { low: '粗', medium: '中', high: '細', best: '最細' } satisfies Record<
    Quality,
    string
  >,
  qualityHint: '像素風的老遊戲選「粗」，邊緣不會糊。',
  missing: '這部動畫還要讀這些檔案，現在找不到：',
  missingMore: (n: number) => `還有 ${n} 個`,
  missingAdd: '加入檔案',
  outside: '這部動畫想連到外面的網站，已經擋下；有些內容可能不會出現。',

  /* ---- 播放 ---- */
  stage: 'Flash 動畫',
  loading: '正在準備播放器…',
  play: '播放',
  pause: '暫停',
  restart: '從頭播放',
  next: '往前一格',
  volume: '音量',
  mute: '靜音',
  unmute: '打開聲音',
  fullscreen: '全螢幕',
  still: '存現在的畫面',
  clipStage: '錄好的一段',
  keysHint: '點一下畫面就可以用鍵盤操作遊戲。',
  reopen: '重新打開',
  problems: {
    download: '播放器下載不下來。檢查網路之後再試一次。',
    unsupported: '這個瀏覽器太舊，沒辦法播放。請更新，或改用新版的 Chrome、Edge、Firefox。',
    broken: '這個檔案打不開，可能壞掉了，或不是 Flash 動畫。',
    crashed: '播放器遇到不支援的內容，停下來了。',
  } satisfies Record<PlayerProblem, string>,

  /* ---- 錄製 ---- */
  recordSection: '錄下一段',
  start: '從哪裡錄',
  starts: { begin: '從頭', now: '現在的畫面' },
  skip: '先跳過',
  seconds: '錄多久',
  wholeLoop: (s: number) => `整部動畫（${s.toFixed(1)} 秒）`,
  fps: '每秒格數',
  fpsSame: (n: number) => `和動畫一樣（${n}）`,
  scale: '大小',
  scaleOption: (k: number, w: number, h: number) => `${k} 倍（${w} × ${h}）`,
  scaleHint: 'Flash 的線條放大也不會糊。',
  record: '錄下這一段',
  recordHint: '一格一格錄，電腦慢也不會掉格。',
  liveSection: '邊玩邊錄',
  liveHint: '按下之後照常操作，要停再按一次。每秒格數和大小照上面的設定。',
  live: '開始錄',
  liveStop: '停止',
  recording: '錄製中',
  cancel: '取消',
  tooLong: (s: number) => `這個大小最多錄 ${s.toFixed(1)} 秒。`,

  /* ---- 剪輯 ---- */
  clipSection: '修剪',
  from: '從第幾格',
  to: '到第幾格',
  length: (frames: number, s: number) => `留下 ${frames} 格，${s.toFixed(2)} 秒`,
  loop: '找接得起來的結尾',
  loopFound: (n: number) => `剪到第 ${n} 格，頭尾最接得起來`,
  loopNone: '找不到和開頭夠像的一格。錄久一點，或換一個開頭再找。',
  crop: '裁切',
  crops: { none: '不裁', content: '透明的邊', own: '自己框' } satisfies Record<CropMode, string>,
  cropContentHint: '沒有透明的邊可以裁。先到「檔案」打開「背景透明」再錄。',
  cropAdjust: '調整範圍',
  cropFrame: '裁切範圍',
  cropDialog: '裁切範圍',
  sizeNow: (w: number, h: number) => `${w} × ${h} px`,

  /* ---- 匯出 ---- */
  formats: {
    mp4: { label: 'MP4', description: '影片，有聲音，沒有透明。' },
    webm: { label: 'WebM', description: '影片，有聲音，保留透明；給 OBS 用。' },
    wav: { label: 'WAV', description: '只要聲音。' },
  },
  noSound: '這一段沒有聲音。',
  noVideo: '這個瀏覽器做不出這種影片，請改用新版的 Chrome 或 Edge。',
  backdrop: '底色',
  backdropHint: '這個格式沒有透明，空的地方填這個顏色。',
  exportTitle: '匯出',
  exportFailed: '沒有匯出成功',
  tooBigVideo: '畫面太大，瀏覽器做不出來。錄小一點再試。',

  /* ---- 素材 ---- */
  contentsReading: '正在找圖片和聲音…',
  pictures: (n: number) => `圖片（${n}）`,
  sounds: (n: number) => `聲音（${n}）`,
  noPictures: '沒有點陣圖。用畫的圖形請到「錄製」放大之後存成圖片。',
  noSounds: '沒有聲音。',
  soundDownload: '下載',
  locked: (n: number) => `另外 ${n} 段用了舊的語音格式，取不出來；可以錄成影片保留。`,
  lzma: '這個檔案的壓縮方式比較特別，只能播放和錄製，取不出素材。',
  allPictures: '全部下載（ZIP）',
  shown: (n: number) => `先列出前 ${n} 張，ZIP 裡是全部。`,
  download: (name: string) => `下載「${name}」`,

  toast: {
    notFlash: '裡面沒有 Flash 動畫',
    notFlashHint: '要有 .swf，或包成 .exe 的 Flash。',
    badZip: '這個 ZIP 打不開',
    tooBig: '檔案太大，解開會超過 1 GB',
    recorded: '錄好了',
    recordFailed: '錄不起來',
    empty: '沒有錄到畫面',
    saved: '已存成 PNG',
    canvas: '畫面讀不出來',
  },
} as const;

export const SAMPLE_TEXT: Record<SampleId, { name: string; hint: string }> = {
  summon: { name: '召喚陣', hint: '慢慢轉，適合試透明背景' },
  fire: { name: '營火', hint: '火焰和火星' },
  alarm: { name: '警報', hint: '有聲音' },
  dice: { name: '擲骰子', hint: '點一下才會動，結果隨機' },
};
