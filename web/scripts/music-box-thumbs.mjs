/**
 * 拍音樂盒的縮圖（src/tools/music-box/thumbs/*.webp）。改了盒子、材質、小人偶、背景或範本就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/music-box-thumbs.mjs [sample|shape|wood|figure|back]… [編號]…
 * 沒有顯示卡時全部約 1 分鐘。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const only = process.argv.slice(2);
const out = new URL('../src/tools/music-box/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
await page.routeWebSocket(/.*/, () => undefined);
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
await page.goto(`http://localhost:${PORT}/tools/music-box/index.html`);
await page.waitForSelector('[data-testid=box][data-ready]', { timeout: 60_000 });
const shots = await page.evaluate(async (only) => {
  const at = '/tools/music-box/';
  const [M, { BoxStage }, { momentAt, paintMoment }, { planOf }, { SAMPLES, sampleDoc }] =
    await Promise.all([
      import(`${at}model.ts`),
      import(`${at}stage.ts`),
      import(`${at}scene.ts`),
      import(`${at}offline.ts`),
      import(`${at}samples.ts`),
    ]);
  const list = [
    ...SAMPLES.map((s) => ['sample', s.id]),
    ...M.SHAPES.map((s) => ['shape', s]),
    ...M.WOODS.map((s) => ['wood', s]),
    ...M.FIGURES.filter((s) => !['none', 'own'].includes(s)).map((s) => ['figure', s]),
    ...M.BACKS.filter((s) => s !== 'clear').map((s) => ['back', s]),
  ].filter(([kind, id]) => !only.length || only.includes(kind) || only.includes(id));
  const stage = new BoxStage();
  const made = [];
  for (const [kind, id] of list) {
    const base = { ...M.initialDoc(), back: 'plain', backColor: '#e9e4da', star: 'none' };
    const d = {
      sample: () => sampleDoc(SAMPLES.find((s) => s.id === id)),
      shape: () => ({ ...base, shape: id, figure: 'none' }),
      wood: () => ({ ...base, wood: id, figure: 'none', zoom: 125, yaw: 28, pitch: 32 }),
      figure: () => ({ ...base, figure: id, shape: 'round', zoom: 1 }),
      back: () => ({ ...base, back: id, zoom: 62 }),
    }[kind]();
    stage.update(d, { lidImage: null, figureImage: null, font: 'serif', fonts: 0 });
    const [w, h] = kind === 'sample' ? [360, 202] : [168, 168];
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const plan = planOf(d);
    /* 有好幾個音正在飛的那一刻 */
    const t = kind === 'sample' ? plan.secAt(Math.min(10, plan.last * 0.4)) + 0.25 : plan.secAt(0);
    const big = document.createElement('canvas');
    if (kind === 'figure') {
      /* 拍大張，再裁出小人偶 */
      Object.assign(d, { zoom: 130, yaw: 0, pitch: 16 });
      stage.update(d, { lidImage: null, figureImage: null, font: 'serif', fonts: 0 });
      big.width = 900;
      big.height = 900;
      const m = momentAt(d, plan, t);
      paintMoment(big.getContext('2d'), stage, d, 900, 900, m, { t: 0 });
      g.drawImage(big, 330, 350, 240, 240, 0, 0, w, h);
    } else {
      big.width = w * 2;
      big.height = h * 2;
      paintMoment(big.getContext('2d'), stage, d, w * 2, h * 2, momentAt(d, plan, t), { t });
      g.imageSmoothingQuality = 'high';
      g.drawImage(big, 0, 0, w, h);
    }
    made.push([`${kind}-${id}`, c.toDataURL('image/webp', 0.86)]);
  }
  return made;
}, only);
for (const [name, url] of shots)
  writeFileSync(new URL(`${name}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
console.log(`拍好 ${shots.length} 張`);
