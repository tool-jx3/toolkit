/**
 * 拍遊戲大招特效的縮圖（src/tools/game-vfx/thumbs.webp：一列 10 個的大圖）。加了特效、改了取景就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/game-vfx-thumbs.mjs
 */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
await page.route('**/game-vfx-thumbs', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
);
await page.goto(`http://localhost:${PORT}/game-vfx-thumbs`);
const url = await page.evaluate(async () => {
  /* 沒有開整個頁面，先補上 React 外掛要的東西 */
  window.$RefreshReg$ = () => {};
  window.$RefreshSig$ = () => (type) => type;
  window.__vite_plugin_react_preamble_installed__ = true;
  const { EFFECTS } = await import('/tools/game-vfx/catalog.ts');
  const { SHEET_COLUMNS, SHEET_ROWS, THUMB } = await import('/tools/game-vfx/gallery.ts');
  const { clipOf, posterOf } = await import('/tools/game-vfx/clip.ts');
  const { loadFx } = await import('/tools/game-vfx/loaders.ts');
  const { initialDoc, wear } = await import('/tools/game-vfx/model.ts');
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const { width, height } = THUMB;
  const sheet = make(SHEET_COLUMNS * width, SHEET_ROWS * height);
  const g = sheet.getContext('2d');
  g.imageSmoothingQuality = 'high';
  for (const [i, e] of EFFECTS.entries()) {
    const d = initialDoc();
    wear(d, e.id);
    /* 畫三倍大再縮小，邊緣才順 */
    Object.assign(d, { width: width * 3, height: height * 3, fade: 0 });
    const clip = clipOf(d, { module: await loadFx(e.id) });
    const one = make(d.width, d.height);
    const ctx = one.getContext('2d');
    clip.render(ctx, posterOf(d) * clip.duration);
    const x = (i % SHEET_COLUMNS) * width;
    const y = Math.floor(i / SHEET_COLUMNS) * height;
    /* 墨色的特效放在淺色底上才看得到 */
    g.fillStyle = e.id === 'comic-ink-arcs' ? '#c9ccd6' : '#0b0e1c';
    g.fillRect(x, y, width, height);
    g.drawImage(one, x, y, width, height);
  }
  return sheet.toDataURL('image/webp', 0.82);
});
await browser.close();
writeFileSync(
  new URL('../src/tools/game-vfx/thumbs.webp', import.meta.url),
  Buffer.from(url.split(',')[1], 'base64'),
);
console.log('拍好了');
