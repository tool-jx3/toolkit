/**
 * 3D 建模用語圖解（F01～F13；F14 在 docTools.spec.ts）。規格：docs/refactor/specs/modeling-terms.md 第 6 節。
 * 示範好不好懂另外目視，這裡看 100 個都開得起來、操作對不對、檔案對不對。
 */
import { expect, type Page, test } from '@playwright/test';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'modeling-terms';
const CANVAS = 'modeling-terms-canvas';
test.describe.configure({ timeout: 90_000 });

interface Hook {
  doc(): { steps: { term: string }[]; stars: string[]; learned: string[]; scores: object };
  view(): { term: string; round: { term: string; kind: string }[]; at: number };
  stage(): {
    load(id: string, values: Record<string, number>): void;
    seek(t: number): void;
  } | null;
  terms: { id: string; knobs?: { id: string; min: number; max: number }[] }[];
  clockNow: { time: number };
}
const hook = <R>(page: Page, fn: (h: Hook) => R): Promise<R> =>
  page.evaluate(
    (src) =>
      (new Function(`return (${src})`)() as (h: unknown) => unknown)(
        (window as unknown as { __terms: unknown }).__terms,
      ),
    fn.toString(),
  ) as Promise<R>;
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });
const title = (page: Page) => page.getByTestId('term-title');
const card = (page: Page, name: string) =>
  page.getByTestId('term-list').getByRole('button', { name: new RegExp(`^${name} `) });
const prompt = (page: Page, name = '給 AI 的指令') => page.getByRole('textbox', { name });
async function hold(page: Page) {
  const pause = button(page, '暫停');
  if (await pause.isVisible()) await pause.click();
}
async function save(page: Page, name: string): Promise<{ name: string; bytes: Buffer }> {
  await button(page, name).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('找用語：分類、搜尋、收藏、相關的用語、網址', async ({ page }) => {
  const errors = await openTool(page, ID);
  await expect(page.getByTestId('term-list').getByRole('listitem')).toHaveCount(8);
  await page.getByRole('searchbox', { name: '搜尋' }).fill('bevel');
  await card(page, '倒角').click();
  await expect(title(page)).toHaveText('倒角 Bevel');
  expect(new URL(page.url()).hash).toBe('#bevel');
  await button(page, '收藏').click();
  await page.getByRole('searchbox', { name: '搜尋' }).fill('');
  await page.getByRole('combobox', { name: '分類' }).click();
  await page.getByRole('option', { name: '收藏的' }).click();
  await expect(page.getByTestId('term-list').getByRole('listitem')).toHaveCount(1);
  await page.getByRole('group', { name: '相關的用語' }).getByRole('button').first().click();
  await expect(title(page)).not.toHaveText('倒角 Bevel');

  await page.goto('about:blank');
  await page.goto(`/tools/${ID}/#lathe`);
  await expect(title(page)).toHaveText(/^旋轉成形/);
  await button(page, '下一個用語').click();
  await expect(title(page)).not.toHaveText(/^旋轉成形/);
  expect(errors).toEqual([]);
});

test('示範：時間軸、線框、鍵盤、數值和指令一起變', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByRole('searchbox', { name: '搜尋' }).fill('bevel');
  await card(page, '倒角').click();
  await hold(page);
  const bar = page.getByRole('slider', { name: '時間軸' });
  await bar.press('End');
  await page.waitForTimeout(300);
  const seen = [await canvasPrint(page, CANVAS)];
  const next = async () => {
    await page.waitForTimeout(400);
    seen.push(await canvasPrint(page, CANVAS));
  };
  await button(page, '線框').click();
  await next();
  await page.getByTestId(CANVAS).focus();
  await page.keyboard.press('ArrowLeft');
  await next();
  const before = await prompt(page).inputValue();
  await page.getByTestId('term-knobs').getByRole('slider').first().press('End');
  await next();
  expect(await prompt(page).inputValue()).not.toBe(before);
  expect(new Set(seen).size).toBe(4);
  await button(page, '回到預設').click();
  await expect(prompt(page)).toHaveValue(before);
  expect(errors).toEqual([]);
});

test('100 個示範都開得起來，數值拉到底也不會壞 @serial', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await openTool(page, ID);
  await hold(page);
  const n = await page.evaluate(async () => {
    const h = (window as unknown as { __terms: Hook }).__terms;
    const s = h.stage();
    if (!s) throw new Error('沒有 3D 畫面');
    for (const t of h.terms)
      for (const end of ['min', 'max'] as const) {
        s.load(t.id, Object.fromEntries((t.knobs ?? []).map((k) => [k.id, k[end]])));
        for (const at of [0.5, 2.5, 5, 9]) s.seek(at);
        await new Promise((r) => requestAnimationFrame(r));
      }
    return h.terms.length;
  });
  expect(n).toBe(100);
  expect(errors).toEqual([]);
});

test('指令：自己的對象、軟體、規則、複製', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, ID);
  await page.getByRole('textbox', { name: '要處理的東西' }).fill('酒館的吧台');
  await page.getByRole('radio', { name: 'Blender' }).click();
  await page.getByRole('switch', { name: '附上共通規則' }).click();
  await expect(prompt(page)).toHaveValue(/對象：酒館的吧台[\s\S]*Z 軸朝上/);
  await button(page, '複製指令').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('酒館的吧台');

  await tab(page, '規則');
  await page.getByRole('radio', { name: '公釐' }).click();
  await page.getByRole('switch', { name: '每做完一步先停下來' }).click();
  await page.getByRole('textbox', { name: '其他規則' }).fill('不要貼圖');
  await expect(prompt(page, '共通規則')).toHaveValue(/公釐[\s\S]*先停下來[\s\S]*不要貼圖/);
  expect(errors).toEqual([]);
});

test('步驟：套用現成的、加一步、改字、拿掉', async ({ page }) => {
  const errors = await openTool(page, ID);
  await button(page, '加進步驟').click();
  await tab(page, '步驟');
  const plan = prompt(page, '整份指令');
  await expect(plan).toHaveValue(/1\. 頂點、邊、面/);
  await page.getByRole('button', { name: /^寶箱/ }).click();
  await page.getByRole('alertdialog').getByRole('button').last().click();
  await expect(plan).toHaveValue(/木寶箱[\s\S]*6\. 原點/);
  expect((await hook(page, (h) => h.doc())).steps).toHaveLength(6);
  await expect(title(page)).toHaveText(/^粗模/);
  await page.getByRole('textbox', { name: '對象', exact: true }).fill('骨董箱');
  await expect(plan).toHaveValue(/對象：骨董箱/);
  await button(page, '拿掉選取的').click();
  expect((await hook(page, (h) => h.doc())).steps).toHaveLength(5);
  await expect(plan).not.toHaveValue(/骨董箱/);
  expect(errors).toEqual([]);
});

test('測驗：三種題型做完一輪，答案不會先露出來', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '測驗');
  await button(page, '自己寫指令').click();
  await button(page, '開始（10 題）').click();
  let right = 0;
  for (let i = 0; i < 10; i++) {
    const q = await hook(page, (h) => h.view().round[h.view().at]!);
    if (q.kind === 'write') {
      await expect(title(page)).not.toHaveText('這是哪一個用語？');
      await page.getByRole('textbox', { name: '你的指令' }).fill('弄漂亮一點');
      await button(page, '檢查').click();
      await expect(page.getByTestId('quiz-grade').getByLabel('沒寫到').first()).toBeVisible();
      await expect(page.getByText('參考寫法', { exact: true })).toBeVisible();
    } else {
      await expect(title(page)).toHaveText('這是哪一個用語？');
      await expect(prompt(page)).toHaveCount(0);
      const options = page.getByTestId('quiz-options').getByRole('button');
      await expect(options).toHaveCount(4);
      await options.nth(i % 4).click();
      if (await page.getByText('答對了。').isVisible()) right++;
      await expect(title(page)).not.toHaveText('這是哪一個用語？');
    }
    await button(page, i < 9 ? '下一題' : '看成績').click();
  }
  await expect(page.getByText(`答對 ${right} 題，共 10 題`)).toBeVisible();
  await expect(page.getByText('累計成績')).toBeVisible();
  expect((await hook(page, (h) => h.doc())).learned).toHaveLength(right);
  await button(page, '只練答錯的').click();
  await expect(page.getByText(/^第 1 題/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('匯出：透明的圖、GIF、GLB @serial', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByRole('searchbox', { name: '搜尋' }).fill('bevel');
  await card(page, '倒角').click();
  await hold(page);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '有底色' }).click();
  const png = await save(page, '匯出 PNG');
  expect(png.name).toBe('3D建模用語_倒角.png');
  const chunks = parseChunks(png.bytes);
  const head = readIhdr(chunks);
  expect([head.width, head.height]).toEqual([1600, 1000]);
  const idat = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const px = decodePixels(new Uint8Array(idat), head.width, head.height, head.colorType);
  expect(px[3]).toBe(0);
  expect(px[(550 * 1600 + 800) * 4 + 3]).toBe(255);

  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: 'GIF' }).click();
  await page.getByRole('radio', { name: '轉一圈' }).click();
  const gif = await save(page, '匯出 GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  let frames = 0;
  for (let i = 0; i < gif.bytes.length - 3; i++)
    if (gif.bytes[i] === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4) frames++;
  expect(frames).toBeGreaterThan(20);

  await button(page, '3D 檔').click();
  await button(page, '匯出 GLB').click();
  const link = page.getByRole('link', { name: '下載' }).last();
  await expect.poll(() => link.getAttribute('download'), { timeout: 30_000 }).toMatch(/\.glb$/);
  const glb = await bytesOf(await download(page, () => link.click()));
  expect(glb.subarray(0, 4).toString()).toBe('glTF');
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  expect(json.meshes.length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await hold(page);
  await page
    .getByRole('slider', { name: /時間|播放/ })
    .first()
    .press('End');
  await page.waitForTimeout(500);
});
