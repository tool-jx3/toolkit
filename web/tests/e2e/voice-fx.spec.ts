/** 錄音道具：錄音（假的麥克風）、換效果、消音、音檔、MP3／WAV、重新整理後還在、沒有麥克風權限、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { parseWav } from '../../src/core/audio/pcm';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'voice-fx';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const ready = (page: Page) =>
  expect(page.getByTestId('voice-status')).toHaveText(/^\d+:\d\d\.\d$/, { timeout: 15_000 });

async function drag(page: Page, from: number, to: number) {
  const b = (await page.getByTestId('voice-source').boundingBox())!;
  await page.mouse.move(b.x + b.width * from, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * to, b.y + b.height / 2, { steps: 4 });
  await page.mouse.up();
}

test('用麥克風錄音、換效果、下載 MP3，重新整理後錄音還在', async ({ page }) => {
  /* 假的麥克風：440 Hz 的聲音 */
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const out = ctx.createMediaStreamDestination();
      osc.connect(out);
      osc.start();
      return out.stream;
    };
  });
  const errors = await openTool(page, ID);
  await ready(page);
  await page.getByRole('button', { name: '錄音', exact: true }).last().click();
  await expect(page.getByTestId('voice-time')).toHaveText(/0:01\.\d/, { timeout: 8000 });
  await page.getByRole('button', { name: '停止' }).click();
  await expect(page.getByRole('region', { name: '原本的聲音' })).toContainText('錄音，0:01');
  await tab(page, '效果');
  await page.getByRole('button', { name: '怪物' }).click();
  await ready(page);
  await tab(page, '匯出');
  const mp3 = await download(page, () => page.getByTestId('voice-download').click());
  expect(mp3.suggestedFilename()).toBe('錄音-怪物.mp3');
  const bytes = await bytesOf(mp3);
  expect(bytes[0]).toBe(0xff);
  expect(bytes.length).toBeGreaterThan(10_000);
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByRole('region', { name: '原本的聲音' })).toContainText('錄音，0:01');
  await ready(page);
  expect(errors).toEqual([]);
});

test('消音、只留一段、背景與 WAV；播放中換設定', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '效果');
  await page.getByRole('button', { name: '原本的聲音' }).click();
  await ready(page);
  await expect(page.getByTestId('voice-status')).toHaveText('0:03.5');
  await drag(page, 0.2, 0.4);
  await page.getByRole('button', { name: '消音', exact: true }).click();
  await expect(page.getByRole('list', { name: '消音的段落' }).getByRole('listitem')).toHaveCount(1);
  await drag(page, 0, 0.5);
  await page.getByRole('button', { name: '只留這段' }).click();
  await expect(page.getByTestId('voice-status')).toHaveText('0:01.8');
  await page.getByRole('button', { name: '播放', exact: true }).click();
  await tab(page, '背景');
  await page.getByTestId('voice-ambience').click();
  await page.getByRole('option', { name: /雨/ }).first().click();
  await expect(page.getByTestId('voice-status')).toHaveAttribute('data-busy', 'false', {
    timeout: 20_000,
  });
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'WAV' }).click();
  const wav = parseWav(
    new Uint8Array(
      await bytesOf(await download(page, () => page.getByTestId('voice-download').click())),
    ),
  );
  expect(wav.sampleRate).toBe(44100);
  const x = wav.channels[0]!;
  expect(x.length / 44100).toBeCloseTo(1.8, 1);
  /* 消音的那一段是 1 kHz 的嗶聲 */
  let c = 0;
  const a = Math.round(0.9 * 44100);
  for (let i = a; i < a + 8820; i++) if (x[i]! <= 0 && x[i + 1]! > 0) c++;
  expect(c / 0.2).toBeGreaterThan(900);
  await page.keyboard.press('Control+z');
  expect(errors).toEqual([]);
});

test('麥克風被擋、不是音檔時說清楚', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('no', 'NotAllowedError');
    };
  });
  await openTool(page, ID);
  await page.getByRole('button', { name: '錄音', exact: true }).last().click();
  await expect(page.getByText('瀏覽器沒有讓這個網頁用麥克風')).toBeVisible();
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '壞掉.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('不是聲音') });
  await expect(page.getByText('無法解碼這個音訊檔')).toBeVisible();
});

visualTests(ID, async (page) => {
  await ready(page);
});
