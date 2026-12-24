/**
 * 拍 3D 建模用語圖解的小圖（src/tools/modeling-terms/thumbs.webp，一排 10 張的一張大圖，順序和 TERMS 一樣）。
 * 加、刪、換順序，或改了示範之後重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/modeling-terms-thumbs.mjs
 */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const WORKERS = 3;
const [W, H, COLS] = [160, 110, 10];
const URL_ = `http://localhost:${PORT}/tools/modeling-terms/index.html`;
const browser = await chromium.launch();

/** 在頁面裡跑：拍第 k 個、k + n 個、k + 2n 個…，每個都是做完的樣子 */
async function shoot({ k, n, W, H }) {
  const from = (f) => import(`/tools/modeling-terms/${f}.ts`);
  const [{ TERMS }, stageMod, { DEMOS }, { BACKDROP }] = await Promise.all(
    ['terms/index', 'stage', 'demos/index', 'kit'].map(from),
  );
  const stage = new stageMod.TermStage(document.createElement('canvas'));
  stage.hush(true);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const out = [];
  for (let i = k; i < TERMS.length; i += n) {
    const t = TERMS[i];
    const demo = DEMOS[t.id];
    stage.load(t.id, Object.fromEntries((t.knobs ?? []).map((x) => [x.id, x.value])));
    stage.setWire(demo.wire !== false);
    ctx.fillStyle = BACKDROP;
    ctx.fillRect(0, 0, W, H);
    stage.shoot(ctx, W, H, demo.shot ?? stageMod.lengthOf(demo) - stageMod.HOLD - 0.05);
    out.push([i, c.toDataURL('image/png')]);
  }
  return out;
}
async function run(k) {
  const page = await browser.newPage();
  await page.goto(URL_);
  const list = await page.evaluate(shoot, { k, n: WORKERS, W, H });
  await page.close();
  return list;
}
const shots = (await Promise.all(Array.from({ length: WORKERS }, (_, k) => run(k)))).flat();
const page = await browser.newPage();
const data = await page.evaluate(
  async ({ shots, W, H, COLS }) => {
    const c = document.createElement('canvas');
    c.width = W * COLS;
    c.height = H * Math.ceil(shots.length / COLS);
    const ctx = c.getContext('2d');
    for (const [i, url] of shots) {
      const img = new Image();
      img.src = url;
      await img.decode();
      ctx.drawImage(img, (i % COLS) * W, Math.floor(i / COLS) * H);
    }
    return c.toDataURL('image/webp', 0.62);
  },
  { shots, W, H, COLS },
);
await browser.close();
const bytes = Buffer.from(data.split(',')[1], 'base64');
writeFileSync(new URL('../src/tools/modeling-terms/thumbs.webp', import.meta.url), bytes);
console.log(`${shots.length} 張，${Math.round(bytes.length / 1024)} kB`);
