/** 圖以外也能共用（2026-12-25）：漏掉「我的圖」的 10 個工具、我的聲音與聲音庫、剛才的日誌 */
import { readFile } from 'node:fs/promises';
import { expect, type Locator, type Page, test } from '@playwright/test';
import type { LcAttachment } from '../helpers/logConverterCases';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

const go = (page: Page, id: string) => page.goto(`/tools/${id}/`);
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const count = (page: Page, key: string, kind?: string) =>
  page.evaluate(
    ([k, sub]) => {
      const v = JSON.parse(localStorage.getItem(`trpg-toolkit:_shared:${k}`) ?? '{}').n ?? 0;
      return (sub ? (v[sub] ?? 0) : v) as number;
    },
    [key, kind] as const,
  );

/* ---------- 我的圖 ---------- */

/** 先在別的工具放一張圖 */
async function seedPic(page: Page): Promise<void> {
  await go(page, 'holo-card');
  const data = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 90;
    c.height = 120;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(10, 10, 70, 100);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page
    .locator('input[type=file][accept="image/*"]')
    .first()
    .setInputFiles({ name: '紅.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') });
  await expect.poll(() => count(page, 'pics')).toBe(1);
}
const mine = (root: Page | Locator, name = '我的圖') =>
  root.getByRole('button', { name, exact: true }).filter({ visible: true });
/** 按「我的圖」、選那一張 */
async function pick(page: Page, button: Locator): Promise<void> {
  await button.click();
  await page
    .getByRole('dialog', { name: '我的圖' })
    .getByRole('button', { name: '用「紅.png」' })
    .click();
}

const TOOLS: Record<string, (page: Page) => Promise<void>> = {
  'height-board': async (page) => {
    await page.getByRole('button', { name: '略過' }).click();
    await pick(page, mine(page).first());
    await expect(page.getByRole('dialog', { name: '加入角色' })).toBeVisible();
  },
  'pair-maker': async (page) => {
    await page.goto('/tools/pair-maker/?t=duo-sheet');
    await tab(page, '貼紙');
    await pick(page, mine(page).first());
    await expect(page.getByTestId('sticker-panel')).toContainText('1 / ');
  },
  'relation-chart': async (page) => {
    await page.getByTestId('add-char').click();
    await pick(page, mine(page).first());
    await expect(page.getByTestId('avatar-crop')).toBeEnabled();
    /* 角色資訊的圖片插在游標的位置 */
    await page.getByRole('button', { name: '進階' }).click();
    await page.getByTestId('char-info').click();
    const editor = page.getByTestId('info-editor');
    await editor.click();
    await editor.pressSequentially('前面');
    await pick(page, mine(page).last());
    await expect(editor.locator('img')).toHaveCount(1);
    await expect(editor).toContainText('前面');
  },
  'room-layout': async (page) => {
    await tab(page, '部件');
    await pick(page, mine(page).first());
    await expect(page.getByText('加入 1 張圖片')).toBeVisible();
  },
  'foreground-frame': async (page) => {
    await tab(page, '圖層');
    await pick(page, mine(page).first());
    await expect(page.getByTestId('layer-row')).toHaveCount(1);
  },
  'map-editor': async (page) => {
    await page.getByRole('button', { name: '建立並開啟' }).click();
    await pick(page, mine(page.getByTestId('tool-rail')));
    await expect(page.getByRole('dialog')).toHaveCount(0);
  },
  'emotion-maker': async (page) => {
    await pick(page, mine(page).first());
    await expect(page.getByRole('button', { name: /紅/ }).first()).toBeAttached();
  },
  'scenario-editor': async (page) => {
    await pick(page, mine(page, '插入我的圖').first());
    await expect(page.getByRole('button', { name: '重新選擇圖片' })).toBeVisible();
  },
  'scene-transition': async (page) => {
    await pick(page, mine(page).first());
    await expect(page.getByTestId('st-portrait')).toBeVisible();
  },
  'floor-plan': async (page) => {
    await pick(page, mine(page).first());
    await expect(page.getByTestId('underlay-fields')).toContainText('紅.png');
  },
};
for (const [id, use] of Object.entries(TOOLS))
  test(`我的圖：${id} 放得進去`, async ({ page }) => {
    await seedPic(page);
    await go(page, id);
    await use(page);
  });

/* ---------- 聲音 ---------- */

test('聲音庫：試聽、換一首、放進音效板；環境音、音效也有', async ({ page }) => {
  await go(page, 'sound-board');
  await page.getByRole('button', { name: '從聲音庫選' }).click();
  const dialog = page.getByRole('dialog', { name: '聲音庫' });
  const items = dialog.getByTestId('sound-library').getByRole('listitem');
  await expect(items).toHaveCount(26);
  await dialog
    .getByRole('button', { name: '30 秒' })
    .or(dialog.getByRole('radio', { name: '30 秒' }))
    .first()
    .click();
  await tabOf(dialog, '音效');
  await expect(items).toHaveCount(20);
  await dialog.getByRole('button', { name: '試聽「敲門」' }).click();
  await tabOf(dialog, '短曲');
  await expect(items).toHaveCount(16);
  await dialog.getByRole('button', { name: '試聽「號角」' }).click();
  await expect(dialog.getByRole('button', { name: '停止試聽' })).toBeVisible();
  await dialog.getByRole('button', { name: '停止試聽' }).click();
  await dialog.getByRole('button', { name: '「號角」換一首' }).click();
  await expect(dialog.getByRole('button', { name: '停止試聽' })).toBeVisible();
  await dialog.getByRole('button', { name: '用「號角」' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: /拿掉「短曲 號角\.mp3」/ })).toBeVisible();
});
const tabOf = (root: Locator, name: string) =>
  root
    .getByRole('radio', { name, exact: true })
    .or(root.getByRole('button', { name, exact: true }))
    .first()
    .click();

test('我的聲音：在音效板下載的 MP3，在另一個工具直接用；可以試聽、刪掉', async ({ page }) => {
  await go(page, 'sound-board');
  await expect(page.getByRole('button', { name: '我的聲音' })).toHaveCount(0);
  await tab(page, '匯出');
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page
      .getByRole('button', { name: /^下載「/ })
      .first()
      .click(),
  ]);
  expect(dl.suggestedFilename()).toMatch(/\.mp3$/);
  await expect.poll(() => count(page, 'files', 'sound')).toBe(1);

  await go(page, 'voice-fx');
  await page.getByRole('button', { name: '我的聲音' }).click();
  const dialog = page.getByRole('dialog', { name: '我的聲音' });
  const items = dialog.getByTestId('my-files').getByRole('listitem');
  await expect(items).toHaveCount(1);
  await expect(items).toContainText('音效板');
  await items.getByRole('button', { name: /^試聽/ }).click();
  await items.getByRole('button', { name: /^用「/ }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: '拿掉，換回示範聲音' })).toBeVisible();

  await page.getByRole('button', { name: '我的聲音' }).click();
  await items.getByRole('button', { name: /^刪掉/ }).click();
  await expect(dialog).toContainText('還沒有。');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '我的聲音' })).toHaveCount(0);
});

/* ---------- 日誌 ---------- */

test('剛才的日誌：擲骰統計讀過的，語錄牆、日誌對話劇、日誌排版直接用', async ({ page }) => {
  const doc = JSON.parse(
    await readFile('../docs/refactor/specs/log-converter.examples.json', 'utf8'),
  ) as LcAttachment;
  const name = '霧港燈塔 [all].html';
  await go(page, 'log-stats');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name,
      mimeType: 'text/html',
      buffer: Buffer.from(doc.樣本日誌[name]!),
    });
  await expect(page.getByTestId('log-source')).toContainText(name);
  await expect.poll(() => count(page, 'files', 'log')).toBe(1);
  const use = async () => {
    await page.getByRole('button', { name: '剛才的日誌' }).click();
    await page
      .getByRole('dialog', { name: '剛才的日誌' })
      .getByRole('button', { name: `用「${name}」` })
      .click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  };
  await go(page, 'quote-wall');
  await tab(page, '從紀錄挑');
  await use();
  await expect(page.getByTestId('quote-log').getByRole('listitem').first()).toBeVisible();
  await go(page, 'log-theater');
  await tab(page, '日誌');
  await use();
  await expect(page.getByTestId('log-theater-import')).toBeVisible();
  await go(page, 'log-converter');
  await use();
  await expect(page.getByTestId('log-summary')).toBeVisible();
});
