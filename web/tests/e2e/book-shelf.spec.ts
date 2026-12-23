/** 跑團藏書：加書、查重複、掃條碼、缺集、借出、分享、CSV、專案檔、書架圖 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { ean13Modules } from '../../src/core/barcode';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const list = (page: Page) => page.getByTestId('shelf-list');
const quick = (page: Page) => page.getByTestId('shelf-quick');

/** 假的 Open Library：只認得一本 */
async function library(page: Page, asked: string[] = []) {
  await page.route('https://openlibrary.org/**', (r) => {
    const key = new URL(r.request().url()).searchParams.get('bibkeys') ?? '';
    asked.push(key);
    const body =
      key === 'ISBN:9781568824307'
        ? { [key]: { title: 'Keeper Rulebook', authors: [{ name: 'S. P.' }] } }
        : {};
    return r.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });
  });
}
const example = async (page: Page) => {
  await button(page, '放進範例').click();
  await expect(page.getByTestId('shelf-count')).toHaveText('列出 11 本');
};
/** 條碼的圖（SVG） */
const barcode = (code: string, turn = 0) => {
  const bars = [...ean13Modules(code)]
    .map((b, i) => (b === '1' ? `<rect x="${120 + i * 4}" y="120" width="4" height="160"/>` : ''))
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#e9e4da"/><g transform="rotate(${turn} 320 240)">${bars}</g></svg>`;
};

test('加書：查有沒有買過、重複不加、ISBN 查書名、查不到先記 ISBN', async ({ page }) => {
  const asked: string[] = [];
  await library(page, asked);
  const errors = await openTool(page, 'book-shelf');
  await quick(page).fill('霧港調查員手冊');
  await expect(page.getByTestId('shelf-like')).toHaveText('書架上沒有。');
  await quick(page).press('Enter');
  await expect(list(page)).toContainText('霧港調查員手冊');
  await expect(quick(page)).toBeFocused();
  await expect(quick(page)).toHaveValue('');

  await quick(page).fill('霧港 調查員手冊');
  await expect(page.getByText('《霧港調查員手冊》已經有了。')).toBeVisible();
  await expect(button(page, '加到書架')).toBeDisabled();
  await quick(page).fill('霧港');
  await expect(page.getByTestId('shelf-like')).toHaveText('書架上有 1 本像的：');

  await quick(page).fill('1-56882-430-0');
  await button(page, '加到想買').click();
  await expect(page.getByText('加了《Keeper Rulebook》。')).toBeVisible();
  await expect(page.getByTestId('shelf-stats')).toContainText('想買1本');
  await quick(page).fill('978-957-10-8613-2');
  await button(page, '加到書架').click();
  await expect(page.getByText(/查不到書名，先記下 ISBN/)).toBeVisible();
  await expect(list(page)).toContainText('ISBN 9789571086132');
  await quick(page).fill('9789571086133');
  await expect(page.getByText('這組 ISBN 的數字不對，檢查有沒有打錯。')).toBeVisible();
  expect(asked).toEqual(['ISBN:9781568824307', 'ISBN:9789571086132']);

  /* 補書名；圖書館的連結帶 ISBN */
  await list(page).getByText('ISBN 9789571086132').click();
  await page.getByTestId('shelf-title').fill('補上的書名');
  await expect(list(page)).toContainText('補上的書名');
  await expect(page.getByRole('link', { name: '查圖書館有沒有' })).toHaveAttribute(
    'href',
    /query=9789571086132/,
  );
  expect(errors).toEqual([]);
});

test('連不上 Open Library 也加得進來', async ({ page }) => {
  await page.route('https://openlibrary.org/**', (r) => r.abort());
  await openTool(page, 'book-shelf');
  await quick(page).fill('9781568824307');
  await quick(page).press('Enter');
  await expect(page.getByText(/連不上 Open Library，先記下 ISBN/)).toBeVisible();
  await expect(list(page)).toContainText('ISBN 9781568824307');
});

test('掃條碼：鏡頭一本接一本、同一本不重複加、關掉就放開鏡頭', async ({ page }) => {
  await library(page);
  await page.addInitScript(() => {
    /* 假的鏡頭：把 window.__show(svg) 給的圖一直畫到串流 */
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    let img: HTMLImageElement | null = null;
    setInterval(() => {
      ctx.fillStyle = '#cfc8ba';
      ctx.fillRect(0, 0, 640, 480);
      if (img) ctx.drawImage(img, 0, 0);
    }, 40);
    const w = window as unknown as { __show: (svg: string) => void; __tracks: MediaStreamTrack[] };
    w.__tracks = [];
    w.__show = (svg) => {
      const next = new Image();
      next.onload = () => {
        img = next;
      };
      next.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    };
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => {
          const s = canvas.captureStream(25);
          w.__tracks.push(...s.getTracks());
          return s;
        },
      },
    });
  });
  const errors = await openTool(page, 'book-shelf');
  const show = (svg: string) =>
    page.evaluate((s) => (window as unknown as { __show: (x: string) => void }).__show(s), svg);
  await button(page, '掃條碼').click();
  const lines = page.getByTestId('scan-lines').getByRole('listitem');
  await show(barcode('9781568824307'));
  await expect(lines).toHaveText(['加了《Keeper Rulebook》']);
  await show(barcode('9789571086132', 9));
  await expect(lines).toHaveCount(2);
  await expect(lines.first()).toHaveText('加了 ISBN 9789571086132，查不到書名');
  /* 還在鏡頭前面：不會再加 */
  await page.waitForTimeout(800);
  await expect(lines).toHaveCount(2);
  /* 又拿回第一本 */
  await show(barcode('9781568824307'));
  await expect(lines.first()).toHaveText('《Keeper Rulebook》已經有了');
  await button(page, '掃完了').click();
  await expect(page.getByTestId('shelf-stats')).toContainText('有的2本');
  expect(
    await page.evaluate(() =>
      (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks.map((t) => t.readyState),
    ),
  ).toEqual(['ended']);
  expect(errors).toEqual([]);
});

test('沒有鏡頭時改用照片', async ({ page }) => {
  await library(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: () => Promise.reject(new DOMException('x', 'NotAllowedError')),
      },
    }),
  );
  await openTool(page, 'book-shelf');
  const png = async (svg: string) =>
    Buffer.from(
      await page.evaluate(async (s) => {
        const img = new Image();
        img.src = `data:image/svg+xml,${encodeURIComponent(s)}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = 640;
        c.height = 480;
        c.getContext('2d')?.drawImage(img, 0, 0);
        return c.toDataURL('image/png').split(',')[1] as string;
      }, svg),
      'base64',
    );
  await button(page, '掃條碼').click();
  await expect(page.getByText(/沒有鏡頭的權限/)).toBeVisible();
  const files = [
    { name: '正.png', mimeType: 'image/png', buffer: await png(barcode('9781568824307', 90)) },
    { name: '空.png', mimeType: 'image/png', buffer: await png(barcode('4006381333931')) },
  ];
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    button(page, '選條碼的照片').click(),
  ]);
  await chooser.setFiles(files);
  const lines = page.getByTestId('scan-lines').getByRole('listitem');
  await expect(lines).toHaveCount(2);
  await expect(lines.nth(1)).toHaveText('加了《Keeper Rulebook》');
  await expect(lines.nth(0)).toContainText('空.png：讀不到書的條碼');
});

test('缺集放進想買、買到了、借出、買兩次、篩選', async ({ page }) => {
  const errors = await openTool(page, 'book-shelf');
  await example(page);
  await expect(list(page)).toContainText('缺 3 集');
  await page.getByRole('radio', { name: '缺集' }).click();
  const series = page.getByTestId('shelf-series');
  await expect(series).toContainText('缺第 4、6、7 集');
  await button(page, '缺的放進想買').click();
  await expect(series).toContainText('想買第 4、6、7 集');
  await expect(button(page, '缺的放進想買')).toBeDisabled();
  await page.getByRole('radio', { name: '清單', exact: true }).click();
  await page.getByRole('radio', { name: '想買' }).first().click();
  await expect(page.getByTestId('shelf-count')).toHaveText('列出 4 本，想買的全部加起來 1,300 元');
  await list(page).getByText('北境諸城').click();
  await button(page, '買到了').click();
  await expect(list(page)).not.toContainText('北境諸城');

  await page.getByRole('radio', { name: '買兩次' }).click();
  await expect(list(page).getByRole('listitem')).toHaveCount(1);
  await page.getByRole('radio', { name: '借出' }).click();
  await list(page).getByText('霧港怪談 守密人參考書').click();
  await button(page, /^借出去/).click();
  await button(page, '還回來了').click();
  await expect(page.getByTestId('shelf-count')).toHaveText('沒有符合的書。');

  await page.getByRole('radio', { name: '有的' }).click();
  await button(page, '篩選').click();
  await page.getByRole('combobox', { name: '類型' }).last().click();
  await page.getByRole('option', { name: '劇本' }).click();
  await expect(page.getByTestId('shelf-count')).toHaveText('列出 2 本');
  await page.getByRole('searchbox', { name: '找書' }).fill('鹽');
  await expect(page.getByTestId('shelf-count')).toHaveText('列出 1 本');
  /* 被篩選擋住的不可以又加一本；真的沒有的可以直接加 */
  await page.getByRole('searchbox', { name: '找書' }).fill('星塵貨運公司');
  await expect(page.getByText(/^書架上有這本/)).toBeVisible();
  await page.getByRole('searchbox', { name: '找書' }).fill('月下電報');
  await button(page, '加到想買').click();
  await expect(page.getByTestId('shelf-stats')).toContainText('想買4本');
  expect(errors).toEqual([]);
});

test('加一整套、貼上表格；復原、重做', async ({ page }) => {
  const errors = await openTool(page, 'book-shelf');
  await button(page, /^加一整套/).click();
  await page.getByTestId('shelf-series-name').fill('灰塔年代記');
  await button(page, '加 10 集到書架').click();
  await expect(page.getByTestId('shelf-stats')).toContainText('有的10本');
  await expect(page.getByText('這幾集都記過了。')).toBeVisible();
  await nextStep(page);
  await button(page, /^貼上清單/).click();
  await page
    .getByTestId('shelf-paste')
    .fill('書名\t系統\t價格\n灰塔年代記 3\t\t\n北境諸城\t龍脊大陸\t980');
  await expect(page.getByTestId('shelf-paste-count')).toHaveText('讀到 2 本，1 本已經有了會跳過。');
  await button(page, '加 1 本').click();
  await expect(page.getByTestId('shelf-stats')).toContainText('有的11本');
  await page.getByRole('button', { name: '復原' }).click();
  await expect(page.getByTestId('shelf-stats')).toContainText('有的10本');
  await page.getByRole('button', { name: '重做' }).click();
  await expect(page.getByTestId('shelf-stats')).toContainText('有的11本');
  await page.reload();
  await expect(page.getByTestId('shelf-stats')).toContainText('有的11本');
  expect(errors).toEqual([]);
});

test('新加的書先填好；一本書的其他欄位、兩個地方、借出、系列', async ({ page }) => {
  const errors = await openTool(page, 'book-shelf');
  await button(page, /^新加的書先填好/).click();
  await page.getByRole('textbox', { name: '系統' }).fill('霧港怪談');
  await page.getByRole('combobox', { name: '類型' }).click();
  await page.getByRole('option', { name: '劇本' }).click();
  await page.getByRole('group', { name: '常見的地方' }).getByText('BOOTH').click();
  await page.getByRole('radio', { name: '電子' }).click();
  await quick(page).fill('鹽之燈塔 第 2 集');
  await quick(page).press('Enter');
  const row = list(page).getByRole('listitem');
  await expect(row).toContainText('劇本');
  await expect(row).toContainText('霧港怪談・BOOTH（電子）');

  await row.click();
  await expect(page.getByRole('textbox', { name: '系列名稱' })).toHaveValue('鹽之燈塔');
  await page.getByRole('textbox', { name: '作者' }).fill('周以晴');
  await page.getByRole('textbox', { name: '出版社' }).fill('夜航');
  await page.getByRole('textbox', { name: '備註' }).fill('給新手');
  await page.getByTestId('shelf-status').click();
  await page.getByRole('option', { name: '跑過了' }).click();
  await page.getByRole('group', { name: '加一個地方' }).getByText('實體店').click();
  await expect(row).toContainText('霧港怪談・周以晴・BOOTH（電子）、實體店（紙本）');
  await expect(row).toContainText('跑過了');
  await button(page, /^借出去/).click();
  await page.getByRole('textbox', { name: '借給誰' }).fill('阿哲');
  await page.getByLabel('哪一天借的').fill('2026-12-01');
  await expect(row).toContainText('借給阿哲（2026-12-01）');
  await page.getByLabel('ISBN', { exact: true }).fill('1-56882-430-0');
  await expect(page.getByLabel('ISBN', { exact: true })).toHaveValue('9781568824307');
  await page.getByLabel('全部幾集').fill('3');
  await page.getByLabel('全部幾集').blur();
  await page.getByRole('radio', { name: '缺集' }).click();
  await expect(page.getByTestId('shelf-series')).toContainText('缺第 1、3 集');
  await button(page, '從書架拿掉').click();
  await expect(page.getByText('書架還是空的')).toBeVisible();
  expect(errors).toEqual([]);
});

test('分享書單：對方看得到、沒有價格與備註、可以放進自己的想買', async ({ page, browser }) => {
  const errors = await openTool(page, 'book-shelf');
  await example(page);
  await page.getByRole('radio', { name: '全部' }).click();
  await tab(page, '匯出');
  await button(page, '分享書單').click();
  const dialog = page.getByTestId('shelf-share');
  const url = await dialog.getByRole('textbox').inputValue();
  expect(url).toContain('#b=');

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const other = await context.newPage();
  const bad: string[] = [];
  other.on('pageerror', (e) => bad.push(e.message));
  await other.goto(url);
  const shared = other.getByTestId('shared-list');
  await expect(shared).toContainText('北境諸城');
  await expect(shared).toContainText('13 本');
  for (const secret of ['980', '第 112 頁', '阿哲', 'BOOTH', '博客來'])
    await expect(shared).not.toContainText(secret);
  expect(
    await other.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  await other.getByRole('searchbox').fill('北境');
  await other.getByRole('button', { name: '我也想買' }).click();
  await expect(shared).toContainText('在你的想買清單');
  await other.getByRole('button', { name: '看我的書架' }).click();
  await expect(other.getByTestId('shelf-stats')).toContainText('想買1本');
  expect(new URL(other.url()).hash).toBe('');
  /* 壞掉的連結 */
  await other.goto(`${url.split('#')[0]}#b=xxxx`);
  await expect(other.getByText('這個書單連結讀不出來').first()).toBeVisible();
  await context.close();
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test('CSV、專案檔、書架圖', async ({ page }) => {
  const errors = await openTool(page, 'book-shelf');
  await example(page);
  await tab(page, '匯出');
  const csv = await bytesOf(await download(page, () => button(page, /^下載 CSV/).click()));
  expect(csv.toString('utf8')).toContain('霧港調查員手冊,沈默然,燈塔工房,霧港怪談,規則書');

  await page.getByRole('radio', { name: '書架圖' }).click();
  await expect(page.getByTestId('shelf-canvas')).toBeVisible();
  const before = await canvasPrint(page, 'shelf-canvas');
  await page.getByRole('radio', { name: '想買' }).first().click();
  await expect.poll(() => canvasPrint(page, 'shelf-canvas')).not.toBe(before);
  const png = await download(page, async () => {
    await button(page, '匯出 PNG').click();
    await page.getByTestId('export-result').getByRole('link', { name: '下載' }).click();
  });
  const bytes = await bytesOf(png);
  expect(bytes.readUInt32BE(16)).toBe(2400);

  const menu = page.getByRole('button', { name: '專案', exact: true });
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await readFile(await file.path());
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(page.getByText('書架還是空的')).toBeVisible();
  await menu.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/json',
    buffer,
  });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(page.getByTestId('shelf-stats')).toContainText('有的11本');
  expect(errors).toEqual([]);
});

test.describe('book-shelf', () => visualTests('book-shelf', example));
