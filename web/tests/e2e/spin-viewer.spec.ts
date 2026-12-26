/** 旋轉立繪：拖著轉、放圖、切開三視圖、影片、表情、匯出的網頁與動圖、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { encodePng } from '../../src/core/encode/png';
import { bytesOf, download, openPlayerHtml, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'spin-viewer';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const pick = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const player = (page: Page) => page.getByTestId('spin-play');
const pause = async (page: Page) => {
  await player(page).getByRole('button', { name: '暫停' }).click();
  await expect(player(page)).toHaveAttribute('data-playing', 'false');
};
/** 每個角度都做好了 */
const settled = (page: Page) =>
  expect(page.getByTestId('spin-below')).toContainText('左右拖角色', { timeout: 60_000 });

/** 只有角色、背景透明：比對顏色的時候不要有罩子的反光 */
const bare = async (page: Page) => {
  await tab(page, '展示');
  await pick(page, '只有角色');
  await tab(page, '素材');
};

type Color = [number, number, number];
const RED: Color = [220, 50, 50];
const GREEN: Color = [50, 170, 80];
const BLUE: Color = [60, 90, 220];
/** 一到三個站著的人：每個人一種顏色，背景透明或白色 */
async function people(name: string, colors: Color[], white = false) {
  const [each, h] = [160, 320];
  const w = each * colors.length;
  const data = new Uint8ClampedArray(w * h * 4);
  if (white) data.fill(255);
  for (let y = 20; y < 300; y++)
    for (let x = 0; x < w; x++) {
      const i = Math.floor(x / each);
      if (Math.abs((x % each) - each / 2) < (y < 80 ? 24 : 40))
        data.set([...colors[i]!, 255], (y * w + x) * 4);
    }
  return { name, mimeType: 'image/png', buffer: Buffer.from(await encodePng(data, w, h)) };
}
/** 檢視器中間（或別的位置）的顏色 */
const colorAt = (page: Page, x = 0.5, y = 0.6) =>
  page.locator('.sv-view').evaluate(
    (c, [px, py]) => {
      const e = c as HTMLCanvasElement;
      return [...e.getContext('2d')!.getImageData(e.width * px!, e.height * py!, 1, 1).data];
    },
    [x, y],
  );
const close = (c: number[], want: number[], gap = 30) =>
  want.every((v, i) => Math.abs(c[i]! - v) <= gap);
const seeColor = (page: Page, want: Color) =>
  expect.poll(async () => close(await colorAt(page), want), { timeout: 30_000 }).toBe(true);
const jump = (page: Page, name: string) =>
  player(page).getByRole('button', { name, exact: true }).click();

test('檢視器：拖著轉、八個方向、鍵盤、自動轉與速度', async ({ page }) => {
  const errors = await openTool(page, ID);
  await expect(player(page)).toHaveAttribute('data-shown', 'yes', { timeout: 30_000 });
  await settled(page);
  await pause(page);
  await jump(page, '背面');
  await expect(player(page)).toHaveAttribute('data-angle', '180');
  await jump(page, '正面');
  await expect(player(page)).toHaveAttribute('data-angle', '0');
  const view = player(page).locator('.sv-view');
  const b = (await view.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 60, b.y + b.height / 2, { steps: 6 });
  /* 停一下再放開：不會繼續滑 */
  await page.waitForTimeout(150);
  await page.mouse.up();
  const angle = async () => Number(await player(page).getAttribute('data-angle'));
  const dragged = await angle();
  expect(dragged).toBeGreaterThan(20);
  expect(dragged).toBeLessThan(90);
  await view.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(angle).toBe(dragged + 3);
  await page.keyboard.press('Home');
  await expect(player(page)).toHaveAttribute('data-angle', '0');
  await page.keyboard.press('Space');
  await expect(player(page)).toHaveAttribute('data-playing', 'true');
  await jump(page, '2 倍速');
  await expect(player(page).getByRole('button', { name: '2 倍速' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(angle).toBeGreaterThan(10);
  expect(errors).toEqual([]);
});

test('放立繪：正面、側面、背面在自己的角度和原圖一樣', async ({ page }) => {
  const errors = await openTool(page, ID);
  await bare(page);
  const input = page.locator('input[type=file]');
  /* 從後面放起：放好的欄位會換成縮圖，前面的位置不變 */
  await input.nth(2).setInputFiles(await people('背.png', [BLUE], true));
  await expect(page.getByTestId('spin-below')).toBeAttached();
  await expect(page.getByText('還沒有正面的圖，所以先顯示內建的人物。')).toBeVisible();
  await input.nth(1).setInputFiles(await people('側.png', [GREEN]));
  await expect(page.getByRole('radio', { name: '左邊' })).toBeVisible();
  await input.nth(0).setInputFiles(await people('正.png', [RED]));
  await expect(page.getByText('還沒有正面的圖')).toHaveCount(0);
  await settled(page);
  await pause(page);
  for (const [name, c] of [
    ['朝右', GREEN],
    ['背面', BLUE],
    ['正面', RED],
  ] as const) {
    await jump(page, name);
    await seeColor(page, c);
  }
  expect(errors).toEqual([]);
});

test('一張三視圖切成三個人；順序不對可以換', async ({ page }) => {
  const errors = await openTool(page, ID);
  await bare(page);
  await btn(page, '一張三視圖').click();
  await pick(page, '正面、背面、側面');
  await page
    .getByRole('button', { name: '三視圖' })
    .locator('xpath=ancestor-or-self::*[.//input[@type="file"]][1]')
    .locator('input[type=file]')
    .first()
    .setInputFiles(await people('三視圖.png', [RED, BLUE, GREEN], true));
  await expect(page.getByText('切成 3 個人').first()).toBeVisible();
  await settled(page);
  await pause(page);
  await jump(page, '背面');
  await seeColor(page, BLUE);
  await jump(page, '朝左');
  await seeColor(page, GREEN);
  expect(errors).toEqual([]);
});

/** 2 秒轉一圈、錄 3 秒：身上的色塊跟著轉 */
const film = (page: Page) =>
  page.evaluate(async () => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [160, 240];
    const g = c.getContext('2d')!;
    const rec = new MediaRecorder(c.captureStream(30), {
      mimeType: 'video/webm',
      videoBitsPerSecond: 4e6,
    });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    const paint = (t: number) => {
      const a = (t / 2) * Math.PI * 2;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 160, 240);
      g.fillStyle = Math.cos(a) > 0 ? '#dc3232' : '#3c5adc';
      g.fillRect(50, 20, 60, 200);
      g.fillStyle = '#101010';
      if (Math.cos(a) > 0) g.fillRect(74 + Math.sin(a) * 24, 40, 12, 60);
    };
    paint(0);
    rec.start();
    const from = performance.now();
    await new Promise<void>((ok) => {
      const timer = setInterval(() => {
        const t = (performance.now() - from) / 1000;
        paint(t);
        if (t > 3) {
          clearInterval(timer);
          ok();
        }
      }, 25);
    });
    rec.stop();
    await new Promise((ok) => {
      rec.onstop = ok;
    });
    return [...new Uint8Array(await new Blob(parts).arrayBuffer())];
  });

test('轉圈的影片：自動找一圈、抽圖、去背；專案檔存了再開還在', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, ID);
  await bare(page);
  const bytes = await film(page);
  await pick(page, '轉圈影片或很多張圖');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '轉圈.webm', mimeType: 'video/webm', buffer: Buffer.from(bytes) });
  await expect(page.getByTestId('spin-frames')).toContainText('有 72 張', { timeout: 60_000 });
  const end = Number(await page.getByRole('spinbutton', { name: '到第幾秒轉完一圈' }).inputValue());
  expect(end).toBeGreaterThan(1.7);
  expect(end).toBeLessThan(2.3);
  await settled(page);
  await pause(page);
  await jump(page, '背面');
  await seeColor(page, BLUE);
  await jump(page, '正面');
  await seeColor(page, RED);
  /* 白色的背景去掉了 */
  expect((await colorAt(page, 0.03, 0.1))[3]).toBe(0);
  await page.getByRole('spinbutton', { name: '第幾張是正面' }).fill('37');
  await page.getByRole('spinbutton', { name: '第幾張是正面' }).blur();
  await seeColor(page, BLUE);
  await page.reload();
  await settled(page);
  await jump(page, '正面');
  await seeColor(page, BLUE);
  expect(errors).toEqual([]);
});

test('每個角度各一張圖：照檔名排；不到一圈就停在兩邊', async ({ page }) => {
  const errors = await openTool(page, ID);
  await bare(page);
  await pick(page, '轉圈影片或很多張圖');
  const colors = [RED, GREEN, BLUE, [230, 200, 40] as Color];
  await page
    .locator('input[type=file][multiple]')
    .setInputFiles(
      await Promise.all([2, 0, 3, 1].map((i) => people(`角度${i * 5}.png`, [colors[i]!]))),
    );
  await expect(page.getByTestId('spin-frames')).toContainText('有 4 張');
  await settled(page);
  await pause(page);
  await jump(page, '朝右');
  await seeColor(page, GREEN);
  await jump(page, '朝左');
  await seeColor(page, [230, 200, 40]);
  await page.getByRole('spinbutton', { name: '一共轉了幾度' }).fill('90');
  await page.getByRole('spinbutton', { name: '一共轉了幾度' }).blur();
  await expect(player(page).getByRole('button', { name: '背面', exact: true })).toHaveCount(0);
  await jump(page, '朝右');
  await seeColor(page, [230, 200, 40]);
  expect(errors).toEqual([]);
});

test('表情：點一下換、轉開變回來；匯出的網頁離線也一樣，OBS 裡只有角色', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, ID);
  await bare(page);
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await people('正.png', [RED]));
  await seeColor(page, RED);
  await tab(page, '畫面');
  await pick(page, '36 張');
  await pick(page, '480 px');
  await tab(page, '表情');
  await btn(page, '加一個表情').click();
  await page.getByRole('textbox', { name: '表情的名字' }).fill('開心');
  await page
    .getByRole('tabpanel')
    .locator('input[type=file]')
    .first()
    .setInputFiles(await people('笑.png', [GREEN]));
  await expect(player(page).getByRole('button', { name: '開心' })).toBeVisible();
  await settled(page);
  const check = async (root: ReturnType<Page['locator']>) => {
    await root.locator('.sv-view').click();
    await expect(root).toHaveAttribute('data-face', '0');
    await seeColor(page, GREEN);
    await root.getByRole('button', { name: '背面', exact: true }).click();
    await expect(root).toHaveAttribute('data-angle', '180');
    await expect(root).toHaveAttribute('data-face', '-1');
    await root.getByRole('button', { name: '開心' }).click();
    await seeColor(page, GREEN);
    await expect(root).toHaveAttribute('data-angle', '0');
    await root.getByRole('button', { name: '原本' }).click();
    await seeColor(page, RED);
  };
  await check(player(page));
  const html = await openPlayerHtml(page, 'spin-html');
  expect(html).not.toMatch(/src="https?:/);
  const root = page.locator('.sv');
  await expect(root).toHaveAttribute('data-shown', 'yes');
  await check(root);
  await page.route('**/player.html?clean', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html?clean');
  await expect(root).toHaveAttribute('data-shown', 'yes');
  await expect(root).toHaveAttribute('data-playing', 'true');
  await expect(page.getByRole('button')).toHaveCount(0);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
    'rgba(0, 0, 0, 0)',
  );
  expect(errors).toEqual([]);
});

test('有背景的圖：說明怎麼辦；左右擺', async ({ page }) => {
  await openTool(page, ID);
  const w = 120;
  const h = 200;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++)
    data.set([(i * 37) % 256, (i * 91) % 256, (i * 53) % 256, 255], i * 4);
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '照片.png',
      mimeType: 'image/png',
      buffer: Buffer.from(await encodePng(data, w, h)),
    });
  await expect(page.getByTestId('spin-below')).toContainText('背景不是單一顏色');
  await btn(page, '拿掉').first().click();
  await settled(page);
  await tab(page, '畫面');
  await pick(page, '只在正面左右擺');
  await expect(player(page).getByRole('button', { name: '背面', exact: true })).toHaveCount(0);
  await expect(player(page).getByRole('button', { name: '朝左前' })).toBeVisible();
});

test('匯出：動圖、停住的圖、每個方向的 ZIP', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await openTool(page, ID);
  await tab(page, '畫面');
  await pick(page, '36 張');
  await pick(page, '480 px');
  await settled(page);
  await pick(page, '動圖');
  const seconds = page.getByRole('spinbutton', { name: '動圖一圈幾秒' });
  await seconds.fill('1');
  await seconds.blur();
  await tab(page, '匯出');
  const result = page.getByTestId('export-result').first();
  for (const [format, head] of [
    ['WebP', '52494646'],
    ['GIF', '47494638'],
  ] as const) {
    await pick(page, format);
    await btn(page, `匯出 ${format}`).click();
    const link = result.getByRole('link', { name: '下載' });
    await expect(result).toContainText('20 格', { timeout: 90_000 });
    const bytes = await bytesOf(await download(page, () => link.click()));
    expect(bytes.subarray(0, 4).toString('hex')).toBe(head);
    await result.getByRole('button').first().click();
  }
  await pick(page, '停住的圖');
  await btn(page, '匯出 PNG').click();
  await expect(result).toContainText('.png', { timeout: 30_000 });
  const zip = await bytesOf(await download(page, () => btn(page, '每個方向各一張（ZIP）').click()));
  expect(zip.subarray(0, 2).toString()).toBe('PK');
  expect(zip.includes(Buffer.from('朝左前'))).toBe(true);
  expect(errors).toEqual([]);
});

test('展示盒：換搭配、名牌、取景與縮放；匯出的網頁也一樣，OBS 裡後面透明', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, ID);
  await tab(page, '畫面');
  await pick(page, '36 張');
  await pick(page, '480 px');
  await settled(page);
  await pause(page);
  await tab(page, '展示');
  const looks = page.getByRole('tabpanel').getByRole('list').first().getByRole('button');
  await expect(looks).toHaveCount(14);
  const zoom = () => player(page).getAttribute('data-zoom').then(Number);
  const before = await colorAt(page, 0.03, 0.1);
  await looks.nth(4).click();
  await expect.poll(() => colorAt(page, 0.03, 0.1)).not.toEqual(before);
  await page.getByRole('textbox', { name: '名字' }).fill('月影');
  await pick(page, '臉部');
  await expect.poll(zoom).toBeGreaterThan(2);
  const use = async (root: ReturnType<Page['locator']>) => {
    const near = () => root.getAttribute('data-zoom').then(Number);
    await root.getByRole('button', { name: '全身', exact: true }).click();
    await expect.poll(near).toBe(1);
    await root.getByRole('button', { name: '放大' }).click();
    await expect.poll(near).toBeGreaterThan(1);
    await root.getByRole('button', { name: '縮小' }).click();
    await expect.poll(near).toBe(1);
    await root.getByRole('button', { name: '半身', exact: true }).click();
    await expect.poll(near).toBeGreaterThan(1);
  };
  await use(player(page));
  const html = await openPlayerHtml(page, 'spin-html');
  expect(html).not.toMatch(/(src|href)="https?:/);
  const root = page.locator('.sv');
  await expect(root).toHaveAttribute('data-shown', 'yes');
  await expect.poll(async () => (await colorAt(page, 0.03, 0.1))[3]).toBe(255);
  await use(root);
  await page.route('**/player.html?clean', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html?clean');
  await expect(root).toHaveAttribute('data-shown', 'yes');
  expect((await colorAt(page, 0.03, 0.1))[3]).toBe(0);
  expect(errors).toEqual([]);
});

test('展示架：放兩個角色，各轉各的；重新整理還在，匯出網頁與動圖', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await openTool(page, ID);
  const put = btn(page, '把現在的角色放上去');
  const list = page.getByRole('tabpanel').getByRole('list', { name: '架子上的角色' });
  for (const [i, name] of ['月影', '阿爾瓦'].entries()) {
    await tab(page, '素材');
    await page
      .getByRole('tabpanel')
      .getByRole('listitem')
      .nth(i * 4)
      .getByRole('button')
      .click();
    await settled(page);
    await tab(page, '展示架');
    await put.click({ timeout: 60_000 });
    await expect(list.getByRole('listitem')).toHaveCount(i + 1, { timeout: 30_000 });
    await page.getByRole('textbox', { name: '名字' }).fill(name);
  }
  const angles = async (root: ReturnType<Page['locator']>) =>
    (await root.getAttribute('data-angles'))!.split(',').map(Number);
  const use = async (root: ReturnType<Page['locator']>) => {
    await expect(root).toHaveAttribute('data-shown', 'yes', { timeout: 30_000 });
    await root.getByRole('button', { name: '都轉回正面' }).click();
    await expect(root).toHaveAttribute('data-angles', '0,0');
    /* 拖右邊那一個，左邊的不動 */
    const b = (await root.locator('.sv-view').boundingBox())!;
    await page.mouse.move(b.x + b.width * 0.7, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.7 + 40, b.y + b.height / 2, { steps: 5 });
    await page.waitForTimeout(150);
    await page.mouse.up();
    const [left, right] = await angles(root);
    expect(left).toBe(0);
    expect(right).toBeGreaterThan(10);
    await root.getByRole('button', { name: '月影' }).click();
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await angles(root))[0]).toBe(5);
    await root.getByRole('button', { name: '一起轉' }).click();
    await expect.poll(async () => (await angles(root))[0]).toBeGreaterThan(15);
    const [a, c] = await angles(root);
    expect(a).toBe(c);
  };
  await use(player(page));
  await page.reload();
  await tab(page, '展示架');
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(player(page)).toHaveAttribute('data-shown', 'yes', { timeout: 30_000 });
  /* 動圖 */
  await tab(page, '匯出');
  await expect(page.getByRole('radio', { name: '整個展示架' })).toBeChecked();
  await pick(page, '動圖');
  const seconds = page.getByRole('spinbutton', { name: '動圖一圈幾秒' });
  await seconds.fill('1');
  await seconds.blur();
  await pick(page, 'GIF');
  await btn(page, '匯出 GIF').click();
  await expect(page.getByTestId('export-result').first()).toContainText('20 格', {
    timeout: 90_000,
  });
  await page.getByRole('radio', { name: '檢視器' }).click();
  const html = await openPlayerHtml(page, 'spin-html');
  expect(html).not.toMatch(/(src|href)="https?:/);
  await use(page.locator('.sv'));
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await settled(page);
  if (await player(page).getByRole('button', { name: '暫停' }).count()) await pause(page);
  await jump(page, '朝右前');
  await expect(player(page)).toHaveAttribute('data-angle', '45');
});
