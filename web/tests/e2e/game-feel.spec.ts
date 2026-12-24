/** 遊戲手感圖解：每個主題都演得出來、自己玩、調整、找毛病、小測驗、指令、匯出；視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import {
  bytesOf,
  download,
  nextStep,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const stage = (page: Page) => page.getByTestId('feel-stage');
const prompt = (page: Page) => page.getByRole('textbox', { name: '指令', exact: true });
/** 有用技巧的那一格（最後一張畫布） */
const print = (page: Page) =>
  stage(page)
    .locator('canvas')
    .last()
    .evaluate((c) => (c as HTMLCanvasElement).toDataURL('image/jpeg', 0.4));

test('每個主題換過去都會動、沒有錯誤', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'game-feel');
  const first = await stage(page).getAttribute('data-demo');
  const seen = new Set<string>();
  for (let id = first; id && !seen.has(id); id = await stage(page).getAttribute('data-demo')) {
    seen.add(id);
    await expect(stage(page)).toHaveAttribute('data-state', 'play');
    const a = await print(page);
    await expect.poll(async () => (await print(page)) !== a, { message: id }).toBe(true);
    await page.getByTestId('feel-next').click();
    await expect(stage(page)).not.toHaveAttribute('data-demo', id);
  }
  expect(seen.size).toBe(61);
  expect(errors).toEqual([]);
});

test('自己玩：鍵盤、按鈕、點畫面會換成玩家控制；暫停、走一格、放慢、重來', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await openTool(page, 'game-feel');
  await page.getByTestId('feel-search').fill('冰上');
  await page.getByRole('radio', { name: '調出自己的跳躍手感' }).click();
  /* 減少動態：先停著，要自己按播放 */
  await expect(stage(page)).toHaveAttribute('data-state', 'pause');
  const still = await print(page);
  await page.waitForTimeout(200);
  expect(await print(page)).toBe(still);
  await button(page, '走一格').click();
  await expect.poll(async () => (await print(page)) !== still).toBe(true);
  await button(page, '速度 1×').click();
  await expect(button(page, '速度 0.5×')).toBeVisible();
  await expect(stage(page)).toHaveAttribute('data-by', 'auto');

  const view = stage(page).locator('.gf-view');
  await view.focus();
  await page.keyboard.down('ArrowRight');
  await expect(stage(page)).toHaveAttribute('data-by', 'player');
  await expect(stage(page)).toHaveAttribute('data-state', 'play');
  await page.keyboard.press('Space');
  await page.keyboard.up('ArrowRight');
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await button(page, '重來').click();
  await expect(stage(page)).toHaveAttribute('data-by', 'auto');

  const right = stage(page).getByRole('button', { name: '右', exact: true });
  const at = (await right.boundingBox())!;
  await page.mouse.move(at.x + 20, at.y + 20);
  await page.mouse.down();
  await expect(stage(page)).toHaveAttribute('data-by', 'player');
  await expect(right).toHaveClass(/gf-down/);
  await page.mouse.up();
  await expect(right).not.toHaveClass(/gf-down/);

  await page.getByTestId('feel-search').fill('快到了');
  await page.getByRole('radio', { name: '快到了就減速' }).click();
  await expect(stage(page)).toHaveAttribute('data-by', 'auto');
  await stage(page)
    .locator('canvas')
    .last()
    .click({ position: { x: 60, y: 60 } });
  await expect(stage(page)).toHaveAttribute('data-by', 'player');
  expect(errors).toEqual([]);
});

test('調整會改到畫面與指令；現成的手感、還原、復原、專案檔', async ({ page }) => {
  const errors = await openTool(page, 'game-feel');
  await page.getByTestId('feel-search').fill('跳躍手感');
  await page.getByRole('radio', { name: '調出自己的跳躍手感' }).click();
  await tab(page, '調整');
  const high = page.getByRole('slider', { name: '跳多高' });
  await expect(button(page, '還原預設')).toBeDisabled();
  const knight = page.getByRole('button', { name: /^穿盔甲的騎士/ });
  await knight.click();
  await expect(knight).toHaveAttribute('aria-pressed', 'true');
  await expect(high).toHaveAttribute('aria-valuenow', '60');
  await tab(page, '說明');
  await expect(prompt(page)).toHaveValue(/跳躍高 60 px/);
  await page.getByTestId('feel-engine').click();
  await page.getByRole('option', { name: 'Godot 4' }).click();
  await expect(prompt(page)).toHaveValue(/GDScript/);

  await page.getByRole('button', { name: '專案', exact: true }).click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const saved = await readFile(await file.path(), 'utf8');
  expect(saved).toContain('"platform"');

  await tab(page, '調整');
  await nextStep(page);
  await button(page, '還原預設').click();
  await expect(high).toHaveAttribute('aria-valuenow', '105');
  await page.getByRole('button', { name: '復原' }).click();
  await expect(high).toHaveAttribute('aria-valuenow', '60');
  await page.reload();
  await expect(stage(page)).toHaveAttribute('data-demo', 'platform');
  await tab(page, '調整');
  await expect(high).toHaveAttribute('aria-valuenow', '60');
  expect(errors).toEqual([]);
});

test('找毛病、複製指令', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, 'game-feel');
  await tab(page, '找毛病');
  await page.getByTestId('feel-fix').fill('子彈穿過牆');
  await page.getByTestId('feel-signs').getByRole('button').first().click();
  await expect(stage(page)).toHaveAttribute('data-demo', 'tunnel');
  await page.getByTestId('feel-fix').fill('ㄅㄆㄇ');
  await expect(page.getByText('找不到類似的說法')).toBeVisible();
  await button(page, '頭暈').click();
  await expect(page.getByTestId('feel-signs').getByRole('button').first()).toBeVisible();
  await page.getByTestId('feel-copy').click();
  await expect(page.getByText('已複製「子彈穿牆」的指令').first()).toBeVisible();
  const words = await page.evaluate(() => navigator.clipboard.readText());
  await button(page, '看說明').click();
  expect(words).toBe(await prompt(page).inputValue());
  expect(errors).toEqual([]);
});

test('小測驗：答完五題、看這一課、再來五題', async ({ page }) => {
  const errors = await openTool(page, 'game-feel');
  await tab(page, '小測驗');
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId('feel-score')).toContainText(`第 ${i + 1}／5 題`);
    await page.getByTestId('feel-answer-0').click();
    await expect(button(page, '看這一課')).toBeVisible();
    if (i < 4) await page.getByTestId('feel-next-question').click();
  }
  await button(page, '看這一課').click();
  await button(page, '再來五題').click();
  await expect(page.getByTestId('feel-score')).toHaveText('第 1／5 題，答對 0 題。');
  expect(errors).toEqual([]);
});

test('動圖：排法改大小，匯出 GIF、WebP', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'game-feel');
  await tab(page, '匯出');
  const size = () =>
    page
      .getByTestId('feel-motion')
      .evaluate((c) => (c as HTMLCanvasElement).width / (c as HTMLCanvasElement).height);
  await expect.poll(size).toBeCloseTo(640 / 436, 1);
  await page.getByRole('radio', { name: '左右', exact: true }).click();
  await expect.poll(size).toBeCloseTo(1288 / 214, 1);
  await page.getByRole('radio', { name: '只要下面那格', exact: true }).click();
  await expect.poll(size).toBeCloseTo(640 / 214, 1);
  for (const [format, head] of [
    ['GIF', '47494638'],
    ['WebP', '52494646'],
  ] as const) {
    await page.getByRole('radio', { name: format, exact: true }).click();
    await page.getByRole('button', { name: `匯出 ${format}`, exact: true }).click();
    const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
    await expect(link).toHaveAttribute('download', new RegExp(`\\.${format}$`, 'i'), {
      timeout: 60_000,
    });
    const d = await download(page, () => link.click());
    expect((await bytesOf(d)).toString('hex').startsWith(head)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('可以玩的 HTML：獨立打開能玩、能調', async ({ page }) => {
  const errors = await openTool(page, 'game-feel');
  await page.getByTestId('feel-search').fill('打擊感');
  await page.getByRole('radio', { name: '調出自己的打擊感' }).click();
  const html = await openPlayerHtml(page, 'feel-html');
  expect(html).not.toMatch(/https?:\/\//);
  const root = page.locator('.gf');
  await expect(root).toHaveAttribute('data-state', /play|pause/);
  await page.keyboard.press('Tab');
  await expect(page.locator('.gf-view')).toBeFocused();
  await page.keyboard.press('x');
  await expect(root).toHaveAttribute('data-by', 'player');
  await button(page, '沉重的大劍').click();
  await expect(page.locator('.gf-knob', { hasText: '命中停頓' })).toContainText('140 毫秒');
  await page.getByRole('slider', { name: /命中停頓/ }).fill('20');
  await expect(page.locator('.gf-knob', { hasText: '命中停頓' })).toContainText('20 毫秒');
  await page.getByRole('checkbox', { name: '聲音' }).check();
  await page.keyboard.press('Tab');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

/* 減少動態時停在每個示範最看得出差別的那一格 */
visualTests('game-feel', async (page) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(stage(page)).toHaveAttribute('data-state', 'pause');
});
