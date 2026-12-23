import type { EndingId, InkId, NibId, PaperId } from './model';

export const INK_LABEL: Record<InkId, string> = {
  pen: '鋼筆',
  brush: '毛筆',
  pencil: '鉛筆',
  chalk: '粉筆',
  blood: '血',
  gold: '金墨',
  neon: '霓虹',
  ember: '燒出來的字',
  magic: '魔法光',
  frost: '手指擦過',
};
export const PAPER_LABEL: Record<PaperId, string> = {
  none: '透明',
  letter: '信紙',
  old: '舊紙',
  burnt: '燒過的紙',
  lined: '筆記本',
  grid: '稿紙',
  board: '黑板',
  wall: '牆壁',
  glass: '起霧的玻璃',
  night: '深色底',
};
export const NIB_LABEL: Record<NibId, string> = {
  none: '不顯示',
  fountain: '鋼筆',
  quill: '羽毛筆',
  brush: '毛筆',
  pencil: '鉛筆',
  chalk: '粉筆',
  wand: '魔杖',
};
export const ENDING_LABEL: Record<EndingId, string> = {
  stay: '留著',
  fade: '淡出',
  wipe: '擦掉',
  unwrite: '收回去',
  smoke: '化成煙',
};
export const S = {
  name: '手寫動畫',
  usage: [
    '打字就會一筆一筆寫出來，漢字照真正的筆順；換任何字型都可以，上傳的字型也行。',
    '假名、英文、符號沒有筆順資料，照字的形狀推估，順序可能和真的寫法不同。',
    '想要自己的筆跡就切到「自己寫」，在手寫板上用滑鼠、手指或觸控筆寫，會照你寫的速度重播。',
    '墨、紙、筆分開選。「起霧的玻璃」配「手指擦過」，字會把霧擦掉。',
    '背景選「透明」可以疊在 CCFOLIA 的畫面上，匯出用 WebP 或 APNG；GIF 沒有半透明，光暈與粉筆的顆粒會變硬。',
    '收尾選「淡出、擦掉、收回去、化成煙」就能一直循環；選「留著」適合只播一次，最後停在寫好的樣子。',
  ],
} as const;
