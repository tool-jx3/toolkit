/**
 * 拍立體技能特效的縮圖（src/tools/skill-fx/ 的 thumbs.webp：現成的特效；choices.webp：動作與光紋；都是一列 10 個的大圖）。改了引擎或特效的資料就重拍：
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
const urls = await page.evaluate(async () => {
  /* 沒有開整個頁面，先補上 React 外掛要的東西 */
  window.$RefreshReg$ = () => {};
  window.$RefreshSig$ = () => (type) => type;
  window.__vite_plugin_react_preamble_installed__ = true;
  const { SAMPLES, SHEET_COLUMNS } = await import('/tools/skill-fx/gallery.ts');
  const { choices, CHOICE_COLUMNS } = await import('/tools/skill-fx/choices.ts');
  const { paintThumb, THUMB } = await import('/tools/skill-fx/clip.ts');
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  /* 畫兩倍大再縮小，邊緣才順 */
  const one = make(THUMB.width * 2, THUMB.height * 2);
  const shoot = (list, columns) => {
    const sheet = make(columns * THUMB.width, Math.ceil(list.length / columns) * THUMB.height);
    const g = sheet.getContext('2d');
    g.imageSmoothingQuality = 'high';
    for (const [i, { spell, at }] of list.entries()) {
      paintThumb(one.getContext('2d'), spell, at);
      const x = (i % columns) * THUMB.width;
      const y = Math.floor(i / columns) * THUMB.height;
      g.drawImage(one, x, y, THUMB.width, THUMB.height);
    }
    return sheet.toDataURL('image/webp', 0.8);
  };
  return {
    thumbs: shoot(
      SAMPLES.map((s) => ({ spell: s.spell(), at: s.play[2] })),
      SHEET_COLUMNS,
    ),
    choices: shoot(choices(), CHOICE_COLUMNS),
  };
});
await browser.close();
for (const [name, url] of Object.entries(urls))
  writeFileSync(
    new URL(`../src/tools/skill-fx/${name}.webp`, import.meta.url),
    Buffer.from(url.split(',')[1], 'base64'),
  );
console.log('拍好了');
