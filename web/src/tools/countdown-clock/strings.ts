import type { BurstId, SceneId, ShapeId, UnitId, ZoneId } from './clock/spec';
import type { OccasionId } from './model';

export const S = {
  name: '直播倒數時鐘',
  usage: [
    '在「時間」按「跨年」，或自己填日期與時刻。農曆新年、聖誕節、開團也可以倒數。',
    '在「畫面」挑場景與形狀：圓形、橫長放在直播畫面的角落，「整個畫面」可以當等待畫面。',
    '在「放進 OBS」複製網址，貼到 OBS 的「瀏覽器」來源，寬度與高度照旁邊寫的填。背景本來就是透明的。',
    '把控制面板的網址加到 OBS 的停駐視窗，就能先測試歸零的樣子，觀眾看不到面板。',
    '時鐘照跑 OBS 的那台電腦的時間走。開台前請確認電腦的時間是自動校正的。',
  ],
  passed: '這個時刻已經過了，時鐘會直接顯示歸零後的樣子。',
  goal: (when: string, left: string) => `這台電腦的 ${when} 歸零，還有 ${left}。`,
  copied: '已複製時鐘的網址，請貼到 OBS「瀏覽器」來源的「網址」。',
  panelCopied: '已複製控制面板的網址，請貼到 OBS 的「自訂瀏覽器停駐視窗」。',
  fontLocal: '跑 OBS 的電腦也要裝這個字型。',
  fontInherit: '照場景',
  fontInheritHint: '每個場景配好的字型。',
  panelNote:
    '在 OBS 的選單「停駐視窗」選「自訂瀏覽器停駐視窗」，名稱自己取，網址貼上面這一條。按一下就能測試歸零，也能調整提早幾秒，觀眾看不到這個面板。',
  offlineHow:
    '在 OBS 的「瀏覽器」來源勾「本機檔案」選這個檔。它連不到控制面板；要測試時，在來源上按右鍵選「互動」，按鍵盤的 1（從場景變化開始）、2（從大數字開始）、3（歸零），按 0 換回來。',
  offlineNote: '字型載不到，檔案裡沒有附；沒有網路時會用電腦上的字型。',
} as const;

export const SCENE_LABEL: Record<SceneId, string> = {
  sea: '海上日出',
  peak: '雲海日出',
  city: '城市煙火',
  shrine: '雪中鳥居',
  lantern: '天燈',
  cracker: '鞭炮',
  tree: '聖誕樹',
  circle: '魔法陣',
  gears: '齒輪鐘',
  eye: '星辰歸位',
  candle: '百物語',
  plain: '素色',
};
/** 選到這個場景時的說明：最後一段與歸零時會怎樣 */
export const SCENE_NOTE: Record<SceneId, string> = {
  sea: '太陽慢慢升出海面，歸零時放出光芒。',
  peak: '太陽從山後升起，雲海染成金色。',
  city: '高塔一節一節亮上去，歸零時煙火齊放。',
  shrine: '石燈籠一盞一盞點亮，太陽從鳥居中間升起。',
  lantern: '天燈越來越多，歸零時一起升空。',
  cracker: '引線往上燒，歸零時整串炸開。',
  tree: '燈泡一顆一顆亮，歸零時點亮樹頂的星星。',
  circle: '法陣一筆一筆畫完，歸零時發動。',
  gears: '指針慢慢走到十二點，歸零時噴出蒸汽。',
  eye: '星星排成一直線，眼睛睜開，觸手伸出來。',
  candle: '十根蠟燭一根一根熄掉，歸零後亮起鬼火。',
  plain: '重點色從下面慢慢漲滿。',
};
export const SHAPE_LABEL: Record<ShapeId, string> = {
  round: '圓形',
  wide: '橫長',
  full: '整個畫面',
};
export const BURST_LABEL: Record<BurstId, string> = {
  rings: '波紋',
  confetti: '彩帶',
  fireworks: '煙火',
  petals: '花瓣',
  none: '不要',
};
export const UNIT_LABEL: Record<UnitId, string> = { colon: '01:23:45', words: '1小時23分45秒' };
export const ZONE_LABEL: Record<ZoneId, string> = {
  local: '跑 OBS 的電腦',
  'Asia/Taipei': '台灣、香港、新加坡',
  'Asia/Tokyo': '日本、韓國',
  'Asia/Bangkok': '泰國、越南',
  'Australia/Sydney': '雪梨',
  'Europe/London': '倫敦',
  'Europe/Paris': '巴黎、柏林',
  'America/New_York': '紐約、多倫多',
  'America/Los_Angeles': '洛杉磯、溫哥華',
  UTC: '世界標準時間（UTC）',
};
export const OCCASION_LABEL: Record<OccasionId, string> = {
  newYear: '跨年',
  lunar: '農曆新年',
  xmas: '聖誕節',
  halloween: '萬聖節',
  session: '今晚八點開團',
};
