import type { Aim, Backdrop, Caster, Kind, SizeId } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  beam: '光束砲',
  arrows: '箭雨',
  storm: '象徵風暴',
  burst: '大爆發',
  slash: '連續斬擊',
};
export const AIM_LABEL: Record<Aim, string> = { right: '往右', left: '往左', front: '往前' };
export const BACKDROP_LABEL: Record<Backdrop, string> = {
  none: '透明',
  night: '夜空',
  speed: '集中線',
  bright: '亮色',
};
export const CASTER_LABEL: Record<Caster, string> = {
  none: '不放',
  builtin: '內建小人',
  image: '自己的立繪',
};
export const SIZE_LABEL: Record<SizeId, string> = {
  '1280x720': '1280 × 720',
  '960x540': '960 × 540',
  '640x360': '640 × 360（檔案小）',
  '800x800': '800 × 800（方形）',
};
export const S = {
  name: '必殺技演出',
  usage: [
    '在「招式」選種類和方向，填招式名；空著的字就不會出現。',
    '「角色」可以放去背的立繪，或用內建的小人；只要特效時選「不放」。',
    '背景選「透明」，就能疊在自己的場景上；放一次就停，最後會淡出。',
    '匯出 WebP、APNG 或 GIF；半透明的光要用 WebP 或 APNG，GIF 的邊緣會變硬。',
    '怕閃光的人在場時，把「閃白」和「畫面震動」關掉。',
  ],
} as const;
