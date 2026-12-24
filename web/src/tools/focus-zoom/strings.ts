import type { FocusZoomDoc, LineKind, Ratio, SoundKind } from './model';

export const RATIO_LABEL: Record<Ratio, string> = {
  image: '和圖一樣',
  '1:1': '1:1',
  '4:5': '4:5',
  '9:16': '9:16',
  '4:3': '4:3',
  '16:9': '16:9',
};
export const BACK_LABEL: Record<FocusZoomDoc['back'], string> = {
  color: '單色',
  glow: '漸層',
  clear: '透明',
};
export const MOVE_LABEL: Record<FocusZoomDoc['move'], string> = {
  hits: '一下一下',
  slow: '慢慢逼近',
  still: '不拉近',
};
export const GROW_LABEL: Record<FocusZoomDoc['grow'], string> = {
  even: '一樣多',
  last: '越來越多',
  first: '越來越少',
};
export const SNAP_LABEL: Record<FocusZoomDoc['snap'], string> = {
  punch: '咚一下',
  bounce: '彈幾下',
  cut: '直接跳',
};
export const FLASH_LABEL: Record<FocusZoomDoc['flash'], string> = {
  none: '不要',
  white: '閃白',
  black: '閃黑',
  negative: '負片',
};
export const END_LABEL: Record<FocusZoomDoc['end'], string> = {
  cut: '直接跳回',
  back: '縮回去',
};
export const LINE_LABEL: Record<LineKind, string> = {
  sharp: '細線',
  bundle: '一束一束',
  bold: '粗尖刺',
  teeth: '塗滿尖牙',
  needle: '短針',
  beam: '放射光束',
  side: '左右流線',
  none: '不要線',
};
export const REDRAW_LABEL: Record<FocusZoomDoc['redraw'], string> = {
  '0': '不動',
  '8': '慢',
  '12': '普通',
  '24': '快',
};
export const SPOT_LABEL: Record<FocusZoomDoc['spot'], string> = {
  bottom: '下面',
  top: '上面',
  center: '中間',
  right: '右邊直書',
  left: '左邊直書',
};
export const WHEN_LABEL: Record<FocusZoomDoc['when'], string> = {
  always: '一直都在',
  last: '最後一下',
  each: '一下一行',
};
export const SOUND_LABEL: Record<SoundKind, string> = {
  none: '沒有',
  drum: '咚',
  crash: '碰',
  whoosh: '咻咚',
};
/** 點一下就放上去的字 */
export const PHRASES = [
  '大失敗',
  '大成功',
  'SAN 值歸零',
  '孤注一擲',
  '等一下！',
  '兇手就是你',
  '是你……？',
  '快逃！',
  '不對勁',
  '我就知道',
  '再骰一次',
  '全員撕卡',
  '我不要進去',
  'KP 你認真？',
  '骰子背叛了我',
  '太可愛了',
] as const;
export const S = {
  name: '集中線放大動畫',
  usage: [
    '在「圖片」放一張圖，再按預覽上面的「對準哪裡」，點一下要放大的地方，通常是臉或眼睛。放開就會播給你看。',
    '「現成的效果」一點就換整套動作、線和字的樣子；不會動到你的圖、對準的地方和打好的字。',
    '「拉近」決定咚幾下、隔多久、放大多少。「最後停多久」留長一點，字才來得及看。',
    '去背的圖可以打開「線畫在圖的後面」，線就只出現在背景；底選「透明」可以疊在別的畫面上。',
    '字可以分好幾行。「一下一行」會跟著每一下換一行，例如三行「兇手」「就是」「你」配三下。',
    '要貼到 X、Discord 的對話用 GIF 或 MP4；放進 CCFOLIA 用 WebP 或 APNG。MP4 可以加上每一下的聲音。',
    'GIF 太大時，把匯出的倍率調小，或把「拉近」的時間縮短。',
    '畫面會快速閃動，尤其是閃白、負片。放給別人看之前，先確認有沒有人怕閃光。',
  ],
} as const;
