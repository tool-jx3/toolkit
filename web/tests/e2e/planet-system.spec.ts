/** 架空恆星系：範本、天體、飛過去、站在地面、外觀與自己的地圖、圖片與動畫、圖卡、玩家的網頁、視覺回歸 */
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

const ID = 'planet-system';
test.use({ actionTimeout: 20_000, contextOptions: { reducedMotion: 'reduce' } });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

interface Body {
  id: string;
  name: string;
  type: string;
  host: string;
  secret: boolean;
  kind: string;
  spots: { name: string; lat: number; lon: number }[];
  map: unknown;
}
interface Doc {
  title: string;
  bodies: Body[];
  scale: string;
  move: string;
  seconds: number;
  aspect: string;
}
interface Mark {
  id: string;
  spot: number;
  x: number;
  y: number;
}
interface Planets {
  doc(): Doc;
  edit(f: (d: Doc) => void): void;
  view(): { at: string; ground: boolean; body: string };
  visit(id: string, kind: 'star' | 'body' | 'all'): void;
  load(id: string): void;
  ship(): {
    pilot: { hour(): number; cam: { yaw: number }; shot(d: Doc): unknown };
    engine: { marks(shot: unknown, aspect: number): Mark[] };
  } | null;
}
type Win = { __planets: Planets };
const doc = (page: Page) => page.evaluate(() => (window as unknown as Win).__planets.doc());
const view = (page: Page) => page.evaluate(() => (window as unknown as Win).__planets.view());
const print = (page: Page) => canvasPrint(page, 'planet-canvas');
const fly = (page: Page, id: string) =>
  page.evaluate((v) => (window as unknown as Win).__planets.visit(v, 'body'), id);
async function open(page: Page, sample = '') {
  const errors = await openTool(page, ID);
  await page.waitForFunction(() => Boolean((window as unknown as Win).__planets?.ship()));
  if (sample) await page.evaluate((v) => (window as unknown as Win).__planets.load(v), sample);
  return errors;
}
async function save(page: Page, format: string) {
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('範本、隨機產生、復原；加行星與衛星，一起刪掉', async ({ page }) => {
  const errors = await open(page);
  await button(page, '環下之城').click();
  await expect.poll(async () => (await doc(page)).title).not.toBe('提燈星系');
  const title = (await doc(page)).title;
  await nextStep(page);
  await page.getByRole('button', { name: '隨機產生' }).click();
  await expect.poll(async () => (await doc(page)).title).not.toBe(title);
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect.poll(async () => (await doc(page)).title).toBe(title);

  await tab(page, '天體');
  const before = (await doc(page)).bodies.length;
  await button(page, '行星').click();
  await page.getByTestId('body-name').fill('新大陸');
  await button(page, '「新大陸」的衛星').click();
  let d = await doc(page);
  expect(d.bodies).toHaveLength(before + 2);
  const home = d.bodies.find((b) => b.name === '新大陸');
  expect(d.bodies.filter((b) => b.host === home?.id)).toHaveLength(1);
  await page
    .getByRole('list', { name: '天體' })
    .getByRole('button', { name: /^新大陸/ })
    .click();
  expect((await view(page)).at).toBe(home?.id);
  await expect(page.getByTestId('planet-info')).toContainText('新大陸');
  await button(page, '刪掉它和它的衛星').click();
  d = await doc(page);
  expect(d.bodies).toHaveLength(before);
  expect((await view(page)).at).toBe('all');
  expect(errors).toEqual([]);
});

test('飛過去：選單、點畫面、鍵盤；時間會走；真實比例', async ({ page }) => {
  const errors = await open(page, 'solar');
  await page.getByTestId('planet-target').click();
  await page.getByRole('option', { name: /土星/ }).click();
  await expect(page.getByTestId('planet-info')).toContainText('土星');
  await button(page, '下一顆').click();
  expect((await view(page)).at).not.toBe('all');
  await page.evaluate(() => (window as unknown as Win).__planets.visit('all', 'all'));
  await page.waitForTimeout(400);
  /* 點畫面上的木星 */
  const at = await page.evaluate(() => {
    const g = (window as unknown as Win).__planets;
    const s = g.ship();
    const id = g.doc().bodies.find((b) => b.name === '木星')?.id;
    const r = document.querySelector('[data-testid=planet-canvas]')?.getBoundingClientRect();
    const m =
      s && r && s.engine.marks(s.pilot.shot(g.doc()), r.width / r.height).find((v) => v.id === id);
    return m && r ? { x: r.left + m.x * r.width, y: r.top + m.y * r.height } : null;
  });
  expect(at).not.toBeNull();
  await page.mouse.click(at?.x ?? 0, at?.y ?? 0);
  await expect(page.getByTestId('planet-info')).toContainText('木星');

  const yaw = () =>
    page.evaluate(() => (window as unknown as Win).__planets.ship()?.pilot.cam.yaw ?? 0);
  const was = await yaw();
  await page.getByTestId('planet-canvas').focus();
  await page.keyboard.press('ArrowRight');
  expect(await yaw()).not.toBe(was);

  const still = await print(page);
  await button(page, '播放時間').click();
  await expect.poll(() => print(page)).not.toBe(still);
  await button(page, '停住時間').click();
  await tab(page, '畫面');
  await radio(page, '真實比例');
  expect((await doc(page)).scale).toBe('real');
  expect(errors).toEqual([]);
});

test('外觀：換種類、放自己的地圖；加標記，從標記站在地面換時刻', async ({ page }) => {
  const errors = await open(page);
  await fly(page, 'b3');
  await tab(page, '外觀');
  await page.waitForTimeout(800);
  let last = await print(page);
  await button(page, '眼球').click();
  await expect.poll(() => print(page), { timeout: 20_000 }).not.toBe(last);
  await button(page, '有海有陸').click();
  await page.waitForTimeout(1500);
  last = await print(page);
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d') as CanvasRenderingContext2D;
    x.fillStyle = '#c03020';
    x.fillRect(0, 0, 256, 128);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.getByRole('button', { name: /^自己的地圖/ }).click();
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles({ name: 'map.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect
    .poll(async () => Boolean((await doc(page)).bodies.find((b) => b.id === 'b3')?.map))
    .toBe(true);
  await expect.poll(() => print(page), { timeout: 20_000 }).not.toBe(last);

  await tab(page, '天體');
  const spots = async () => (await doc(page)).bodies.find((b) => b.id === 'b3')?.spots ?? [];
  const n = (await spots()).length;
  await button(page, '在畫面正中間加一個').click();
  expect(await spots()).toHaveLength(n + 1);
  await page.getByRole('button', { name: /^站在「地點/ }).click();
  expect((await view(page)).ground).toBe(true);
  const hour = () =>
    page.evaluate(() => (window as unknown as Win).__planets.ship()?.pilot.hour() ?? -1);
  const slider = page.getByRole('slider', { name: /時刻/ });
  await slider.focus();
  await page.keyboard.press('Home');
  await expect.poll(async () => Math.min(await hour(), 24 - (await hour()))).toBeLessThan(0.2);
  const night = await print(page);
  for (let i = 0; i < 6; i++) await page.keyboard.press('PageUp');
  await expect.poll(() => print(page)).not.toBe(night);
  await button(page, '回到太空').click();
  expect((await view(page)).ground).toBe(false);
  expect(errors).toEqual([]);
});

test('匯出：PNG、GIF、星系圖卡', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await open(page);
  await page.evaluate(() =>
    (window as unknown as Win).__planets.edit((d) => {
      d.move = 'around';
      d.seconds = 2;
      d.aspect = '1:1';
    }),
  );
  await tab(page, '匯出');
  const png = await save(page, 'PNG');
  expect(png.name).toContain('提燈星系');
  const [w, h] = [png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)];
  expect(w).toBe(h);
  expect(w).toBeGreaterThanOrEqual(1000);
  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: 'GIF' }).click();
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option').first().click();
  const gif = await save(page, 'GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  await radio(page, '星系圖卡');
  await expect(page.getByTestId('planet-card')).toBeVisible({ timeout: 30_000 });
  const card = await save(page, 'PNG');
  expect(card.name).toContain('圖卡');
  expect(card.bytes.readUInt32BE(16)).toBe(3840);
  expect(errors).toEqual([]);
});

test('玩家的網頁：秘密的天體不在裡面；飛過去、站在地面', async ({ page }) => {
  const errors = await open(page, 'colony');
  await tab(page, '匯出');
  await radio(page, '設定文字');
  await expect(page.getByRole('textbox', { name: /設定文字/ })).toHaveValue(/監獄/);
  await radio(page, '玩家的網頁');
  const html = await openPlayerHtml(page, 'planet-html');
  expect(html).not.toContain('監獄');
  expect(html).not.toMatch(/<script[^>]+src=/);
  await button(page, '開始').click();
  await button(page, '天體').click();
  const row = page.locator('.ps-row').nth(1);
  const name = (await row.textContent()) ?? '';
  await row.click();
  await expect(page.locator('.ps-now')).toHaveText(name);
  await expect(page.locator('.ps-name')).toHaveText(name);
  for (let i = 0; i < 12; i++) {
    if (await button(page, '站在地面').isVisible()) break;
    await button(page, '下一顆').click();
  }
  await button(page, '站在地面').click();
  await expect(page.getByRole('slider', { name: '時刻' })).toBeVisible();
  await button(page, '回到太空').click();
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await page.waitForFunction(() => Boolean((window as unknown as Win).__planets?.ship()));
  await fly(page, 'b3');
  await page.waitForTimeout(6000);
});
