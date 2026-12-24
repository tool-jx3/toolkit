/** 史萊姆捏捏樂：範本與隨機、戳與轉動、鍵盤、肚子裡的圖、錄影、圖片與動圖、整組動作、玩家與 OBS 的網頁、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import {
  bytesOf,
  canvasPrint,
  download,
  nextStep,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

const ID = 'slime-squish';
const CANVAS = 'slime-canvas';
test.use({ actionTimeout: 20_000, contextOptions: { reducedMotion: 'reduce' } });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

interface Doc {
  title: string;
  look: { body: string; clear: number; core: string; colorA: string };
  take: { ticks: number; steps: number[][] } | null;
  from: string;
  move: string;
  laps: number;
  picture: unknown;
  play: { goal: number; goalText: string; lines: string };
}
interface Slime {
  doc(): Doc;
  edit(f: (d: Doc) => void): void;
  view(): { cam: { yaw: number; zoom: number }; hand: string };
  rig(): { toy: { busy(): boolean; calm(): boolean } } | null;
}
type Win = { __slime: Slime };
const doc = (page: Page) => page.evaluate(() => (window as unknown as Win).__slime.doc());
const view = (page: Page) => page.evaluate(() => (window as unknown as Win).__slime.view());
const busy = (page: Page) =>
  page.evaluate(() => (window as unknown as Win).__slime.rig()?.toy.busy() ?? false);
const print = (page: Page) => canvasPrint(page, CANVAS);
async function ready(page: Page) {
  await page.waitForFunction(() => Boolean((window as unknown as Win).__slime?.rig()));
  /* 畫好了：正中間不是透明的 */
  await expect
    .poll(
      () =>
        page.getByTestId(CANVAS).evaluate((e) => {
          const c = e as HTMLCanvasElement;
          const x = c.getContext('2d');
          return x?.getImageData(c.width >> 1, Math.round(c.height * 0.6), 1, 1).data[3] ?? 0;
        }),
      { timeout: 40_000 },
    )
    .toBeGreaterThan(60);
}
async function open(page: Page) {
  const errors = await openTool(page, ID);
  await ready(page);
  return errors;
}
/** 畫布上的一點（0～1） */
async function spot(page: Page, x: number, y: number) {
  const r = await page.getByTestId(CANVAS).boundingBox();
  if (!r) throw new Error('沒有畫布');
  return { x: r.x + r.width * x, y: r.y + r.height * y };
}
async function save(page: Page, format: string) {
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('範本、隨機配一隻、復原；換造型、質感、配色', async ({ page }) => {
  const errors = await open(page);
  await button(page, '焦糖布丁').click();
  await expect.poll(async () => (await doc(page)).title).toBe('焦糖布丁');
  await nextStep(page);
  await page.getByTestId('slime-random').click();
  await expect.poll(async () => (await doc(page)).title).not.toBe('焦糖布丁');
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect.poll(async () => (await doc(page)).title).toBe('焦糖布丁');
  /* 自己改過才問 */
  await radio(page, '骷髏頭');
  expect((await doc(page)).look.body).toBe('skull');
  await button(page, '獨眼凝膠怪').click();
  await expect(page.getByRole('alertdialog').or(page.getByRole('dialog'))).toContainText(
    '會換掉現在的造型',
  );
  await page.keyboard.press('Escape');
  expect((await doc(page)).look.body).toBe('skull');

  await tab(page, '質感');
  let last = await print(page);
  for (const [name, by] of [
    ['液態金屬', 'radio'],
    ['水藍', 'button'],
  ] as const) {
    await page.getByRole(by, { name, exact: true }).click();
    await expect.poll(() => print(page), { timeout: 20_000 }).not.toBe(last);
    last = await print(page);
  }
  const d = await doc(page);
  expect([d.look.clear, d.look.colorA]).toEqual([0, '#4fb4f0']);
  expect(errors).toEqual([]);
});

test('按住身體會陷下去、放開鬆手；拖曳空白轉動；鍵盤', async ({ page }) => {
  const errors = await open(page);
  const still = await print(page);
  const on = await spot(page, 0.5, 0.6);
  await page.mouse.move(on.x, on.y);
  await page.mouse.down();
  await expect.poll(() => busy(page)).toBe(true);
  await expect.poll(() => print(page), { timeout: 20_000 }).not.toBe(still);
  const yaw = (await view(page)).cam.yaw;
  await page.mouse.up();
  expect(await busy(page)).toBe(false);
  expect((await view(page)).cam.yaw).toBe(yaw);
  const off = await spot(page, 0.05, 0.1);
  await page.mouse.move(off.x, off.y);
  await page.mouse.down();
  await page.mouse.move(off.x + 60, off.y, { steps: 3 });
  await page.mouse.up();
  expect((await view(page)).cam.yaw).not.toBe(yaw);
  await button(page, '轉回正面').click();
  expect((await view(page)).cam.yaw).toBe(yaw);

  await page.getByTestId(CANVAS).focus();
  await page.keyboard.press('2');
  expect((await view(page)).hand).toBe('pull');
  await page.keyboard.press('ArrowRight');
  expect((await view(page)).cam.yaw).toBe(yaw + 8);
  await page.keyboard.press('+');
  expect((await view(page)).cam.zoom).toBeGreaterThan(1);
  await page.keyboard.down(' ');
  await expect.poll(() => busy(page)).toBe(true);
  await page.keyboard.up(' ');
  expect(await busy(page)).toBe(false);
  expect(errors).toEqual([]);
});

test('肚子裡放自己的圖', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() =>
    (window as unknown as Win).__slime.edit((d) => {
      d.look.clear = 98;
    }),
  );
  await radio(page, '自己的圖');
  await page.waitForTimeout(600);
  const last = await print(page);
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d') as CanvasRenderingContext2D;
    x.fillStyle = '#c03020';
    x.fillRect(0, 0, 64, 64);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles({ name: 'map.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect.poll(async () => Boolean((await doc(page)).picture)).toBe(true);
  await expect.poll(() => print(page), { timeout: 20_000 }).not.toBe(last);
  expect(errors).toEqual([]);
});

test('錄影存成 GIF；PNG 背景透明；整組動作的 ZIP', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  await tab(page, '匯出');
  const png = await save(page, 'PNG');
  expect(png.name).toContain('草原史萊姆');
  expect(png.bytes.readUInt32BE(16)).toBe(1200);
  const alpha = await page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const x = c.getContext('2d') as CanvasRenderingContext2D;
    x.drawImage(bmp, 0, 0);
    const at = (u: number, v: number) => x.getImageData(u, v, 1, 1).data[3];
    return [at(2, 2), at(1197, 1197), at(600, 700)];
  }, png.bytes.toString('base64'));
  expect(alpha.slice(0, 2)).toEqual([0, 0]);
  expect(alpha[2]).toBeGreaterThan(150);

  await page.getByTestId('slime-tape').click();
  const on = await spot(page, 0.5, 0.6);
  await page.mouse.move(on.x, on.y);
  await page.mouse.down();
  await page.waitForTimeout(500);
  await page.mouse.move(on.x + 40, on.y - 20, { steps: 4 });
  await page.waitForTimeout(300);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await page.getByTestId('slime-tape').click();
  await expect.poll(async () => (await doc(page)).take?.steps.length ?? 0).toBeGreaterThan(2);
  expect((await doc(page)).from).toBe('take');
  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: 'GIF' }).click();
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option').first().click();
  const gif = await save(page, 'GIF');
  expect(gif.name).toContain('錄影');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');

  await radio(page, '整組動作');
  await radio(page, 'APNG');
  await page.getByRole('combobox', { name: '大小' }).click();
  await page.getByRole('option', { name: '長邊 240 px' }).click();
  const [zip] = await Promise.all([
    page.waitForEvent('download', { timeout: 150_000 }),
    page.getByTestId('slime-set').click(),
  ]);
  const names = (await readFile(await zip.path())).toString('utf8');
  for (const n of ['待機', '攻擊', '被打', '倒下', '表情/好痛.png']) expect(names).toContain(n);
  expect(errors).toEqual([]);
});

test('玩家的網頁：戳了說話、戳滿給線索；OBS 的版本透明、沒有按鈕', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() =>
    (window as unknown as Win).__slime.edit((d) => {
      d.play.goal = 2;
      d.play.goalText = '吐出一把鑰匙';
      d.play.lines = '第一句\n第二句';
    }),
  );
  await tab(page, '匯出');
  await radio(page, '玩家的網頁');
  await page.getByRole('button', { name: '試玩', exact: true }).click();
  await expect(page.getByTestId('slime-play').locator('canvas')).toBeVisible();
  await page.keyboard.press('Escape');

  const obs = await download(page, async () => {
    await page.getByTestId('slime-obs').click();
    const go = page.getByTestId('slime-obs-dialog').getByRole('button', { name: '下載 HTML' });
    await expect(go).toBeEnabled({ timeout: 20_000 });
    await go.click();
  });
  const bare = await readFile(await obs.path(), 'utf8');
  expect(bare).toContain('background:transparent');
  expect(bare).not.toContain('第一句');
  await page.keyboard.press('Escape');

  const html = await openPlayerHtml(page, 'slime-html');
  expect(html).not.toMatch(/<script[^>]+src=/);
  const canvas = page.locator('.sq-canvas');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(500);
  await canvas.focus();
  await page.keyboard.press(' ');
  await expect(page.locator('.sq-bubble')).toHaveText('第一句');
  await expect(page.locator('.sq-prize')).toBeHidden();
  await page.keyboard.press(' ');
  await expect(page.locator('.sq-prize')).toHaveText('吐出一把鑰匙');
  await button(page, '壓扁').click();
  await expect(button(page, '壓扁')).toHaveAttribute('aria-pressed', 'true');

  await page.route('**/obs.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: bare }),
  );
  await page.goto('/obs.html');
  await expect(page.locator('.sq-canvas')).toBeVisible();
  await expect(page.locator('.sq button')).toHaveCount(0);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await ready(page);
  /* 停下來之後會補一張清楚的 */
  await page.waitForTimeout(2500);
});
