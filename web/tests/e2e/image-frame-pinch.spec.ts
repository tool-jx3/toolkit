/**
 * 共用的「圖片放進框」（ImageFrameDialog）的觸控手勢（內部改善，2026-12：兩指縮放換成共用的 createPointerGesture）。
 * CDP 的 Input.dispatchTouchEvent 送真的觸控（瀏覽器產生觸控的指標事件，和手機上一樣）：
 * - 兩指捏合以開始時兩指的中點縮放（中點不在框的中心：中點下的那一點不動）、兩指一起移動時跟著中點平移；
 * - 放開一指：剩下的那一指從目前的位置接著拖（倍率不變）；
 * - 第三指放上、移動、放開都不影響捏合（以前放開第三指會結束捏合）；兩指碰在一起時倍率不會變成 0；
 * - 蓋滿模式的上下限（1～4 倍）：捏過頭停在 4 倍、往回捏馬上跟著變、捏到底停在 1 倍（不露出透明）；
 * - 自由比例：用手指拖框的邊角改範圍，之後一指拖曳、兩指縮放照常。
 * 用 pair-maker（一般模式：沒有上下限；圓形格子 1：1、不限比例的圖片）與 lock-screen（蓋滿模式，最大 4 倍）。
 */
import { type CDPSession, expect, type Locator, type Page, test } from '@playwright/test';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';

const urlOf = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;
/** ImageFrameDialog 的框四周留的邊（檢視區 px） */
const MARGIN = 28;

test.use({ viewport: { width: 1280, height: 900 }, hasTouch: true });

async function open(page: Page, id: string, heading: string, query = '') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(`${urlOf(id)}${query}`);
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  return errors;
}

/** 四色圖（左上紅、右上藍、左下綠、右下黃） */
async function quad(name: string, w: number, h: number) {
  const C = [
    [200, 40, 40, 255],
    [40, 80, 200, 255],
    [40, 160, 60, 255],
    [230, 200, 40, 255],
  ];
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      px.set(C[(x < w / 2 ? 0 : 1) + (y < h / 2 ? 0 : 2)], (y * w + x) * 4);
  return { name, mimeType: 'image/png', buffer: Buffer.from(await encodePng(px, w, h)) };
}

/** 選檔（pickFiles 用動態的 input） */
async function choose(page: Page, trigger: Locator, f: Awaited<ReturnType<typeof quad>>) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), trigger.click()]);
  await chooser.setFiles(f);
}

interface Finger {
  x: number;
  y: number;
  id: number;
}
/** CDP 的觸控：touchStart／touchMove 列出按著的手指，touchEnd 列出放開的手指 */
const touchOf =
  (cdp: CDPSession) => (type: 'touchStart' | 'touchMove' | 'touchEnd', fingers: Finger[]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: fingers.map((f) => ({ x: f.x, y: f.y, id: f.id, radiusX: 1, radiusY: 1 })),
    });

/** 檢視區的 data-placement：縮放（蓋滿＝1）、x、y（框寬、框高為 1）、轉了幾個 90° */
const placementOf = async (view: Locator) =>
  ((await view.getAttribute('data-placement')) ?? '').split(',').map(Number);

/**
 * 等檢視區的位置到（縮放、x、y 各差 0.005 以內）：觸控的 pointermove 是連續的事件，畫面（data-placement）晚一點才更新
 */
async function expectPlacement(view: Locator, zoom: number, x: number, y: number) {
  const at = (i: number) => async () => (await placementOf(view))[i];
  await expect.poll(at(0), { message: '縮放' }).toBeCloseTo(zoom, 2);
  await expect.poll(at(1), { message: 'x' }).toBeCloseTo(x, 2);
  await expect.poll(at(2), { message: 'y' }).toBeCloseTo(y, 2);
  expect((await placementOf(view))[3]).toBe(0);
}

/** 比例固定的框（在檢視區置中、四周留 MARGIN）在螢幕上的中心與寬高 */
async function frameOnScreen(view: Locator, aspect: number) {
  const b = await view.boundingBox();
  if (!b) throw new Error('沒有檢視區');
  const vw = await view.evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
  const k = b.width / vw;
  const vh = b.height / k;
  const w = Math.min(vw - MARGIN * 2, (vh - MARGIN * 2) * aspect);
  return { cx: b.x + b.width / 2, cy: b.y + b.height / 2, width: w * k, height: (w / aspect) * k };
}

test('兩指捏合以開始時的中點縮放、跟著中點平移；放開一指接著拖；第三指不理；兩指碰在一起時倍率不是 0（一般模式）', async ({
  page,
}) => {
  const errors = await open(page, 'pair-maker', '角色介紹圖產生器', '?t=duo-sheet');
  await page.locator('[data-region="left/profile"]').first().click();
  await choose(
    page,
    page.getByRole('button', { name: '頭像：選擇圖片' }),
    await quad('q.png', 400, 200),
  );
  const dialog = page.getByRole('dialog', { name: '裁切圖片' });
  const view = dialog.getByTestId('frame-view');
  await expect(view).toHaveAttribute('data-placement', '1.000,0.0000,0.0000,0');
  /* 同蓋滿模式那一項：對話框的進場動畫跑完才量框的位置，動畫中量到的中心偏低，捏的中點就跟著偏 */
  await dialog.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)),
  );
  const f = await frameOnScreen(view, 1);
  /* 中點在框的右上方（不在框的中心） */
  const M = { x: Math.round(f.cx + f.width * 0.2), y: Math.round(f.cy - f.height * 0.15) };
  const mx = (M.x - f.cx) / f.width;
  const my = (M.y - f.cy) / f.height;
  const touch = touchOf(await page.context().newCDPSession(page));
  const near = (zoom: number, x: number, y: number) => expectPlacement(view, zoom, x, y);

  /* 兩指距離 80 → 160：放大 2 倍；中點下的那一點不動（圖片中心從框的中心離中點遠一倍：x＝mx－2mx） */
  await touch('touchStart', [{ x: M.x - 40, y: M.y, id: 0 }]);
  await touch('touchStart', [
    { x: M.x - 40, y: M.y, id: 0 },
    { x: M.x + 40, y: M.y, id: 1 },
  ]);
  for (const d of [50, 60, 70, 80])
    await touch('touchMove', [
      { x: M.x - d, y: M.y, id: 0 },
      { x: M.x + d, y: M.y, id: 1 },
    ]);
  await near(2, -mx, -my);
  /* 兩指一起往右下 (12, 18)：跟著中點平移，倍率不變 */
  await touch('touchMove', [
    { x: M.x - 68, y: M.y + 18, id: 0 },
    { x: M.x + 92, y: M.y + 18, id: 1 },
  ]);
  await near(2, -mx + 12 / f.width, -my + 18 / f.height);
  /* 放開一指：剩下的那一指從目前的位置接著拖（往右 20、往上 10） */
  await touch('touchEnd', [{ x: M.x + 92, y: M.y + 18, id: 1 }]);
  await touch('touchMove', [{ x: M.x - 48, y: M.y + 8, id: 0 }]);
  await near(2, -mx + 32 / f.width, -my + 8 / f.height);
  await touch('touchEnd', [{ x: M.x - 48, y: M.y + 8, id: 0 }]);
  const [, x1, y1] = await placementOf(view);

  /* 第三指放上、移動、放開都不影響捏合：放開後兩指再張開一倍 → 4 倍，中點下的那一點仍不動 */
  const C0 = { x: M.x, y: M.y + 90, id: 2 };
  await touch('touchStart', [{ x: M.x - 40, y: M.y, id: 0 }]);
  await touch('touchStart', [
    { x: M.x - 40, y: M.y, id: 0 },
    { x: M.x + 40, y: M.y, id: 1 },
  ]);
  await touch('touchStart', [{ x: M.x - 40, y: M.y, id: 0 }, { x: M.x + 40, y: M.y, id: 1 }, C0]);
  await touch('touchMove', [
    { x: M.x - 40, y: M.y, id: 0 },
    { x: M.x + 40, y: M.y, id: 1 },
    { ...C0, x: C0.x + 30, y: C0.y + 30 },
  ]);
  await near(2, x1, y1);
  await touch('touchEnd', [{ ...C0, x: C0.x + 30, y: C0.y + 30 }]);
  for (const d of [50, 60, 70, 80])
    await touch('touchMove', [
      { x: M.x - d, y: M.y, id: 0 },
      { x: M.x + d, y: M.y, id: 1 },
    ]);
  await near(4, mx + (x1 - mx) * 2, my + (y1 - my) * 2);
  await touch('touchEnd', [
    { x: M.x - 80, y: M.y, id: 0 },
    { x: M.x + 80, y: M.y, id: 1 },
  ]);

  /* 兩指碰在一起：距離算 1 px，倍率 4 ÷ 80（以前會變成 0、圖片不見） */
  await touch('touchStart', [{ x: M.x - 40, y: M.y, id: 0 }]);
  await touch('touchStart', [
    { x: M.x - 40, y: M.y, id: 0 },
    { x: M.x + 40, y: M.y, id: 1 },
  ]);
  await touch('touchMove', [
    { x: M.x, y: M.y, id: 0 },
    { x: M.x, y: M.y, id: 1 },
  ]);
  await touch('touchEnd', [
    { x: M.x, y: M.y, id: 0 },
    { x: M.x, y: M.y, id: 1 },
  ]);
  await expect.poll(async () => (await placementOf(view))[0]).toBeCloseTo(4 / 80, 3);
  await expect(dialog.getByTestId('frame-output')).toHaveText('180 × 180 px');
  /* 回到初始、套用照常 */
  await dialog.getByRole('button', { name: '回到初始' }).click();
  await expect(view).toHaveAttribute('data-placement', '1.000,0.0000,0.0000,0');
  await dialog.getByRole('button', { name: '套用' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('[data-slot="left.profile"] img')).toBeVisible();
  expect(errors).toEqual([]);
});

test('蓋滿模式的上下限：捏過頭停在 4 倍、往回捏馬上跟著變、捏到底停在 1 倍（不露出透明）', async ({
  page,
}) => {
  const errors = await open(page, 'lock-screen', '鎖定畫面訊息產生器');
  await page.getByRole('tab', { name: '手機畫面' }).click();
  await page
    .getByRole('group', { name: '桌布照片載入區' })
    .locator('input[type=file]')
    .setInputFiles(await quad('quad.png', 800, 600));
  const dialog = page.getByRole('dialog', { name: '裁切桌布' });
  const view = dialog.getByTestId('frame-view');
  await expect(view).toHaveAttribute('data-placement', '1.000,0.0000,0.0000,0');
  /* 對話框的進場動畫（淡入＋上移，介面質感第一批）跑完才量：動畫中量到的中心比停下來的位置低幾 px，捏的中心就偏了 */
  await dialog.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)),
  );
  const b = (await view.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const c = { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
  const touch = touchOf(await page.context().newCDPSession(page));
  const pinchTo = (d: number) =>
    touch('touchMove', [
      { x: c.x - d, y: c.y, id: 0 },
      { x: c.x + d, y: c.y, id: 1 },
    ]);
  await touch('touchStart', [{ x: c.x - 30, y: c.y, id: 0 }]);
  await touch('touchStart', [
    { x: c.x - 30, y: c.y, id: 0 },
    { x: c.x + 30, y: c.y, id: 1 },
  ]);
  /* 30 → 300：10 倍，停在上限 4 倍；滑桿也是 400% */
  for (const d of [60, 120, 200, 300]) await pinchTo(d);
  await expect(view).toHaveAttribute('data-placement', '4.000,0.0000,0.0000,0');
  await expect(dialog.getByRole('spinbutton', { name: '縮放' })).toHaveValue('400');
  /* 往回捏到 75：從開始時算 2.5 倍（不用先捏回超過上限的那一段） */
  await pinchTo(75);
  await expect(view).toHaveAttribute('data-placement', '2.500,0.0000,0.0000,0');
  /* 捏到 10：三分之一倍，停在下限 1 倍 */
  await pinchTo(20);
  await pinchTo(10);
  await expect(view).toHaveAttribute('data-placement', '1.000,0.0000,0.0000,0');
  await touch('touchEnd', [
    { x: c.x - 10, y: c.y, id: 0 },
    { x: c.x + 10, y: c.y, id: 1 },
  ]);
  /* 一指拖曳仍夾在範圍內：橫的圖放進直的框，往右下拖只有左右會動（上下沒有空隙可以露出透明） */
  await touch('touchStart', [{ x: c.x, y: c.y, id: 0 }]);
  await touch('touchMove', [{ x: c.x + 5, y: c.y + 60, id: 0 }]);
  await touch('touchEnd', [{ x: c.x + 5, y: c.y + 60, id: 0 }]);
  await expect(view).toHaveAttribute('data-placement', /^1\.000,0\.0[0-9]+,0\.0000,0$/);
  expect((await placementOf(view))[1]).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('自由比例：手指拖框的邊角改範圍，之後一指拖曳、兩指縮放照常', async ({ page }) => {
  const errors = await open(page, 'pair-maker', '角色介紹圖產生器', '?t=pattern-banner');
  await page
    .getByRole('group', { name: '輸入項目' })
    .getByRole('button', { name: '圖片', exact: true })
    .click();
  await choose(
    page,
    page.getByRole('button', { name: '圖片：選擇圖片' }),
    await quad('q.png', 400, 200),
  );
  const dialog = page.getByRole('dialog', { name: '裁切圖片（不限比例）' });
  const view = dialog.getByTestId('frame-view');
  const out = dialog.getByTestId('frame-output');
  /* 一開始框＝整張圖 */
  await expect(out).toHaveText('400 × 200 px');
  const touch = touchOf(await page.context().newCDPSession(page));
  /* 右下角往左上拖：範圍變小（原圖的 px） */
  const se = (await dialog.locator('[data-frame-handle="se"]').boundingBox()) ?? {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  };
  const h = { x: Math.round(se.x + se.width / 2), y: Math.round(se.y + se.height / 2) };
  await touch('touchStart', [{ ...h, id: 0 }]);
  for (const k of [1, 2, 3, 4])
    await touch('touchMove', [{ x: h.x - k * 20, y: h.y - k * 10, id: 0 }]);
  await touch('touchEnd', [{ x: h.x - 80, y: h.y - 40, id: 0 }]);
  await expect(out).not.toHaveText('400 × 200 px');
  const [w1, h1] = ((await out.textContent()) ?? '').match(/\d+/g)?.map(Number) ?? [];
  expect(w1).toBeLessThan(400);
  expect(h1).toBeLessThan(200);
  const p1 = await placementOf(view);
  /* 一指拖曳檢視區：圖片移動、範圍不變 */
  const b = (await view.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const c = { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
  await touch('touchStart', [{ ...c, id: 0 }]);
  await touch('touchMove', [{ x: c.x + 30, y: c.y, id: 0 }]);
  await touch('touchEnd', [{ x: c.x + 30, y: c.y, id: 0 }]);
  await expect.poll(async () => (await placementOf(view))[1]).toBeGreaterThan(p1[1]);
  expect((await placementOf(view))[0]).toBeCloseTo(p1[0], 3);
  await expect(out).toHaveText(`${w1} × ${h1} px`);
  /* 兩指張開一倍：圖片放大 2 倍，框裡的原圖 px 減半 */
  await touch('touchStart', [{ x: c.x - 30, y: c.y, id: 0 }]);
  await touch('touchStart', [
    { x: c.x - 30, y: c.y, id: 0 },
    { x: c.x + 30, y: c.y, id: 1 },
  ]);
  await touch('touchMove', [
    { x: c.x - 60, y: c.y, id: 0 },
    { x: c.x + 60, y: c.y, id: 1 },
  ]);
  await touch('touchEnd', [
    { x: c.x - 60, y: c.y, id: 0 },
    { x: c.x + 60, y: c.y, id: 1 },
  ]);
  await expect.poll(async () => (await placementOf(view))[0]).toBeCloseTo(p1[0] * 2, 2);
  const [w2, h2] = ((await out.textContent()) ?? '').match(/\d+/g)?.map(Number) ?? [];
  expect(Math.abs(w2 - w1 / 2)).toBeLessThanOrEqual(1);
  expect(Math.abs(h2 - h1 / 2)).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});
