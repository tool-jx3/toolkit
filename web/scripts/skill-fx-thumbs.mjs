/**
 * 拍立體技能特效的縮圖（src/tools/skill-fx/thumbs.webp：一張大圖，一列 10 個）。改了引擎或特效的資料就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/skill-fx-thumbs.mjs
 */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
await page.route('**/skill-fx-thumbs', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
);
await page.goto(`http://localhost:${PORT}/skill-fx-thumbs`);
const url = await page.evaluate(async () => {
  /* 沒有開整個頁面，先補上 React 外掛要的東西 */
  window.$RefreshReg$ = () => {};
  window.$RefreshSig$ = () => (type) => type;
  window.__vite_plugin_react_preamble_installed__ = true;
  const { SAMPLES, SHEET_COLUMNS, SHEET_ROWS } = await import('/tools/skill-fx/gallery.ts');
  const { paintThumb, THUMB } = await import('/tools/skill-fx/clip.ts');
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const sheet = make(SHEET_COLUMNS * THUMB.width, SHEET_ROWS * THUMB.height);
  /* 畫兩倍大再縮小，邊緣才順 */
  const one = make(THUMB.width * 2, THUMB.height * 2);
  const g = sheet.getContext('2d');
  g.imageSmoothingQuality = 'high';
  for (const [i, s] of SAMPLES.entries()) {
    paintThumb(one.getContext('2d'), s.spell(), s.play[2]);
    const x = (i % SHEET_COLUMNS) * THUMB.width;
    const y = Math.floor(i / SHEET_COLUMNS) * THUMB.height;
    g.drawImage(one, x, y, THUMB.width, THUMB.height);
  }
  return sheet.toDataURL('image/webp', 0.8);
});
await browser.close();
writeFileSync(
  new URL('../src/tools/skill-fx/thumbs.webp', import.meta.url),
  Buffer.from(url.split(',')[1], 'base64'),
);
console.log('拍好了');
