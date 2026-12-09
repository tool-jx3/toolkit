/**
 * core/vtt：VTT（線上桌遊平台）用的地圖資料——從地圖圖片求格線、自動牆、視線、`.dd2vtt` 匯出。
 * 全部是純函式（像素陣列、座標進，數字、陣列出），Node 可以直接測；畫布的事（重取樣、畫出來）由工具自己做。
 *
 * - gridfit.ts：兩個參考點 → 格寬、偏移；重取樣成整數格的範圍與大小；放參考點。
 * - gridscan.ts：從圖片找格線（自動偵測）、在大約的格線附近對準（參考 CyberDelaai/gridmap-ui）。
 * - trace.ts：遮罩的外框（沿像素的邊走成環）。
 * - simplify.ts：折線與環的簡化（Ramer–Douglas–Peucker）。
 * - autowall.ts：黑白地城的自動牆、點房間地板產生周圍的牆（參考 Santoro-Capital-UG/gridwallvtt）。
 * - network.ts：牆的端點焊接、最近的一段、切開、開門、切換種類、找縫與補縫、接成折線。
 * - sight.ts：從一點看出去的範圍（視線多邊形）、兩點之間有沒有被擋。
 * - uvtt.ts：Universal VTT（`.dd2vtt`）的 JSON、裁切到匯出範圍。
 *
 * ```ts
 * const fit = fitFromCorners(a, b, 10, 8, true);            // 兩個交點隔 10 × 8 格
 * const plan = resamplePlan(fit!, img.width, img.height, 100, true);
 * const { barriers } = wallsFromImage(rgba, w, h, { threshold: 105 });
 * const poly = sightPolygon(torch, barriers, { range: 6 * 72 });
 * const file = buildUvtt({ width, height, pixelsPerGrid: 100, barriers, lamps, image: dataUrl });
 * ```
 */
export * from './autowall';
export * from './gridfit';
export * from './gridscan';
export * from './network';
export * from './sight';
export * from './simplify';
export * from './trace';
export * from './types';
export * from './uvtt';
