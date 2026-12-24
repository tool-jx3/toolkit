/**
 * 拍方塊立體標題的範本縮圖（src/tools/block-title/thumbs/<編號>.webp）。改了範本、材質或字形就重拍（約 20 秒）：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/block-title-thumbs.mjs [編號]…
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const only = process.argv.slice(2);
const out = new URL('../src/tools/block-title/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡跑：換成這個範本、等字型讀好、拍下來 */
async function shoot(id) {
  const g = window.__block;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  g.edit((d) => Object.assign(d, g.lists.SAMPLES.find((s) => s.id === id).data()));
  await wait(60);
  while (g.shown.busy) await wait(25);
  await wait(60);
  const { stage } = g.studio();
  const ratio = stage.ratio(g.now());
  const [w, h] = ratio > 4 / 3 ? [400, Math.round(400 / ratio)] : [Math.round(300 * ratio), 300];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  g.lease.busy = true;
  stage.shoot(c.getContext('2d'), w, h, g.now());
  g.lease.busy = false;
  return c.toDataURL('image/webp', 0.88);
}

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
await page.goto(`http://localhost:${PORT}/tools/block-title/`);
await page.waitForFunction(() => window.__block?.studio() && !window.__block.shown.busy);
const ids = await page.evaluate(() => window.__block.lists.SAMPLES.map((s) => s.id));
/* 全部拍完才寫檔，免得開發伺服器看到新檔就重新整理 */
const made = [];
for (const id of ids.filter((v) => !only.length || only.includes(v)))
  made.push([id, await page.evaluate(shoot, id)]);
await browser.close();
for (const [id, url] of made)
  writeFileSync(new URL(`${id}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
console.log(`拍好 ${made.length} 張`);
