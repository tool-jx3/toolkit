/**
 * 開頁時畫很多 WebGL 的工具：CI 用軟體繪圖，和別頁同時開時遇到慢的機器會超過 30 秒，
 * 所以開每一頁的 smoke（page-smoke.mjs）與分享預覽圖（share-images.mjs）都留到最後、一頁一頁開。
 * CI 的紀錄裡和別頁同時開要 10 秒以上的放這裡。
 */
export const HEAVY = new Set([
  'sakuga-fx',
  'parfait-maker',
  'terrain-block',
  'cloth-folds',
  'skill-fx',
  'game-vfx',
  'motion-capture',
  'slime-squish',
  'modeling-terms',
  'avatar-studio',
  'figure-viewer',
  'glass-light',
  'birthstone-roll',
  'hand-motion',
  'music-box',
  'gym-motion',
  'sheet-model',
  'sewing-pattern',
  'hair-strands',
  'animal-booth',
]);
