/** 2026-12-23 魔法少女題材第二批的六個工具：畫面上做得到的事、動圖真的存得出來、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const flip = (page: Page, name: string) => page.getByRole('switch', { name, exact: true }).click();
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(() => canvasPrint(page, id)).not.toBe(before);
}
/** 下拉選單（用標籤找） */
async function pick(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true });
  await f.fill(String(value));
  await f.blur();
}
/** 停在時間軸的幾分之幾 */
async function stopAt(page: Page, part: number) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const line = page.getByRole('slider', { name: '時間軸' });
  const b = (await line.boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
/** 一張小圖（兩邊透明） */
const photo = async (page: Page) =>
  Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 300;
      const g = c.getContext('2d')!;
      g.fillStyle = '#20a040';
      g.fillRect(40, 20, 100, 270);
      return c.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );
const upload = async (page: Page) =>
  page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '圖.png', mimeType: 'image/png', buffer: await photo(page) });
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
/** 角落的透明度 */
const corner = (page: Page, id: string) =>
  page
    .getByTestId(id)
    .evaluate((e) => (e as HTMLCanvasElement).getContext('2d')!.getImageData(4, 4, 1, 1).data[3]);

/* ---------- 必殺技演出 ---------- */
test('finisher：招式、方向、背景；放自己的立繪', async ({ page }) => {
  const errors = await openTool(page, 'finisher');
  const id = 'finisher-canvas';
  await stopAt(page, 0.65);
  for (const v of ['箭雨', '象徵風暴', '大爆發', '連續斬擊'])
    await changes(page, id, () => radio(page, v));
  await changes(page, id, () => radio(page, '往左'));
  await changes(page, id, () => radio(page, '往前'));
  await changes(page, id, () => box(page, '招式名').fill('月光斬'));
  await changes(page, id, () => pick(page, '象徵', '月亮'));
  await changes(page, id, () => radio(page, '亮色'));
  await changes(page, id, () =>
    page.getByRole('radio', { name: '透明', exact: true }).first().click(),
  );
  await stopAt(page, 0.05);
  expect(await corner(page, id)).toBe(0);
  await stopAt(page, 0.35);
  await tab(page, '角色');
  await changes(page, id, () => radio(page, '不放'));
  await radio(page, '自己的立繪');
  await changes(page, id, () => upload(page));
  expect(errors).toEqual([]);
});
test('finisher：存成會動的 WebP，播一次就停', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'finisher');
  await tab(page, '動作');
  await setNumber(page, '全長', 3);
  await pick(page, '尺寸', '640 × 360（檔案小）');
  await tab(page, '匯出');
  await button(page, '匯出 WebP').click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const file = await bytesOf(await download(page, () => link.click()));
  expect(file.subarray(8, 12).toString()).toBe('WEBP');
  const at = file.indexOf('ANIM');
  expect(at).toBeGreaterThan(0);
  /* ANIM：長度 4、底色 4、播幾次 2 */
  expect(file.readUInt16LE(at + 12)).toBe(1);
  expect(errors).toEqual([]);
});

/* ---------- 契約吉祥物 ---------- */
test('mascot-maker：換零件、換表情、隨機來一隻；複製成棋子', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, 'mascot-maker');
  const id = 'mascot-canvas';
  await changes(page, id, () => page.getByTestId('mascot-shuffle').click());
  await tab(page, '表情與台詞');
  await changes(page, id, () => pick(page, '表情', '空洞').catch(() => radio(page, '空洞')));
  await box(page, '名字').fill('咪咕');
  await box(page, '語尾').fill('咕');
  await page.getByTestId('mascot-ccfolia').click();
  await expect.poll(() => clipboard(page)).toContain('和我簽下契約吧咕！');
  expect(await clipboard(page)).toContain('咪咕');
  await changes(page, id, () => radio(page, '表情表'));
  expect(errors).toEqual([]);
});

/* ---------- 魔杖與變身道具 ---------- */
test('magic-wand：五種道具、外框、發動、設定卡、一整套', async ({ page }) => {
  const errors = await openTool(page, 'magic-wand');
  const id = 'wand-canvas';
  for (const v of ['粉餅盒', '胸針', '手鏡', '懷錶']) await changes(page, id, () => radio(page, v));
  await changes(page, id, () => radio(page, '月牙'));
  await changes(page, id, () => flip(page, '發動'));
  await changes(page, id, () => page.getByTestId('wand-shuffle').click());
  await expect(page.getByRole('radio', { name: '懷錶', exact: true })).toBeChecked();
  await tab(page, '設定卡');
  await changes(page, id, () => radio(page, '設定卡'));
  await changes(page, id, () => page.getByTestId('wand-name').fill('月光懷錶'));
  await changes(page, id, () => flip(page, '深色的卡片'));
  await changes(page, id, () => radio(page, '一整套'));
  expect(errors).toEqual([]);
});

/* ---------- 魔法少女服裝 ---------- */
test('magic-outfit：隨機配一套、背面、隊伍配色、備註', async ({ page }) => {
  const errors = await openTool(page, 'magic-outfit');
  const id = 'outfit-canvas';
  await changes(page, id, () => page.getByTestId('outfit-shuffle').click());
  await changes(page, id, () => pick(page, '下身', '開襟長裙'));
  for (const v of ['正面', '背面', '隊伍配色', '設定圖'])
    await changes(page, id, () => radio(page, v));
  await tab(page, '說明');
  await changes(page, id, () => page.getByTestId('outfit-title').fill('月光的魔法少女'));
  expect(errors).toEqual([]);
});

/* ---------- 輪迴時間線 ---------- */
test('loop-timeline：加一輪、改走到哪裡與結局、加事件、給玩家的版本', async ({ page }) => {
  const errors = await openTool(page, 'loop-timeline');
  const id = 'loop-canvas';
  await changes(page, id, () => page.getByTestId('loop-repeat').click());
  await expect(page.getByTestId('loop-pick')).toContainText('第 5 輪');
  await changes(page, id, () => pick(page, '走到哪裡', '天亮'));
  await changes(page, id, () => radio(page, '好結局'));
  await changes(page, id, () => pick(page, '從哪裡岔開', '契約的真相'));
  await button(page, '加一件事').click();
  const last = page.getByRole('textbox', { name: /^第 \d+ 件・發生什麼$/ }).last();
  await changes(page, id, () => last.fill('大家一起看到日出'));
  await changes(page, id, () => page.getByTestId('loop-name').fill('最後一輪'));
  await tab(page, '匯出');
  await expect(page.getByText('大家一起看到日出')).toBeVisible();
  await expect(page.getByText('轉學生許下願望')).toBeVisible();
  await tab(page, '階段與樣子');
  await changes(page, id, () => flip(page, '給玩家的版本'));
  await changes(page, id, () => radio(page, '筆記'));
  await changes(page, id, () => radio(page, '懷錶'));
  await changes(page, id, () => box(page, '時間點').fill('第一天\n第二天\n第三天'));
  await tab(page, '匯出');
  await expect(page.getByText('轉學生許下願望')).toHaveCount(0);
  await tab(page, '輪迴');
  await changes(page, id, () => button(page, '刪掉這一輪').click());
  expect(errors).toEqual([]);
});

/* ---------- 變身玩具包裝 ---------- */
test('toy-box：吊卡、空的盒子、換道具、放自己的圖、背面', async ({ page }) => {
  const errors = await openTool(page, 'toy-box');
  const id = 'toy-canvas';
  await changes(page, id, () => radio(page, '吊卡'));
  await changes(page, id, () => pick(page, '道具', '手鏡'));
  await changes(page, id, () => page.getByTestId('toy-shuffle').click());
  await changes(page, id, () => flip(page, '盒子裡是空的'));
  await changes(page, id, () => flip(page, '盒子裡是空的'));
  await changes(page, id, () => radio(page, '自己的圖'));
  await changes(page, id, () => upload(page));
  await tab(page, '人物');
  await changes(page, id, () => radio(page, '不放'));
  await tab(page, '文字');
  await changes(page, id, () => page.getByTestId('toy-name').fill('月光手鏡'));
  await changes(page, id, () => radio(page, '背面'));
  await tab(page, '背面');
  await changes(page, id, () => box(page, '注意事項').fill('打開之後就回不去了。'));
  expect(errors).toEqual([]);
});

const SHOTS: [string, ((page: Page) => Promise<unknown>)?][] = [
  ['finisher', (page) => stopAt(page, 0.65)],
  ['mascot-maker'],
  ['magic-wand'],
  ['magic-outfit'],
  ['loop-timeline'],
  ['toy-box'],
];
for (const [id, prepare] of SHOTS)
  test.describe(`${id} 的畫面`, () => {
    visualTests(id, prepare);
  });
