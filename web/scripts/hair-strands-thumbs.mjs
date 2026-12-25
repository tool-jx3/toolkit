/**
 * 拍頭髮模型轉髮絲的縮圖（web/src/tools/hair-strands/thumbs/<編號>.webp）。
 * 先開著 `npm run dev -- --port 5199`，再跑 `node scripts/hair-strands-thumbs.mjs`；
 * 後面加編號只拍那幾張（例：`twin full`）。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? 5199;
const only = process.argv.slice(2);
const out = new URL('../src/tools/hair-strands/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 看哪裡：左右轉幾度、拉多近、鏡頭對著多高（頭的中心是 0，頭的半徑是 1） */
const LOOK = {
  pony: [48, 9, -0.35],
  twin: [18, 9.5, -0.5],
  braid: [140, 9.5, -0.55],
  wolf: [48, 7.8, -0.15],
  short: [32, 7, 0.08],
  bob: [32, 7, 0],
  full: [24, 6.6, -0.35],
  walrus: [16, 5.4, -0.4],
  wizard: [24, 9, -0.85],
};
const [W, H] = [240, 135];

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.goto(`http://localhost:${PORT}/tools/hair-strands/`);
await page.waitForFunction(() => window.__hair?.fibers());
const list = await page.evaluate(async () =>
  (await import('/tools/hair-strands/samples.ts')).SAMPLES.map((s) => [s.id, s.kind]),
);
for (const [id, kind] of list.filter(([v]) => !only.length || only.includes(v))) {
  await page.evaluate(
    ([sample, k]) =>
      window.__hair.edit((d) => Object.assign(d, { sample, kind: k, motion: 'still' })),
    [id, kind],
  );
  await page.waitForFunction((v) => {
    const h = window.__hair;
    const hair = h.hair();
    return hair && JSON.parse(hair.key)[0] === v && h.fibers()?.hair === hair;
  }, id);
  await page.waitForTimeout(300);
  const [yaw, far, y] = LOOK[id] ?? [32, 9, -0.4];
  const url = await page.evaluate(
    ([w, h, look]) => {
      const c = document.createElement('canvas');
      [c.width, c.height] = [w, h];
      const px = window.__hair.stage().shoot(w * 2, h * 2, look, false);
      const big = document.createElement('canvas');
      [big.width, big.height] = [w * 2, h * 2];
      big.getContext('2d').putImageData(px, 0, 0);
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(big, 0, 0, w, h);
      return c.toDataURL('image/webp', 0.84);
    },
    [W, H, { yaw, pitch: 5, far, at: [0, y, 0] }],
  );
  writeFileSync(new URL(`${id}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
  console.log(id);
}
await browser.close();
