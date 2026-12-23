/** Q 版貼圖（復原、專案檔、四種圖檔在 docTools.spec.ts） */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const shot = (page: Page): Promise<string> =>
  page.getByTestId('chibi-canvas').evaluate((el) => (el as HTMLCanvasElement).toDataURL());
const strip = (page: Page) => page.getByTestId('chibi-strip');
/** PNG 的寬高、有沒有動畫 */
const pngInfo = (data: Uint8Array) => {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return {
    width: v.getUint32(16),
    height: v.getUint32(20),
    animated: Buffer.from(data.slice(0, 200)).includes('acTL'),
  };
};

test.describe('Q 版貼圖', () => {
  visualTests('chibi-sticker');

  test('換角色的零件與配色，整組一起換', async ({ page }) => {
    const errors = await openTool(page, 'chibi-sticker');
    let before = await shot(page);
    const changed = async () => {
      await expect.poll(() => shot(page)).not.toBe(before);
      before = await shot(page);
    };
    await tab(page, '頭髮');
    await page.getByRole('radio', { name: '雙馬尾', exact: true }).click();
    await changed();
    await tab(page, '穿戴');
    await page.getByRole('radio', { name: '尖頂帽' }).click();
    await changed();
    await tab(page, '顏色');
    await page.getByRole('radio', { name: '汽水' }).click();
    await expect(page.getByRole('radio', { name: '汽水' })).toBeChecked();
    await changed();
    await tab(page, '角色');
    await page.getByTestId('chibi-roll-all').click();
    await changed();
    await expect(page.getByRole('textbox', { name: '角色的名字' })).toHaveValue('');
    await page.getByRole('button', { name: '圖書館員' }).click();
    await expect(page.getByRole('textbox', { name: '角色的名字' })).toHaveValue('圖書館員');
    await changed();
    expect(errors).toEqual([]);
  });

  test('加一張、換表情、打台詞、複製、刪掉', async ({ page }) => {
    const errors = await openTool(page, 'chibi-sticker');
    await expect(strip(page).getByRole('button')).toHaveCount(9);
    await tab(page, '整組');
    await page.getByTestId('chibi-templates').getByRole('button', { name: '打招呼' }).click();
    await expect(strip(page).getByRole('button')).toHaveCount(10);
    await expect(strip(page).getByRole('button', { name: '打招呼' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    let before = await shot(page);
    const changed = async () => {
      await expect.poll(() => shot(page)).not.toBe(before);
      before = await shot(page);
    };
    await tab(page, '表情');
    await page.getByRole('radio', { name: '愛心眼' }).click();
    await changed();
    await page.getByRole('radio', { name: '哭嘴' }).click();
    await changed();
    await tab(page, '字');
    await page.getByTestId('chibi-caption').fill('大家好');
    await changed();
    await tab(page, '整組');
    await page.getByRole('button', { name: '複製一張' }).click();
    await expect(strip(page).getByRole('button')).toHaveCount(11);
    await page.getByRole('button', { name: '刪掉這張' }).click();
    await expect(strip(page).getByRole('button')).toHaveCount(10);
    await strip(page).getByRole('button', { name: '開心' }).click();
    await expect(page.getByRole('textbox', { name: '名稱', exact: true })).toHaveValue('開心');
    await page.getByRole('button', { name: '還沒有的全部加進來' }).click();
    await expect(strip(page).getByRole('button')).toHaveCount(40);
    expect(errors).toEqual([]);
  });

  test('拖曳人物、復原、構圖套用到整組', async ({ page }) => {
    const errors = await openTool(page, 'chibi-sticker');
    await tab(page, '表情');
    const x = page.getByRole('spinbutton', { name: '左右', exact: true });
    await expect(x).toHaveValue('326');
    const person = page.getByRole('button', { name: '人物', exact: true });
    const box = (await person.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 60, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => Number(await x.inputValue())).toBeLessThan(300);
    await nextStep(page);
    await page.getByRole('button', { name: '復原' }).click();
    await expect(x).toHaveValue('326');
    await page.getByRole('button', { name: '全身', exact: true }).click();
    await page.getByRole('button', { name: '套用到整組' }).click();
    await strip(page).getByRole('button', { name: '生氣' }).click();
    await expect(page.getByRole('spinbutton', { name: '放大' })).toHaveValue('52');
    expect(errors).toEqual([]);
  });

  test('動起來、整組 ZIP、Discord 貼圖的大小', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = await openTool(page, 'chibi-sticker');
    await page.getByRole('radio', { name: '動起來' }).click();
    await expect(page.getByTestId('chibi-motion')).toBeVisible();
    await page.getByRole('radio', { name: '這一張' }).click();
    await tab(page, '匯出');
    const open = async (click: () => Promise<void>) =>
      Object.entries(unzipSync(new Uint8Array(await bytesOf(await download(page, click)))));
    const all = await open(() => page.getByRole('button', { name: '整組 9 張（ZIP）' }).click());
    expect(all.map(([n]) => n)).toContain('見習偵探_大成功.png');
    expect(all).toHaveLength(10);
    expect(new Set(all.map(([, d]) => Buffer.from(d).toString('base64'))).size).toBe(10);
    for (const [id, moving] of [
      ['chibi-discord', false],
      ['chibi-discord-moving', true],
    ] as const) {
      const files = await open(() => page.getByTestId(id).click());
      expect(files).toHaveLength(9);
      for (const [name, data] of files) {
        expect(pngInfo(data), name).toEqual({ width: 320, height: 320, animated: moving });
        expect(data.length, name).toBeLessThanOrEqual(512 * 1024);
      }
    }
    expect(errors).toEqual([]);
  });
});
