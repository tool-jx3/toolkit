/** 打字桌寵（復原、專案檔、四種圖檔在 docTools.spec.ts） */
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const view = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const pet = (page: Page) => page.getByTestId('pet-try');
const strip = (page: Page) => page.getByTestId('pet-strip').getByRole('button');
const shot = async (page: Page): Promise<string> =>
  createHash('sha256')
    .update(
      await page.getByTestId('pet-canvas').evaluate((el) => (el as HTMLCanvasElement).toDataURL()),
    )
    .digest('hex');
/** 記下換過哪些圖（左右手只出現 0.14 秒，直接看會漏掉） */
async function acts(el: Locator) {
  await el.evaluate((node) => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    new MutationObserver((list) => {
      for (const _ of list) seen.push((node as HTMLElement).dataset.act ?? '');
    }).observe(node, { attributes: true, attributeFilter: ['data-act'] });
  });
  return async (want: string[]) => {
    await expect
      .poll(() => el.evaluate(() => (window as unknown as { seen: string[] }).seen))
      .toEqual(want);
    await el.evaluate(() => {
      (window as unknown as { seen: string[] }).seen.length = 0;
    });
  };
}
const changes = (page: Page) => {
  let before = '';
  return {
    start: async () => {
      before = await shot(page);
    },
    changed: async () => {
      await expect.poll(() => shot(page)).not.toBe(before);
      before = await shot(page);
    },
  };
};
const pngInfo = (data: Uint8Array) => {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return {
    width: v.getUint32(16),
    height: v.getUint32(20),
    animated: Buffer.from(data.slice(0, 200)).includes('acTL'),
  };
};

test.describe('打字桌寵', () => {
  visualTests('typing-pet');

  test('在框裡打字：左右手輪流，按鍵觸發反應，按鈕也可以', async ({ page }) => {
    const errors = await openTool(page, 'typing-pet');
    const box = page.getByRole('textbox', { name: '在這裡打字，桌寵會跟著打' });
    await expect(pet(page)).toHaveAttribute('data-act', '平常');
    const seen = await acts(pet(page));
    await box.focus();
    await page.keyboard.press('a');
    await seen(['左手', '平常']);
    await page.keyboard.press('b');
    await seen(['右手', '平常']);
    await page.keyboard.press('Enter');
    await seen(['用力送出', '平常']);
    await page.keyboard.press('Control+s');
    await expect(pet(page)).toHaveAttribute('data-act', '存檔成功');
    /* Ctrl 也算一下 */
    await expect(pet(page)).toContainText('打了 5 下');
    await expect(box).toHaveValue('ab\n');
    await pet(page).getByRole('button', { name: '翻桌' }).click();
    await expect(pet(page)).toHaveAttribute('data-act', '翻桌');
    await pet(page).getByRole('button', { name: '自己打字' }).click();
    await expect(pet(page)).not.toContainText('打了 5 下');
    expect(errors).toEqual([]);
  });

  test('換成小動物、桌子、鍵盤、整套範例', async ({ page }) => {
    const errors = await openTool(page, 'typing-pet');
    await view(page, '這一張');
    const c = changes(page);
    await c.start();
    await page.getByTestId('pet-samples').getByRole('button', { name: '黑貓工程師' }).click();
    await expect(page.getByRole('textbox', { name: '桌寵的名字' })).toHaveValue('黑貓工程師');
    await expect(page.getByRole('tab', { name: '頭髮' })).toHaveCount(0);
    await c.changed();
    await page.getByRole('radio', { name: '寶箱怪', exact: true }).click();
    await c.changed();
    await tab(page, '桌面');
    await page.getByTestId('pet-sets').getByRole('button', { name: '魔女的工房' }).click();
    await c.changed();
    await page.getByRole('radio', { name: '被爐', exact: true }).click();
    await c.changed();
    await page.getByRole('radio', { name: '手鼓', exact: true }).click();
    await c.changed();
    await page.getByRole('radio', { name: '小鴨', exact: true }).click();
    await c.changed();
    expect(errors).toEqual([]);
  });

  test('加反應、按鍵盤設定按鍵、重複的提醒、姿勢與特效、刪掉', async ({ page }) => {
    const errors = await openTool(page, 'typing-pet');
    await expect(strip(page)).toHaveCount(15);
    await tab(page, '反應');
    await page.getByTestId('pet-templates').getByRole('button', { name: '戀愛了' }).click();
    await expect(strip(page)).toHaveCount(16);
    const capture = page.getByTestId('pet-key-capture');
    await capture.click();
    await page.keyboard.press('Control+Shift+K');
    await expect(page.getByTestId('pet-key')).toContainText('Ctrl + Shift + K');
    await capture.click();
    await page.keyboard.press('Shift');
    await expect(page.getByTestId('pet-key')).toContainText('Shift');
    await capture.click();
    await page.keyboard.press('Enter');
    await expect(page.getByText('「Enter」用在兩張以上')).toBeVisible();
    const c = changes(page);
    await c.start();
    await tab(page, '表情');
    await page.getByRole('radio', { name: '趴在桌上' }).click();
    await c.changed();
    await page.getByRole('radio', { name: '下雪' }).click();
    await c.changed();
    await page.getByTestId('pet-caption').fill('好累');
    await c.changed();
    await tab(page, '反應');
    await page.getByRole('button', { name: '刪掉這張' }).click();
    await expect(strip(page)).toHaveCount(15);
    expect(errors).toEqual([]);
  });

  test('自己的立繪與差分、拖曳', async ({ page }) => {
    const errors = await openTool(page, 'typing-pet');
    await view(page, '這一張');
    await page.getByRole('radio', { name: '自己的圖' }).click();
    const c = changes(page);
    await c.start();
    const art = async (color: string) => ({
      name: `${color}.png`,
      mimeType: 'image/png',
      buffer: Buffer.from(
        (
          await page.evaluate((fill) => {
            const v = document.createElement('canvas');
            [v.width, v.height] = [300, 600];
            const g = v.getContext('2d')!;
            g.fillStyle = fill;
            g.fillRect(60, 0, 180, 600);
            return v.toDataURL();
          }, color)
        ).split(',')[1]!,
        'base64',
      ),
    });
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles(await art('teal'));
    await c.changed();
    const body = page.getByRole('button', { name: '人物', exact: true });
    const box = (await body.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect
      .poll(async () =>
        Number(await page.getByRole('spinbutton', { name: '左右', exact: true }).inputValue()),
      )
      .toBeGreaterThan(60);
    await c.changed();
    await tab(page, '反應');
    await strip(page).nth(3).click();
    await c.start();
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles(await art('crimson'));
    await c.changed();
    expect(errors).toEqual([]);
  });

  test('Typing Pet 圖包：800 × 500、會動的是 APNG，附說明', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = await openTool(page, 'typing-pet');
    await tab(page, '匯出');
    const open = async () =>
      Object.entries(
        unzipSync(
          new Uint8Array(
            await bytesOf(await download(page, () => page.getByTestId('pet-pack').click())),
          ),
        ),
      );
    const moving = await open();
    expect(moving).toHaveLength(16);
    const names = moving.map(([n]) => n);
    expect(names).toContain('怎麼放進 Typing Pet.txt');
    expect(names).toContain('反應_01_Enter_用力送出.png');
    for (const [name, data] of moving.filter(([n]) => n.endsWith('.png'))) {
      expect(pngInfo(data), name).toEqual({
        width: 800,
        height: 500,
        animated: !['2_左手.png', '3_右手.png'].includes(name),
      });
      expect(data.length, name).toBeLessThan(15 * 1024 * 1024);
    }
    await page.getByRole('switch', { name: '存成會動的圖' }).click();
    for (const [name, data] of (await open()).filter(([n]) => n.endsWith('.png')))
      expect(pngInfo(data), name).toEqual({ width: 800, height: 500, animated: false });
    expect(errors).toEqual([]);
  });

  test('網頁版與 OBS 版：照按鍵換圖，接 input-overlay 的訊息', async ({ page, context }, info) => {
    test.setTimeout(120_000);
    const errors = await openTool(page, 'typing-pet');
    await tab(page, '匯出');
    await page.getByRole('switch', { name: '存成會動的圖' }).click();
    const save = async (id: string) => {
      const file = info.outputPath(`${id}.html`);
      await writeFile(
        file,
        await bytesOf(await download(page, () => page.getByTestId(id).click())),
      );
      return `file://${file}`;
    };
    const web = await context.newPage();
    web.on('pageerror', (e) => errors.push(e.message));
    await web.goto(await save('pet-page'));
    const it = web.locator('.tp');
    await expect(it).toHaveAttribute('data-act', '平常');
    await web.keyboard.press('Delete');
    await expect(it).toHaveAttribute('data-act', '翻桌');
    await expect(web.locator('.tp-on')).toHaveCount(1);

    const obs = await context.newPage();
    obs.on('pageerror', (e) => errors.push(e.message));
    let send: (m: object) => void = () => undefined;
    await obs.routeWebSocket('ws://localhost:16899/', (ws) => {
      send = (m) => ws.send(JSON.stringify(m));
    });
    await obs.goto(await save('pet-obs'));
    const live = obs.locator('.tp');
    await expect(live).toHaveAttribute('data-linked', 'yes');
    await expect(live).toHaveAttribute('data-act', '平常');
    await expect(obs.locator('body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    send({ event_type: 'key_pressed', keycode: 29, rawcode: 162 });
    send({ event_type: 'key_pressed', keycode: 31, rawcode: 83 });
    await expect(live).toHaveAttribute('data-act', '存檔成功');
    send({ event_type: 'key_released', keycode: 31, rawcode: 83 });
    send({ event_type: 'key_released', keycode: 29, rawcode: 162 });
    await expect(live).toHaveAttribute('data-act', '平常');
    /* 按住不放只算一次 */
    const seen = await acts(live);
    for (let i = 0; i < 4; i++) send({ event_type: 'key_pressed', keycode: 30, rawcode: 65 });
    await seen(['右手', '平常']);
    expect(errors).toEqual([]);
  });
});
