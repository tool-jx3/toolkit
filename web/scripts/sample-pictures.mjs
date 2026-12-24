/**
 * 拍「還沒有內容時給人看的成品圖」（src/tools/<id>/sample*.webp）：打開做好的網站，按範例的按鈕，拍預覽的那一塊。
 * 改了範例、或工具畫出來的樣子變了就重拍：
 *   npm run build && npx http-server dist -p 8123 -c-1 -s    # 另一個終端機
 *   node scripts/sample-pictures.mjs [工具]…                  # 不寫就全部，約 1 分鐘
 */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '8123';
const WIDTH = 1280;
const only = process.argv.slice(2);
const use = (p) => p.getByTestId('sample-use').first().click();
const button = (name) => (p) => p.getByRole('button', { name, exact: true }).first().click();
const tab = (name) => (p) => p.getByRole('tab', { name, exact: true }).click();
const steps =
  (...list) =>
  async (p) => {
    for (const f of list) await f(p);
  };
const wait = (ms) => (p) => p.waitForTimeout(ms);

/** [工具, 按什麼, 拍哪一塊（canvas 直接取像素）, 檔名, 等多久] */
const SHOTS = [
  ['ai-fail', use, '[data-testid=meme-canvas]'],
  ['polaroid', use, '[data-testid=polaroid-canvas]'],
  ['review-grid', use, '[data-testid=card-canvas]'],
  ['char-chart', use, '[data-testid=quad-canvas]'],
  [
    'char-chart',
    steps(use, wait(800), (p) => p.getByText('關係圖', { exact: true }).first().click()),
    '[data-testid=rel-canvas]',
    'sample-relation',
  ],
  ['card-print', use, '[data-testid=cards-canvas]'],
  ['token-maker', use, '[data-testid=token-canvas]'],
  ['vhs-frame', use, '[data-testid=vhs-canvas]'],
  ['gif-combiner', use, '[data-testid=gc-canvas]'],
  ['pl-profile', use, 'canvas[data-kind]'],
  ['rpg-screenshot', use, '[data-testid=rpg-canvas]'],
  ['image-split', use, '[data-stage-sheet]'],
  ['log-converter', use, '[data-testid=preview-frame]'],
  ['illust-touchup', button('用範例圖試試'), 'main canvas'],
  ['line-boil', button('用範例圖'), 'main canvas'],
  ['log-stats', button('看範例'), 'main canvas'],
  [
    'map-fx',
    steps(button('示範演出'), wait(1500), button('完成的樣子')),
    '[data-testid=fx-canvas]',
  ],
  [
    'map-fx',
    steps(button('示範演出'), wait(1500), tab('進階 3D')),
    '[data-testid=walk-canvas]',
    'sample-walk',
  ],
  [
    'screenshot-fx',
    steps(button('示範演出'), wait(1500), button('完成的樣子')),
    '[data-testid=fx-canvas]',
  ],
  [
    'novel-book',
    steps(
      button('放進範例'),
      wait(1500),
      ...[1, 2].map(() => (p) => p.keyboard.press('ArrowLeft')),
    ),
    '[data-testid=book-view]',
  ],
  [
    'book-shelf',
    steps(button('放進範例'), (p) => p.getByRole('radio', { name: '書架圖' }).click()),
    '[data-testid=shelf-canvas]',
  ],
  [
    'emotion-maker',
    steps(button('加入預設表情'), wait(500), button('合輯圖')),
    '[data-testid=sheet-canvas]',
  ],
  [
    'relation-chart',
    steps(button('開啟範例…'), (p) => p.getByTestId('samples').getByText('故事人物').click()),
    '[data-testid=chart]',
  ],
  [
    'table-buttons',
    steps(button('載入範例'), wait(500), tab('按鈕圖'), wait(500), (p) =>
      p
        .getByRole('button', { name: /NPC 的心情/ })
        .first()
        .click(),
    ),
    '[data-testid=button-preview]',
  ],
  ['ccfolia-batch', button('填入範例'), '[data-testid=preview]'],
];

const browser = await chromium.launch();
/** trim：截畫面拍的，四邊切掉一點（邊框與半個像素的白邊） */
const toWebp = async (page, src, trim) => {
  const url = await page.evaluate(
    async ([from, max, cut]) => {
      const img = new Image();
      img.src = from;
      await img.decode();
      const w = img.width - cut * 2;
      const h = img.height - cut * 2;
      const k = Math.min(1, max / w);
      const c = document.createElement('canvas');
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, cut, cut, w, h, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.82);
    },
    [src, WIDTH, trim],
  );
  return Buffer.from(url.split(',')[1], 'base64');
};
async function shoot([id, act, target, name = 'sample', ms = 2500]) {
  const ctx = await browser.newContext({
    locale: 'zh-TW',
    colorScheme: 'light',
    viewport: { width: 1280, height: 1000 },
    deviceScaleFactor: 1.5,
  });
  const page = await ctx.newPage();
  try {
    await page.goto(`http://127.0.0.1:${PORT}/tools/${id}/`, { waitUntil: 'networkidle' });
    await act(page);
    await page.waitForTimeout(ms);
    const el = page.locator(target).first();
    await el.waitFor({ timeout: 15000 });
    const png = target.includes('canvas')
      ? await el.evaluate((c) => (c instanceof HTMLCanvasElement ? c.toDataURL('image/png') : null))
      : null;
    const src = png ?? `data:image/png;base64,${(await el.screenshot()).toString('base64')}`;
    const bytes = await toWebp(page, src, png ? 0 : 6);
    writeFileSync(new URL(`../src/tools/${id}/${name}.webp`, import.meta.url), bytes);
    console.log(id, name, `${Math.round(bytes.length / 1024)} kB`);
  } catch (e) {
    console.log('沒拍到', id, name, String(e).split('\n')[0]);
    process.exitCode = 1;
  } finally {
    await ctx.close();
  }
}
const queue = SHOTS.filter(([id]) => !only.length || only.includes(id));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) await shoot(s);
  }),
);
await browser.close();
