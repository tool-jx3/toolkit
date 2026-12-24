/** 歌聲和聲產生器：示範歌、放音檔、段落、改音、八種樣子、伴奏、各種匯出、影片當背景 */
import { expect, type Page, test } from '@playwright/test';
import { encodeWav, parseWav } from '../../src/core/audio/pcm';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'vocal-harmony';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const print = (page: Page) => canvasPrint(page, 'harmony-stage');
const below = (page: Page) => page.getByTestId('harmony-below');
/** 找好旋律、混好音 */
const settled = async (page: Page, text: string | RegExp = '個音') => {
  await expect(below(page)).toContainText(text, { timeout: 30_000 });
  /* 改了設定會等一下才開始算 */
  await page.waitForTimeout(400);
  await expect(below(page)).toHaveAttribute('data-busy', 'false', { timeout: 30_000 });
};
/** 幾個音的「歌聲」：帶倍音的長音 */
const melody = (notes: readonly number[], rate = 48000) => {
  const each = rate * 0.6;
  const pcm = new Float32Array(each * notes.length);
  let phase = 0;
  for (let i = 0; i < pcm.length; i++) {
    const midi = notes[Math.floor(i / each)]!;
    phase += (440 * 2 ** ((midi - 69) / 12)) / rate;
    const at = (i % each) / each;
    const loud = Math.min(1, at * 20, (1 - at) * 20) * 0.25;
    for (let h = 1; h < 8; h++) pcm[i]! += (Math.sin(2 * Math.PI * phase * h) * loud) / h;
  }
  return Buffer.from(encodeWav({ sampleRate: rate, channels: [pcm] }));
};
const putAudio = (
  page: Page,
  which: '歌聲' | '伴奏',
  name: string,
  buffer: Buffer,
  mime = 'audio/wav',
) =>
  page
    .getByRole('button', { name: which === '歌聲' ? '選擇音檔或影片' : '選擇伴奏' })
    .locator('xpath=ancestor::*[.//input[@type="file"]][1]')
    .locator('input[type=file]')
    .setInputFiles({ name, mimeType: mime, buffer });

test('示範歌：段落切開、換成別的、合併、自動分段', async ({ page }) => {
  const errors = await openTool(page, ID);
  await settled(page, '26 個音，G 大調／E 小調');
  const bar = page.getByTestId('harmony-sections');
  const parts = bar.getByRole('button');
  await expect(parts).toHaveCount(5);
  await expect(parts.first()).toHaveText('只有主唱');
  await page.getByTestId('harmony-layer').click();
  await page.getByRole('option', { name: '副歌', exact: true }).click();
  await expect(parts.first()).toHaveText('副歌');
  await page.getByRole('button', { name: '切開' }).click();
  await expect(parts).toHaveCount(6);
  await page.getByRole('button', { name: '併進前一段' }).click();
  await expect(parts).toHaveCount(5);
  const edge = bar.getByRole('slider').first();
  const old = await edge.getAttribute('aria-valuenow');
  await edge.press('ArrowRight');
  await expect(edge).not.toHaveAttribute('aria-valuenow', old!);
  const box = (await edge.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 10, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => Number(await edge.getAttribute('aria-valuenow')))
    .toBeGreaterThan(4.5);
  await page.getByRole('button', { name: '整首都是副歌' }).click();
  await expect(parts).toHaveCount(1);
  await page.getByRole('button', { name: '自動分段' }).click();
  await expect(parts.first()).toHaveText('只有主唱');
  await settled(page);
  expect(errors).toEqual([]);
});

test('改音：上一階、方向鍵、不唱、照自動的；換調會重來', async ({ page }) => {
  const errors = await openTool(page, ID);
  await settled(page);
  const roll = page.getByTestId('harmony-notes');
  const panel = page.getByTestId('harmony-note');
  await roll.getByRole('button', { name: /^上和聲第 12 個音/ }).click();
  await expect(panel).toContainText('D5');
  const before = await print(page);
  await page.getByRole('button', { name: '上一階' }).click();
  await expect(panel).toContainText('E5');
  await expect.poll(() => print(page)).not.toBe(before);
  await roll.getByRole('button', { name: /^上和聲第 12 個音/ }).press('ArrowDown');
  await expect(panel).toContainText('D5');
  await roll.getByRole('button', { name: /^上和聲第 12 個音/ }).press('ArrowRight');
  await expect(panel).toContainText('上和聲第 13 個音');
  await page.getByRole('button', { name: '不唱', exact: true }).click();
  await expect(panel).toContainText('不唱');
  await expect(page.getByRole('button', { name: '1 個改過的音全部照自動的' })).toBeVisible();
  await page.getByRole('button', { name: '照自動的', exact: true }).click();
  await expect(panel).not.toContainText('：不唱');
  await page.getByRole('button', { name: '不唱', exact: true }).click();
  await page.getByTestId('harmony-key').click();
  await page.getByRole('option', { name: 'D 大調／B 小調', exact: true }).click();
  await settled(page, 'D 大調／B 小調');
  await expect(page.getByRole('button', { name: /改過的音/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('放自己的歌與伴奏，播放、切換聽哪一個', async ({ page }) => {
  const errors = await openTool(page, ID);
  await settled(page);
  await putAudio(page, '歌聲', '副歌.wav', melody([60, 62, 64, 65, 67, 65, 64, 62, 60]));
  await settled(page, '9 個音，C 大調／A 小調，0:05');
  await putAudio(page, '伴奏', '伴奏.wav', melody([48, 48, 53, 53, 55, 55, 48, 48, 48]));
  await expect(page.getByText('伴奏.wav')).toBeVisible();
  await expect(page.getByRole('switch', { name: '錄的時候放伴奏' })).toBeVisible();
  await settled(page, '9 個音');
  for (const name of ['原本的歌聲', '只有和聲', '加了和聲']) {
    await page.getByRole('radio', { name, exact: true }).click();
    await settled(page);
  }
  const before = await print(page);
  await page.getByRole('button', { name: '播放', exact: true }).click();
  await expect.poll(() => print(page)).not.toBe(before);
  await page.getByRole('button', { name: '暫停', exact: true }).click();
  await page.getByRole('spinbutton', { name: '到第幾秒' }).fill('3');
  await page.getByRole('spinbutton', { name: '到第幾秒' }).press('Enter');
  await settled(page, '5 個音');
  await page.getByRole('button', { name: '換回示範的歌聲' }).click();
  await settled(page, '0:16');
  expect(errors).toEqual([]);
});

test('放著伴奏用麥克風錄音，錄完就配上和聲', async ({ page }) => {
  /* 假的麥克風：440 Hz 的聲音；記下有沒有放伴奏 */
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const out = ctx.createMediaStreamDestination();
      osc.connect(out);
      osc.start();
      return out.stream;
    };
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function () {
      document.body.dataset.band = 'on';
      return play.call(this);
    };
  });
  const errors = await openTool(page, ID);
  await settled(page);
  await putAudio(page, '伴奏', '伴奏.wav', melody([45, 45, 45, 45]));
  await page.getByRole('switch', { name: '錄的時候放伴奏' }).click();
  await page.getByRole('button', { name: '錄音', exact: true }).click();
  await expect(page.getByText('0:02', { exact: true })).toBeVisible({ timeout: 8000 });
  await expect(page.locator('body')).toHaveAttribute('data-band', 'on');
  await page.getByRole('button', { name: '停止' }).click();
  await settled(page, /^1 個音.*0:02/);
  await page
    .getByTestId('harmony-notes')
    .getByRole('button', { name: /^上和聲第 1 個音/ })
    .click();
  await expect(page.getByTestId('harmony-note')).toContainText('主唱 A4');
  expect(errors).toEqual([]);
});

test('沒有旋律的聲音會說明', async ({ page }) => {
  await openTool(page, ID);
  await settled(page);
  const silent = Buffer.from(encodeWav({ sampleRate: 48000, channels: [new Float32Array(48000)] }));
  await putAudio(page, '歌聲', '空白.wav', silent);
  await expect(page.getByText('這段聲音裡找不到旋律')).toBeVisible({ timeout: 20_000 });
  await expect(below(page)).toHaveText('還沒有旋律');
});

test('八種樣子、配色、比例、文字都會重畫', async ({ page }) => {
  const errors = await openTool(page, ID);
  await settled(page);
  await tab(page, '畫面');
  const changes = async (go: () => Promise<unknown>) => {
    const old = await print(page);
    await go();
    await expect.poll(() => print(page), { timeout: 15_000 }).not.toBe(old);
  };
  const styles = page.getByRole('radiogroup', { name: '樣子' });
  for (const name of [
    '方塊追蹤',
    '絲帶',
    '極光',
    '波紋圓環',
    '三條線',
    '捲動音符',
    '合唱團',
    '餘韻薄膜',
  ])
    await changes(() => styles.getByRole('radio', { name }).click());
  await changes(() => page.getByRole('radio', { name: '霓虹' }).click());
  await changes(() => page.getByRole('textbox', { name: '歌名' }).fill('雨停之前'));
  await changes(() => page.getByRole('switch', { name: '顯示和弦與音名' }).click());
  await page.getByRole('radio', { name: /^直/ }).click();
  await expect(below(page)).toContainText('1080 × 1920');
  expect(errors).toEqual([]);
});

test('下載聲音：WAV 的長度、關掉效果會變、四種一起', async ({ page }) => {
  const errors = await openTool(page, ID);
  await settled(page);
  await page.getByRole('switch', { name: '上和聲' }).count();
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'WAV' }).click();
  const get = async () => {
    const d = await download(page, () => page.getByTestId('harmony-audio').click());
    return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
  };
  const mix = await get();
  expect(mix.name).toBe('歌聲和聲產生器－主唱加和聲.wav');
  const pcm = parseWav(new Uint8Array(mix.bytes))!;
  expect(pcm.channels).toHaveLength(2);
  expect(pcm.channels[0]!.length / pcm.sampleRate).toBeCloseTo(18.33, 1);
  await page.getByRole('switch', { name: '加上效果與殘響' }).click();
  const plain = await get();
  expect(plain.bytes.length).toBe(mix.bytes.length);
  expect(plain.bytes.equals(mix.bytes)).toBe(false);
  await page.getByTestId('harmony-kind').click();
  await page.getByRole('option', { name: '只有下和聲' }).click();
  expect((await get()).name).toBe('歌聲和聲產生器－只有下和聲.wav');
  await page.getByRole('radio', { name: 'MP3' }).click();
  const zip = await download(page, () => page.getByTestId('harmony-audio-zip').click());
  expect(zip.suggestedFilename()).toBe('歌聲和聲產生器.zip');
  const text = (await bytesOf(zip)).toString('utf8');
  for (const n of ['01-', '02-', '03-', '04-']) expect(text).toContain(n);
  expect(errors).toEqual([]);
});

test('存成 MP4，再把那支影片當成歌聲放回來 @serial', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await openTool(page, ID);
  await settled(page);
  await page.getByRole('spinbutton', { name: '到第幾秒' }).fill('3.5');
  await page.getByRole('spinbutton', { name: '到第幾秒' }).press('Enter');
  await settled(page, /^\d 個音.*0:03/);
  const movie = async () => {
    await tab(page, '匯出');
    await page.getByRole('radio', { name: '影片' }).click();
    await page.getByRole('combobox', { name: '尺寸' }).click();
    await page.getByRole('option', { name: /^50%/ }).click();
    await page.getByRole('button', { name: /匯出 MP4/ }).click();
    const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
    await expect(link).toBeVisible({ timeout: 60_000 });
    return bytesOf(await download(page, () => link.click()));
  };
  const first = await movie();
  expect(first.subarray(4, 8).toString()).toBe('ftyp');
  expect(first.includes('soun')).toBe(true);
  expect(first.includes('vide')).toBe(true);
  await tab(page, '歌聲');
  const old = await print(page);
  await putAudio(page, '歌聲', '翻唱.mp4', first, 'video/mp4');
  await settled(page, /0:05/);
  await tab(page, '畫面');
  await expect(page.getByRole('switch', { name: '用影片原本的畫面' })).toBeChecked();
  await expect.poll(() => print(page)).not.toBe(old);
  const over = await print(page);
  await page.getByRole('switch', { name: '在上面疊歌聲的畫面與文字' }).click();
  await expect.poll(() => print(page)).not.toBe(over);
  const again = await movie();
  expect(again.includes('vide')).toBe(true);
  expect(errors).toEqual([]);
});

visualTests(ID, (page) => settled(page));
