/**
 * 「一份文件的工具」共用的部分（DocToolShell、PictureExport）：每個工具各跑一次
 * 改內容 → 復原／重做 → 存成專案檔 → 重設 → 開回來；四種圖檔格式與倍率、複製圖片。
 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { encodeWav } from '../../src/core/audio/pcm';
import { bytesOf, download, openTool } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
interface Case {
  id: string;
  tab?: string;
  label: string;
  /** 畫圖的工具：這一頁預覽的 canvas */
  canvas?: string;
  /** 有像素加工、不能存 SVG 的 */
  noSvg?: boolean;
}
const CASES: Case[] = [
  { id: 'cipher-maker', tab: '外觀', label: '標題', canvas: 'cipher-canvas' },
  { id: 'jigsaw', tab: '玩法', label: '標題' },
  { id: 'metro-map', tab: '外觀', label: '標題', canvas: 'metro-canvas' },
  { id: 'beam-puzzle', tab: '外觀', label: '標題', canvas: 'beam-canvas' },
  { id: 'star-map', tab: '星域', label: '標題', canvas: 'star-canvas' },
  { id: 'spectro-puzzle', tab: '給玩家', label: '標題' },
  { id: 'lock-maker', tab: '整體', label: '標題' },
  { id: 'terminal-prop', tab: '系統', label: '標題列' },
  { id: 'seal-maker', label: '上面的弧', canvas: 'seal-canvas', noSvg: true },
  { id: 'crest-maker', tab: '盾外', label: '格言', canvas: 'crest-canvas' },
  { id: 'world-calendar', label: '曆法的名字', canvas: 'cal-canvas' },
];

/** 存成專案檔 → 重設（reset 檢查真的重設了）→ 開回來；回傳檔名 */
async function roundTrip(page: Page, reset: () => Promise<void>): Promise<string> {
  const menu = page.getByRole('button', { name: '專案', exact: true });
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await readFile(await file.path());
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await reset();
  await menu.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  const name = file.suggestedFilename();
  await chooser.setFiles({ name, mimeType: 'application/octet-stream', buffer });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  return name;
}

for (const c of CASES)
  test(`${c.id}：復原、重做、專案檔存了再開`, async ({ page }) => {
    const errors = await openTool(page, c.id);
    if (c.tab) await tab(page, c.tab);
    const field = page.getByRole('textbox', { name: c.label, exact: true });
    const before = await field.inputValue();
    await field.fill('存檔測試');
    await field.blur();
    await page.getByRole('button', { name: '復原' }).click();
    await expect(field).toHaveValue(before);
    await page.getByRole('button', { name: '重做' }).click();
    await expect(field).toHaveValue('存檔測試');

    await roundTrip(page, () => expect(field).toHaveValue(before));
    await expect(field).toHaveValue('存檔測試');
    expect(errors).toEqual([]);
  });

test('voice-fx：專案檔含錄音，存了再開', async ({ page }) => {
  const errors = await openTool(page, 'voice-fx');
  const pcm = Float32Array.from({ length: 44100 }, (_, i) => Math.sin(i * 0.06) * 0.5);
  const region = page.getByRole('region', { name: '原本的聲音' });
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '留言.wav',
      mimeType: 'audio/wav',
      buffer: Buffer.from(encodeWav({ sampleRate: 44100, channels: [pcm] })),
    });
  await expect(region).toContainText('留言.wav');
  await tab(page, '效果');
  await page.getByRole('button', { name: '怪物' }).click();
  const file = await roundTrip(page, () => expect(region).not.toContainText('留言.wav'));
  expect(file).toMatch(/\.zip$/);
  await expect(region).toContainText('留言.wav，0:01');
  await tab(page, '匯出');
  await expect(page.getByTestId('voice-download')).toBeEnabled({ timeout: 20_000 });
  const mp3 = await download(page, () => page.getByTestId('voice-download').click());
  expect(mp3.suggestedFilename()).toBe('留言-怪物.mp3');
  expect(errors).toEqual([]);
});

for (const c of CASES)
  if (c.canvas)
    test(`${c.id}：PNG、JPEG、WebP、SVG 與 2 倍`, async ({ page }) => {
      const errors = await openTool(page, c.id);
      await tab(page, '匯出');
      const size = await page.getByTestId(c.canvas as string).evaluate((e) => {
        const r = e as HTMLCanvasElement;
        return { ratio: r.width / r.height };
      });
      for (const [format, head] of [
        ['PNG', '89504e47'],
        ['JPEG', 'ffd8ff'],
        ['WebP', '52494646'],
        ['SVG', '3c'],
      ] as const) {
        const option = page.getByRole('radio', { name: format, exact: true });
        if (format === 'SVG' && c.noSvg) {
          await expect(option).toHaveCount(0);
          continue;
        }
        await option.click();
        await page.getByRole('button', { name: `匯出 ${format}`, exact: true }).click();
        const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
        /* 畫面閒著時 Chromium 會把 PNG 的編碼排到空檔做，偶爾要等幾秒 */
        await expect(link).toHaveAttribute('download', new RegExp(`\\.${ext(format)}$`), {
          timeout: 20_000,
        });
        const bytes = await bytesOf(await download(page, () => link.click()));
        expect(bytes.subarray(0, 4).toString('hex').startsWith(head), format).toBe(true);
        if (format === 'PNG')
          expect(bytes.readUInt32BE(16) / bytes.readUInt32BE(20)).toBeCloseTo(size.ratio, 1);
        if (format === 'SVG') {
          const ok = await page.evaluate(
            (t) =>
              !new DOMParser().parseFromString(t, 'image/svg+xml').querySelector('parsererror'),
            bytes.toString('utf8'),
          );
          expect(ok).toBe(true);
        }
      }
      expect(errors).toEqual([]);
    });
const ext = (f: string) => (f === 'JPEG' ? 'jpg' : f.toLowerCase());

test('複製圖片：剪貼簿裡是 PNG', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openTool(page, 'star-map');
  await tab(page, '匯出');
  await page.getByRole('button', { name: '複製圖片' }).click();
  await expect(page.getByText('已複製圖片').first()).toBeVisible();
  const types = await page.evaluate(async () =>
    (await navigator.clipboard.read()).flatMap((i) => [...i.types]),
  );
  expect(types).toContain('image/png');
});
