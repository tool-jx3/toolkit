import type { AvatarShape, Camera, Frame, ZoneId } from './logic';
import type { Fill } from './model';

export const FRAME_LABEL: Record<Frame, string> = {
  safe: '3:1（建議）',
  exact: '5:2',
};
export const FILL_LABEL: Record<Fill, string> = {
  mirror: '左右翻面接上去',
  blur: '模糊的同一張圖',
  color: '單色',
};
export const SHAPE_LABEL: Record<AvatarShape, string> = { circle: '圓形', square: '圓角方形' };
export const CAMERA_LABEL: Record<Camera, string> = {
  island: '動態島',
  notch: '瀏海',
  hole: '中間挖孔',
  none: '沒有',
};
/** 接在「被…擋住」中間 */
export const ZONE_LABEL: Record<ZoneId, string> = {
  clock: '時間',
  signals: '訊號與電池',
  camera: '前鏡頭',
  back: '返回鍵',
  menu: '右上的按鈕',
  avatar: '頭像',
};
export type Target = 'banner' | 'guide' | 'plain' | 'compare';
export const TARGET_LABEL: Record<Target, string> = {
  banner: '橫幅（上傳用）',
  guide: '參考線，有文字（透明 PNG）',
  plain: '參考線，沒有文字（透明 PNG）',
  compare: '手機與電腦的對照圖',
};
export const TARGET_FILE: Record<Target, string> = {
  banner: 'X橫幅',
  guide: 'X橫幅-參考線',
  plain: 'X橫幅-參考線-無字',
  compare: 'X橫幅-對照圖',
};
export const S = {
  name: 'X 橫幅預覽與裁切',
  frameHint: {
    safe: '3600 × 1200，左右各 300 px 只放背景。X 選圖時照 3:1 裁，顯示中間的 5:2。',
    exact: '3000 × 1200。X 現在選圖時還是照 3:1 裁，上傳後四邊會再少一圈。',
  } satisfies Record<Frame, string>,
  squeezedHint: '關掉就看 X 改好之後、完整顯示 5:2 的樣子。',
  cameraHint: '前鏡頭的位置是估計，其他照 X 公布的版型。',
  empty: '在「位置」加上臉、Logo 或標題的位置，這裡就會告訴你有沒有被擋住。',
  narrow: '主角太靠邊了，換一張兩側背景比較多的圖會更好看。',
  usage: [
    '在「圖片」放進橫幅的圖。3:1、5:2 或其他比例都可以，圖不會上傳到網路。',
    '在「位置」拖曳預覽或用滑桿調整。斜線的地方上傳後看不到，紅色的地方在手機上會被按鈕、時間或頭像蓋住。',
    '把臉、Logo、標題框起來，下面會說哪裡被擋住；按「幫我移到看得到的地方」會自動找位置。',
    '切到「手機」「電腦」看實際的樣子，可以換成自己的頭像與名字。',
    '「匯出」存成上傳用的圖；要在別的軟體排版，就存透明的參考線，疊在最上層。',
    '尺寸照 X 的設計師 2026 年 12 月 16 日公布的 5:2 版型。X 之後可能再改，上傳後請到自己的頁面看一次。',
  ],
} as const;
