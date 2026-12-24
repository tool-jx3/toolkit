/**
 * 拍手部動作參考的縮圖（web/src/tools/hand-motion/thumbs/<編號>.webp）。
 * 先開著 `npm run dev -- --port 5199`，再跑 `node scripts/hand-motion/thumbs.mjs`；
 * 後面加編號只拍那幾張（例：`g-sword Rail`）。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? 5199;
const only = process.argv.slice(2);
const out = new URL('../../src/tools/hand-motion/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡畫：放大三倍再縮小，邊緣才平順 */
async function shoot(ids) {
  const { shotAt, doc, stage, clips } = window.__hand;
  const [w, h, big] = [224, 126, 3];
  const { dollOf } = await import('/tools/hand-motion/model.ts');
  const d = { ...doc(), lineWidth: 150, folds: 40 };
  const can = document.createElement('canvas');
  [can.width, can.height] = [w, h];
  const x = can.getContext('2d');
  x.imageSmoothingQuality = 'high';
  return ids.map((id) => {
    const c = clips.find((v) => v.id === id);
    const shot = shotAt({ ...d, clip: id }, c.best);
    const [yaw, pitch] = c.view;
    const look = stage().frameLook([shot], { yaw, pitch, fov: 28 }, w / h);
    const pic = stage().shoot({
      kind: 'doll',
      doc: dollOf(d),
      figures: [],
      look,
      width: w * big,
      height: h * big,
      shot,
    });
    x.clearRect(0, 0, w, h);
    x.drawImage(pic, 0, 0, w, h);
    return can.toDataURL('image/webp', 0.82);
  });
}

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
await page.goto(`http://localhost:${PORT}/tools/hand-motion/`);
await page.waitForFunction(() => window.__hand?.ready());
/* 轉自原作的動作要另外下載 */
await page.evaluate(() => window.__hand.clip('Rest'));
await page.waitForFunction(() => window.__hand.ready() && window.__hand.doc().clip === 'Rest');
await page.evaluate(() => window.__hand.stage().view.stop());
const ids = (await page.evaluate(() => window.__hand.clips.map((c) => c.id))).filter(
  (id) => !only.length || only.includes(id),
);
for (let i = 0; i < ids.length; i += 8) {
  const part = ids.slice(i, i + 8);
  const urls = await page.evaluate(shoot, part);
  urls.forEach((url, k) => {
    writeFileSync(new URL(`${part[k]}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
  });
}
await browser.close();
console.log(`拍好 ${ids.length} 張`);
