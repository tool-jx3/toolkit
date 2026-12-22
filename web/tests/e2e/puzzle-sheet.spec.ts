/// <reference path="../../src/types/gifenc.d.ts" />
/**
 * 謎題紙產生器（建置產物 tools/puzzle-sheet/）的端對端測試：
 * - 開頁畫面、四個範例、頁尾、沒有錯誤；空白開始；
 * - 找字：詞表、放不下時照著加大、換一題與復原；迷宮：藏的話、入口出口；數獨：答案格、做不到的數字；
 * - 數織：滑鼠與鍵盤畫圖（一步復原）、文字變成圖、圖片與門檻、改一格就好、先給幾格；
 * - 匯出：題目與解答 PNG（透明底、倍率）、GM 說明、整組 ZIP、列印兩頁 A4；專案檔、自動儲存、全部重來與上次的作業；
 * - 題目還在產生時匯出、放不下的詞、用舊的方法產生的題目、列印的分頁與 A3；
 * - 玩家的 HTML：從 file:// 開、擋掉所有外部請求，用滑鼠把四種各解一遍；390 寬用觸控；
 * - 390／360／320 寬沒有橫向捲動；視覺基準 1280、390。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { createProjectFile } from '../../src/core/storage/project';
import { createRandom } from '../../src/core/timeline/random';
import { getTool, outputDir } from '../../src/registry';
import { makePuzzle, type Puzzle, requestOf } from '../../src/tools/puzzle-sheet/make';
import type { Doc } from '../../src/tools/puzzle-sheet/model';
import { packPuzzle } from '../../src/tools/puzzle-sheet/saved';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('puzzle-sheet') ?? { id: 'puzzle-sheet', status: 'next' })}/`;
const KEY = 'trpg-toolkit:puzzle-sheet';

type SampleName = '找字' | '迷宮' | '數織' | '數獨';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '謎題紙產生器' })).toBeVisible();
  return errors;
}

const sheet = (page: Page) => page.getByTestId('sheet');
const check = (page: Page) => page.getByTestId('check');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const exportPanel = (page: Page) => page.getByRole('region', { name: '匯出' });

/** 等題目做好、畫好 */
async function ready(page: Page) {
  await expect(page.getByTestId('making')).toHaveText('');
  await expect(sheet(page)).toHaveAttribute('data-painted', /\d/);
  await expect(check(page)).toHaveAttribute('aria-busy', 'false');
}

/** 從開頁畫面挑一個範例 */
async function begin(page: Page, name: SampleName) {
  const errors = await open(page);
  await page.getByRole('button', { name: new RegExp(`^${name}：`) }).click();
  await ready(page);
  return errors;
}

async function stored(page: Page): Promise<Doc> {
  const raw = await page.evaluate((k) => localStorage.getItem(k), KEY);
  return JSON.parse(raw as string).state.data;
}
/** 等自動儲存寫進去（test 回傳 true 為止） */
async function saved(page: Page, ok: (d: Doc) => boolean): Promise<Doc> {
  await expect
    .poll(async () => {
      const raw = await page.evaluate((k) => localStorage.getItem(k), KEY);
      return !!raw && ok(JSON.parse(raw).state.data);
    })
    .toBe(true);
  return stored(page);
}

const picture = (page: Page) => sheet(page).evaluate((c) => (c as HTMLCanvasElement).toDataURL());

async function download(page: Page, click: () => Promise<unknown>) {
  const [dl] = await Promise.all([page.waitForEvent('download'), click()]);
  return {
    name: dl.suggestedFilename(),
    bytes: new Uint8Array(readFileSync((await dl.path()) as string)),
  };
}

/** 匯出區選一種格式、匯出、下載 */
async function exportAs(page: Page, label: string) {
  const panel = exportPanel(page);
  await panel.getByRole('radio', { name: label, exact: true }).click();
  await panel.getByRole('button', { name: `匯出 ${label}`, exact: true }).click();
  return download(page, () => panel.getByRole('link', { name: '下載' }).click());
}

function png(bytes: Uint8Array) {
  const chunks = parseChunks(bytes);
  const ihdr = readIhdr(chunks);
  const idat = chunks.filter((c) => c.type === 'IDAT');
  const z = new Uint8Array(idat.reduce((n, c) => n + c.data.length, 0));
  let o = 0;
  for (const c of idat) {
    z.set(c.data, o);
    o += c.data.length;
  }
  const px = decodePixels(z, ihdr.width, ihdr.height, ihdr.colorType);
  return {
    ...ihdr,
    at: (x: number, y: number) =>
      Array.from(px.slice((y * ihdr.width + x) * 4, (y * ihdr.width + x) * 4 + 4)),
  };
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

async function closeToasts(page: Page) {
  for (const b of await page.getByRole('button', { name: '關閉通知' }).all()) await b.click();
  await expect(page.getByRole('button', { name: '關閉通知' })).toHaveCount(0);
  await page.mouse.move(0, 0);
}

test.describe('1280 寬', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

  test('開頁畫面：四個範例都做得出來、頁尾只有靈感來源', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('footer')).toHaveText(
      '靈感來源：monitacodes/large-print-word-search-generator',
    );
    await expect(page.getByRole('heading', { name: '要出哪一種謎題？' })).toBeVisible();
    await page.getByRole('button', { name: /^找字：/ }).click();
    await ready(page);
    await expect(page.getByTestId('word-count')).toHaveText('12 個詞');
    await expect(page.getByTestId('check-ok')).toHaveText('每個詞都找得到，而且只有一處。');
    for (const [name, ok] of [
      ['迷宮', '只有一條路走得到出口。'],
      ['數織', '只有一個解。一行一行推就解得開，不用猜。'],
      ['數獨', '只有一個解。'],
    ] as const) {
      const before = await picture(page);
      await page.getByTestId('samples').click();
      await page.getByRole('button', { name: new RegExp(`^${name}：`) }).click();
      await page.getByRole('button', { name: '套用', exact: true }).click();
      await expect(page.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true');
      await ready(page);
      await expect(page.getByTestId('check-ok')).toHaveText(ok);
      await expect(page.getByTestId('samples')).toBeFocused();
      expect(await picture(page)).not.toBe(before);
    }
    expect(errors).toEqual([]);
  });

  test('空白開始、找字：詞表、提示、放不下時照著加大、換一題、復原', async ({ page }) => {
    const errors = await open(page);
    await page.getByRole('button', { name: '空白開始' }).click();
    await expect(page.getByTestId('preview-empty')).toContainText('寫下要藏的詞');
    const list = page.getByTestId('word-list');
    await list.fill('懷錶：停在三點\n教堂、鐘樓、燈塔\n燈\n教堂\nLantern');
    await ready(page);
    await expect(page.getByTestId('word-count')).toHaveText('5 個詞');
    await expect(page.getByText('不到兩個字，沒有用：燈')).toBeVisible();
    await expect(page.getByText('重複的只用一次：教堂')).toBeVisible();
    await expect(check(page)).toContainText('5／5');

    /* 指定大小：放不下時說要加大到多少 */
    await page.getByRole('switch', { name: '自動大小' }).click();
    await page.getByTestId('words-message').fill('第三排書架後面有門');
    for (const name of ['欄', '列']) {
      const box = page.getByRole('spinbutton', { name, exact: true });
      await box.fill('5');
      await box.press('Enter');
    }
    await expect(check(page)).toContainText(/加大到 \d+ × \d+ 就放得下/);
    await page.getByTestId('enlarge').click();
    await expect(page.getByTestId('check-ok')).toBeVisible();
    const d = await saved(page, (x) => x.words.cols > 5);
    const p = makePuzzle(requestOf(d)) as Puzzle;
    expect(p.kind === 'words' && [p.missing, p.unplaced, p.message.length]).toEqual([0, [], 9]);

    /* 換一題：題目不同；復原回到同一張 */
    await ready(page);
    const first = await picture(page);
    await page.getByTestId('again').click();
    await expect.poll(() => picture(page)).not.toBe(first);
    await ready(page);
    await page.keyboard.press('Control+z');
    await expect.poll(() => picture(page)).toBe(first);
    expect(errors).toEqual([]);
  });

  test('迷宮與數獨：藏的話、走到中央、答案格、做不到的數字', async ({ page }) => {
    const errors = await begin(page, '迷宮');
    await page.getByTestId('maze-message').fill('往左轉三次就會看見井底的祭壇');
    await ready(page);
    await expect(check(page)).toContainText('14');
    await page.getByRole('combobox', { name: '入口與出口' }).click();
    await page.getByRole('option', { name: '走到中央' }).click();
    await ready(page);
    const d = await saved(page, (x) => x.maze.gates === 'center' && x.maze.message.length > 10);
    const p = makePuzzle(requestOf(d)) as Puzzle;
    expect(p.kind === 'maze' && p.path.map((k) => p.letters[k]).join('')).toBe(
      '往左轉三次就會看見井底的祭壇',
    );

    await page.getByRole('radio', { name: '數獨' }).click();
    await ready(page);
    await page.getByTestId('sudoku-code').fill('1905');
    await expect(check(page)).toContainText('數獨沒有 0');
    await page.getByTestId('sudoku-code').fill('8642');
    await expect(page.getByTestId('check-ok')).toBeVisible();
    await page.getByRole('radio', { name: '專家' }).click();
    await ready(page);
    const s = await saved(page, (x) => x.sudoku.level === 4 && x.sudoku.code === '8642');
    const q = makePuzzle(requestOf(s)) as Puzzle;
    expect(q.kind === 'sudoku' && q.answer.map((k) => q.solution[k]).join('')).toBe('8642');
    await tab(page, '玩家與 GM').click();
    await expect(page.getByTestId('gm-text')).toContainText('線索：8642');
    expect(errors).toEqual([]);
  });

  test('數織：滑鼠與鍵盤畫、一步復原、文字、圖片與門檻、改一格、先給幾格', async ({ page }) => {
    const errors = await open(page);
    await page.getByRole('radio', { name: '數織' }).click();
    await expect(page.getByTestId('preview-empty')).toContainText('畫一張圖');
    const ed = page.getByTestId('picture-editor');
    await ed.scrollIntoViewIfNeeded();
    const box = (await ed.boundingBox()) as { x: number; y: number; width: number; height: number };
    const at = (c: number, r: number) =>
      [box.x + ((c + 0.5) * box.width) / 15, box.y + ((r + 0.5) * box.height) / 15] as const;
    /* 快速拖一條斜線：中間不會漏 */
    await page.mouse.move(...at(2, 2));
    await page.mouse.down();
    await page.mouse.move(...at(8, 8));
    await page.mouse.up();
    const count = (d: Doc) => d.nonogram.bits.replace(/0/g, '').length;
    let d = await saved(page, (x) => count(x) === 7);
    expect(d.nonogram.bits[2 * 15 + 2] + d.nonogram.bits[5 * 15 + 5]).toBe('11');
    await expect(check(page)).toContainText(/先給 \d+ 格之後/);
    /* 關掉先給：說不只一個解 */
    await page.getByRole('switch', { name: '不能不猜時先給幾格' }).click();
    await expect(check(page)).toContainText('不只一個解');
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await saved(page, (x) => count(x) === 0);
    /* 鍵盤 */
    await ed.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    d = await saved(page, (x) => count(x) === 1);
    expect(d.nonogram.bits[15]).toBe('1');
    /* 放大來畫（對話框） */
    await page.getByRole('button', { name: '放大來畫' }).click();
    const large = page.getByTestId('picture-editor-big');
    const area = (await large.boundingBox()) as { width: number; height: number };
    expect(area.width).toBeGreaterThan(box.width);
    await large.click({ position: { x: area.width - 5, y: area.height - 5 } });
    d = await saved(page, (x) => count(x) === 2);
    expect(d.nonogram.bits.at(-1)).toBe('1');
    await page.keyboard.press('Escape');

    /* 文字 */
    await page.getByRole('radio', { name: '文字' }).click();
    await page.getByTestId('picture-text').fill('井底');
    await page.getByTestId('picture-text-make').click();
    d = await saved(page, (x) => count(x) > 40);
    expect(d.nonogram.cols).toBeGreaterThan(20);
    expect(d.nonogram.cols).toBeLessThan(28);
    expect(d.nonogram.rows).toBeLessThan(16);
    /* 像素字對得準：「井」有上下兩橫（各 10 格以上） */
    const rows = Array.from({ length: d.nonogram.rows }, (_, r) =>
      d.nonogram.bits.slice(r * d.nonogram.cols, r * d.nonogram.cols + 13),
    );
    expect(rows.filter((r) => /1{10}/.test(r))).toHaveLength(2);
    await ready(page);

    /* 圖片：黑色的方塊在白底上；門檻與反相 */
    await page.getByRole('radio', { name: '圖片' }).click();
    const px = new Uint8Array(100 * 100 * 4).fill(255);
    for (let y = 20; y < 80; y++)
      for (let x = 20; x < 80; x++) px.set([0, 0, 0, 255], (y * 100 + x) * 4);
    for (let y = 0; y < 10; y++)
      for (let x = 0; x < 100; x++) px.set([150, 150, 150, 255], (y * 100 + x) * 4);
    for (const name of ['寬', '高']) {
      const field = page.getByRole('spinbutton', { name, exact: true });
      await field.fill('10');
      await field.press('Enter');
    }
    await page
      .locator('input[type="file"]')
      .first()
      .setInputFiles({
        name: '方塊.png',
        mimeType: 'image/png',
        buffer: Buffer.from(await encodePng(px, 100, 100)),
      });
    d = await saved(page, (x) => count(x) === 36);
    expect(d.nonogram.photo?.name).toBe('方塊.png');
    await expect(page.getByTestId('check-ok')).toContainText('不用猜');
    const threshold = page.getByRole('spinbutton', { name: '門檻' });
    await threshold.fill('70');
    await threshold.press('Enter');
    await saved(page, (x) => count(x) === 46);
    await page.getByRole('switch', { name: '黑白反過來' }).click();
    await saved(page, (x) => x.nonogram.invert && count(x) > 50);

    /* 建議改的格子：照著改就不用猜 */
    const project = {
      ...d,
      nonogram: {
        ...d.nonogram,
        cols: 5,
        rows: 5,
        help: false,
        bits: `100000100${'0'.repeat(16)}`,
      },
    };
    const file = test.info().outputPath('p.json');
    writeFileSync(file, JSON.stringify(createProjectFile('puzzle-sheet', 1, project)));
    await page.getByRole('button', { name: '專案' }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('menuitem', { name: /開啟專案檔/ }).click(),
    ]);
    await chooser.setFiles(file);
    await page.getByRole('button', { name: '開啟', exact: true }).click();
    await saved(page, (x) => x.nonogram.cols === 5);
    await ready(page);
    const edits = page.getByTestId('edits').getByRole('button');
    await edits.first().click();
    await expect(page.getByTestId('check-ok')).toContainText('不用猜');
    expect(errors).toEqual([]);
  });

  test('匯出：題目、解答、透明底、GM 說明、整組 ZIP、列印兩頁', async ({ page }) => {
    const errors = await begin(page, '數獨');
    const q = await exportAs(page, '題目 PNG');
    expect(q.name).toBe('保險箱旁的報紙_題目.png');
    const a = png(q.bytes);
    expect(a.width).toBe(1240);
    expect(a.at(3, a.height - 3)[3]).toBe(255);
    const s = await exportAs(page, '解答 PNG');
    expect(s.name).toBe('保險箱旁的報紙_解答.png');
    expect(png(s.bytes).height).toBeGreaterThan(a.height);
    await page.getByRole('checkbox', { name: '透明底' }).click();
    const t = png((await exportAs(page, '題目 PNG')).bytes);
    expect(t.at(3, 3)[3]).toBe(0);
    await page.getByRole('checkbox', { name: '透明底' }).click();

    const gm = await exportAs(page, 'GM 說明（TXT）');
    expect(gm.name).toBe('保險箱旁的報紙_GM說明.txt');
    expect(strFromU8(gm.bytes)).toContain('線索：1924');
    const zip = await exportAs(page, '整組 ZIP');
    expect(zip.name).toBe('保險箱旁的報紙.zip');
    expect(Object.keys(unzipSync(zip.bytes)).sort()).toEqual(
      [
        '保險箱旁的報紙_題目.png',
        '保險箱旁的報紙_解答.png',
        '保險箱旁的報紙_玩家.html',
        '保險箱旁的報紙_GM說明.txt',
      ].sort(),
    );

    await page.getByRole('button', { name: '題目＋解答' }).click();
    const frame = page.frameLocator('iframe[data-paged-print]');
    await expect(frame.locator('.paged-print-page img')).toHaveCount(2);
    const size = await frame
      .locator('img')
      .first()
      .evaluate((i) => [
        (i as HTMLImageElement).naturalWidth,
        (i as HTMLImageElement).naturalHeight,
      ]);
    expect(size[1] / size[0]).toBeCloseTo(297 / 210, 2);
    expect(errors).toEqual([]);
  });

  test('自動儲存、專案檔、全部重來與上次的作業', async ({ page }) => {
    const errors = await begin(page, '迷宮');
    await tab(page, '紙面').click();
    await page.getByTestId('sheet-title').fill('地下水路');
    await page.getByRole('radio', { name: '暗紅' }).click();
    const d = await saved(page, (x) => x.look.theme === 'crimson' && x.title === '地下水路');
    await ready(page);
    const now = await picture(page);
    await page.reload();
    await ready(page);
    await expect.poll(() => picture(page)).toBe(now);
    const file = await download(page, () => page.keyboard.press('Control+s'));
    expect(file.name).toBe('地下水路.json');
    /* 專案檔也存做好的題目與產生方法的版本 */
    const { puzzles, ...settings } = JSON.parse(strFromU8(file.bytes)).data;
    expect(settings).toEqual(d);
    expect(puzzles.maze).toMatchObject({ version: 1, puzzle: { kind: 'maze', cols: 18 } });
    expect(puzzles.maze.puzzle).toEqual(makePuzzle(requestOf(d)));

    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: /重來|重設/ }).click();
    await page.getByRole('button', { name: '全部重來', exact: true }).click();
    await expect(page.getByRole('heading', { name: '要出哪一種謎題？' })).toBeVisible();
    await page.getByRole('button', { name: /回到上次的作業/ }).click();
    await ready(page);
    await expect.poll(() => picture(page)).toBe(now);
    expect(errors).toEqual([]);
  });

  test('題目還在產生時按匯出：等背景做好再匯出，畫面不會卡住', async ({ page }) => {
    await begin(page, '找字');
    /* 很難排的詞表：背景要算好幾秒 */
    const rnd = createRandom('e2e');
    const list = Array.from({ length: 40 }, () =>
      Array.from({ length: rnd.int(2, 5) }, () => rnd.pick(Array.from('ABCD'))).join(''),
    ).join('\n');
    await page.getByTestId('words-message').fill('ABCDDCBAABCDDCBAABCD');
    await exportPanel(page).getByRole('radio', { name: 'GM 說明（TXT）' }).click();
    await page.getByTestId('word-list').fill(list);
    await expect(page.getByTestId('making')).toHaveText('正在產生…');
    await page.evaluate(() => {
      const w = window as unknown as { longest: number };
      w.longest = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.longest = Math.max(w.longest, e.duration);
      }).observe({ type: 'longtask' });
    });
    await exportPanel(page).getByRole('button', { name: '匯出 GM 說明（TXT）' }).click();
    await expect(exportPanel(page).getByText('正在產生題目…')).toBeVisible();
    const link = exportPanel(page).getByRole('link', { name: '下載' });
    const { bytes } = await download(page, () => link.click({ timeout: 60_000 }));
    const d = await saved(page, (x) => x.words.list === list);
    const p = makePuzzle(requestOf(d)) as Puzzle;
    if (p.kind !== 'words') throw new Error();
    expect(strFromU8(bytes)).toContain(p.grid.slice(0, p.cols).join(' '));
    await expect(check(page)).toContainText('試了很久還沒有完全排好');
    expect(
      await page.evaluate(() => (window as unknown as { longest: number }).longest),
    ).toBeLessThan(1500);
    /* 有重複時匯出旁邊看得到提醒，但不擋 */
    await expect(page.getByTestId('export-warning')).toContainText('找得到不只一處');
  });

  test('題目還在產生時先不給複製 GM 說明；玩法關著時提醒要自己說讀前幾個字', async ({ page }) => {
    await begin(page, '找字');
    const rnd = createRandom('e2e');
    const list = Array.from({ length: 40 }, () =>
      Array.from({ length: rnd.int(2, 5) }, () => rnd.pick(Array.from('ABCD'))).join(''),
    ).join('\n');
    await page.getByTestId('words-message').fill('ABCDDCBAABCDDCBAABCD');
    await page.getByRole('radio', { name: '填充字（難）' }).click();
    await expect(page.getByText('紙上的玩法會寫讀前幾個字。')).toBeVisible();
    await tab(page, '紙面').click();
    await page.getByRole('switch', { name: '印出玩法' }).click();
    await tab(page, '題目').click();
    await expect(page.getByText('要自己告訴玩家讀前幾個字。')).toBeVisible();
    await page.getByTestId('word-list').fill(list);
    await expect(page.getByTestId('making')).toHaveText('正在產生…');
    await tab(page, '玩家與 GM').click();
    await expect(page.getByTestId('copy-gm')).toBeDisabled();
    await expect(page.getByTestId('copy-gm')).toBeEnabled({ timeout: 60_000 });
    await expect(page.getByTestId('making')).toHaveText('');
  });

  test('放不下的詞：檢查與匯出旁提醒，題目紙以外的地方也只有排進去的', async ({ page }) => {
    await begin(page, '找字');
    await page.getByRole('switch', { name: '自動大小' }).click();
    for (const name of ['欄', '列']) {
      const box = page.getByRole('spinbutton', { name, exact: true });
      await box.fill('5');
      await box.press('Enter');
    }
    await expect(page.getByTestId('export-warning')).toContainText('放不下這些詞');
    const gm = strFromU8((await exportAs(page, 'GM 說明（TXT）')).bytes);
    expect(gm).toContain('（沒有排進去的詞：');
    const d = await saved(page, (x) => x.words.rows === 5 && x.words.cols === 5);
    const p = makePuzzle(requestOf(d)) as Puzzle;
    expect(p.kind === 'words' && gm.match(/：第 \d+ 列第 \d+ 欄起/g)?.length).toBe(
      p.kind === 'words' ? p.placed.length + (gm.match(/^2\. .*起/m) ? 1 : 0) : 0,
    );
  });

  test('用舊的方法產生的題目：照存的那一張，換一題才變新的（自動儲存與專案檔）', async ({
    page,
  }) => {
    await begin(page, '數獨');
    const d = await stored(page);
    const q = requestOf(d);
    /* 假裝以前的版本對同一個題號做出別的題目 */
    const other = makePuzzle(requestOf({ ...d, seed: d.seed + 1 })) as Puzzle;
    if (other.kind !== 'sudoku') throw new Error();
    const row = other.solution.slice(0, 9).join(' ');
    const puzzles = { sudoku: packPuzzle(q, other, 0) };
    const old = page.getByTestId('old-puzzle');
    await expect(old).toHaveCount(0);
    await page.evaluate(
      (v) => localStorage.setItem('trpg-toolkit:puzzle-sheet:puzzles', v),
      JSON.stringify(puzzles),
    );
    await page.reload();
    await ready(page);
    await expect(old).toHaveText('這一張是用舊的方法產生的，換一題或改設定會變成新的。');
    await tab(page, '玩家與 GM').click();
    await expect(page.getByTestId('gm-text')).toContainText(row);
    /* 再重新整理一次、存成專案檔都還是同一張 */
    await page.reload();
    await ready(page);
    await expect(page.getByTestId('gm-text')).toContainText(row);
    const file = await download(page, () => page.keyboard.press('Control+s'));
    const data = JSON.parse(strFromU8(file.bytes)).data;
    expect(data.puzzles.sudoku).toEqual(JSON.parse(JSON.stringify(puzzles.sudoku)));
    await page.getByTestId('again').click();
    await ready(page);
    await expect(old).toHaveCount(0);

    /* 從專案檔開回來 */
    const path = test.info().outputPath('old.json');
    writeFileSync(path, file.bytes);
    await page.getByRole('button', { name: '專案' }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('menuitem', { name: /開啟專案檔/ }).click(),
    ]);
    await chooser.setFiles(path);
    await page.getByRole('button', { name: '開啟', exact: true }).click();
    await expect(old).toBeVisible();
    await expect(page.getByTestId('gm-text')).toContainText(row);
  });

  test('列印：很大的數織提醒用 A3，A3 的紙；長提示換到下一張', async ({ page }) => {
    const errors = await begin(page, '找字');
    await expect(page.getByTestId('print-small')).toHaveCount(0);
    await page.getByRole('combobox', { name: '印詞表' }).click();
    await page.getByRole('option', { name: '只印提示' }).click();
    await page.getByTestId('words-message').fill('');
    await page
      .getByTestId('word-list')
      .fill(
        Array.from(
          { length: 60 },
          (_, i) =>
            `${String.fromCodePoint(0x4e00 + i * 7, 0x5000 + i * 11, 0x5200 + i)}：第 ${i} 個提示，寫得很長很長，長到一定要折成兩行才放得下`,
        ).join('\n'),
      );
    await ready(page);
    await page.getByTestId('print').getByRole('radio', { name: 'A3' }).click();
    await page.getByRole('button', { name: '只印題目' }).click();
    const frame = page.frameLocator('iframe[data-paged-print]');
    /* 盤面一張，60 個提示兩張（一張放得下 36 個） */
    await expect(frame.locator('.paged-print-page img')).toHaveCount(3);
    expect(await frame.locator('style').first().textContent()).toContain('297mm 420mm');

    await page.getByTestId('print').getByRole('radio', { name: 'A4' }).click();
    await page.getByRole('radio', { name: '數織' }).click();
    for (const name of ['寬', '高']) {
      const box = page.getByRole('spinbutton', { name, exact: true });
      await box.fill('40');
      await box.press('Enter');
    }
    const ed = page.getByTestId('picture-editor');
    await ed.scrollIntoViewIfNeeded();
    const b = (await ed.boundingBox()) as { x: number; y: number; width: number; height: number };
    await page.mouse.move(b.x + 3, b.y + 3);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width - 3, b.y + b.height - 3, { steps: 5 });
    await page.mouse.up();
    await ready(page);
    await expect(page.getByTestId('print-small')).toContainText('建議用 A3');
    expect(errors).toEqual([]);
  });
});

/* ---------- 玩家的 HTML ---------- */

/** 匯出玩家的 HTML，從 file:// 開（擋掉所有外部請求） */
async function player(page: Page, name: SampleName) {
  await begin(page, name);
  const { bytes } = await exportAs(page, '玩家的 HTML');
  const file = test.info().outputPath(`${name}.html`);
  writeFileSync(file, bytes);
  const d = await stored(page);
  const outside: string[] = [];
  const p = await page.context().newPage();
  p.on('pageerror', (e) => outside.push(e.message));
  await p.route('**/*', (route) => {
    const url = route.request().url();
    if (/^(file|data|blob):/.test(url)) return route.continue();
    outside.push(url);
    return route.abort();
  });
  await p.goto(`file://${file}`);
  const board = p.getByRole('application', { name: '題目的格子' });
  await expect(board).toBeVisible();
  /** 第 k 格的中央（頁面座標） */
  const spot = async (k: number, cols: number) =>
    board.evaluate(
      (svg, [c, r]) => {
        const m = (svg as unknown as SVGSVGElement).getScreenCTM() as DOMMatrix;
        const q = new DOMPoint(c * 10 + 5, r * 10 + 5).matrixTransform(m);
        return [q.x, q.y] as [number, number];
      },
      [k % cols, Math.floor(k / cols)],
    );
  return { p, d, puzzle: makePuzzle(requestOf(d)) as Puzzle, spot, outside };
}

test.describe('玩家的 HTML', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

  async function solvedWith(p: Page, ending: string) {
    await expect(p.getByRole('heading', { name: '解開了！' })).toBeVisible();
    await expect(p.getByText(ending)).toBeVisible();
    await noHorizontalScroll(p);
  }

  test('找字：拖曳與點兩下都圈得到，圈完看到剩下的字', async ({ page }) => {
    const { p, d, puzzle, spot, outside } = await player(page, '找字');
    if (puzzle.kind !== 'words') throw new Error();
    for (const [i, w] of puzzle.placed.entries()) {
      const a = await spot(w.cells[0], puzzle.cols);
      const b = await spot(w.cells[w.cells.length - 1], puzzle.cols);
      if (i % 2) {
        await p.mouse.click(...a);
        await p.mouse.click(...b);
      } else {
        await p.mouse.move(...a);
        await p.mouse.down();
        await p.mouse.move(...b, { steps: 4 });
        await p.mouse.up();
      }
      await expect(p.getByText(`找到 ${i + 1}／12 個`)).toBeVisible();
    }
    await solvedWith(p, d.ending);
    expect(outside).toEqual([]);
  });

  test('迷宮：拖曳走到出口', async ({ page }) => {
    const { p, d, puzzle, spot, outside } = await player(page, '迷宮');
    if (puzzle.kind !== 'maze') throw new Error();
    await p.mouse.move(...(await spot(puzzle.start, puzzle.cols)));
    await p.mouse.down();
    for (const k of puzzle.path) await p.mouse.move(...(await spot(k, puzzle.cols)));
    await p.mouse.up();
    await expect(p.getByText('走過的字：沿著水聲走到鐘樓下')).toBeVisible();
    await solvedWith(p, d.ending);
    expect(outside).toEqual([]);
  });

  test('數織：拖曳塗格子、右鍵打 ×', async ({ page }) => {
    const { p, d, puzzle, spot, outside } = await player(page, '數織');
    if (puzzle.kind !== 'nonogram') throw new Error();
    await p.mouse.click(...(await spot(32, 15)), { button: 'right' });
    await expect(p.locator('.pz-x')).toHaveAttribute('d', /^M/);
    /* 每一列連續的一段拖一次 */
    for (let r = 0; r < 15; r++) {
      let c = 0;
      while (c < 15) {
        if (puzzle.bits[r * 15 + c] !== '1') {
          c++;
          continue;
        }
        let e = c;
        while (e < 14 && puzzle.bits[r * 15 + e + 1] === '1') e++;
        await p.mouse.move(...(await spot(r * 15 + c, 15)));
        await p.mouse.down();
        await p.mouse.move(...(await spot(r * 15 + e, 15)), { steps: (e - c) * 2 + 1 });
        await p.mouse.up();
        c = e + 1;
      }
    }
    await solvedWith(p, d.ending);
    expect(outside).toEqual([]);
  });

  test('數獨：點格子按數字鍵盤，重新載入還在', async ({ page }) => {
    const { p, d, puzzle, spot, outside } = await player(page, '數獨');
    if (puzzle.kind !== 'sudoku') throw new Error();
    const blanks = puzzle.given.flatMap((v, k) => (v ? [] : [k]));
    for (const [i, k] of blanks.entries()) {
      if (i === 10) await p.reload();
      await p.mouse.click(...(await spot(k, 9)));
      if (i % 2) await p.keyboard.press(String(puzzle.solution[k]));
      else await p.getByRole('button', { name: String(puzzle.solution[k]), exact: true }).click();
    }
    await solvedWith(p, d.ending);
    expect(outside).toEqual([]);
  });

  /* 有的 Chromium 用 file:// 開的時候偶爾把 localStorage 讀成空的（3～10%，資料其實還在），這裡直接清掉來模擬 */
  test('進度：localStorage 讀不到時，重新載入、關掉重開都還在；重新開始之後不會回來', async ({
    page,
  }) => {
    const { p, puzzle, spot, outside } = await player(page, '數獨');
    if (puzzle.kind !== 'sudoku') throw new Error();
    const mine = (q: Page) => q.locator('.pz-num:not(.is-given)');
    const blanks = puzzle.given.flatMap((v, k) => (v ? [] : [k])).slice(0, 4);
    const put = async (k: number) => {
      await p.mouse.click(...(await spot(k, 9)));
      await p.keyboard.press(String(puzzle.solution[k]));
    };
    for (const k of blanks.slice(0, 3)) await put(k);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await expect(mine(p)).toHaveCount(3);
    await put(blanks[3]);
    await expect(mine(p)).toHaveCount(4);
    const url = p.url();
    /** 關掉、清掉 localStorage、用新的分頁打開 */
    const reopen = async (from: Page) => {
      await from.evaluate(() => localStorage.clear());
      await from.close();
      const q = await page.context().newPage();
      await q.goto(url);
      return q;
    };
    const second = await reopen(p);
    await expect(mine(second)).toHaveCount(4);
    await second.getByRole('button', { name: '重新開始' }).click();
    await second.getByRole('button', { name: '重新開始？' }).click();
    await expect(mine(second)).toHaveCount(0);
    const third = await reopen(second);
    await expect(third.getByRole('application', { name: '題目的格子' })).toBeVisible();
    await third.waitForTimeout(300);
    await expect(mine(third)).toHaveCount(0);
    expect(outside).toEqual([]);
  });

  test('數獨：按過數字鍵、筆記之後，方向鍵與數字鍵照樣有反應', async ({ page }) => {
    const { p, puzzle, spot } = await player(page, '數獨');
    if (puzzle.kind !== 'sudoku') throw new Error();
    const k = puzzle.given.findIndex((v, i) => !v && i % 9 < 8 && !puzzle.given[i + 1]);
    await p.mouse.click(...(await spot(k, 9)));
    await p.getByRole('button', { name: '筆記' }).click();
    await p.getByRole('button', { name: '1', exact: true }).click();
    await p.getByRole('button', { name: '2', exact: true }).click();
    await expect(p.locator('.pz-tiny')).toHaveCount(2);
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('3');
    await expect(p.locator('.pz-tiny')).toHaveCount(3);
    /* 用鍵盤移到按鈕上：空白鍵是按按鈕，方向鍵還是移動 */
    await p.getByRole('button', { name: '筆記' }).focus();
    await p.keyboard.press('Space');
    await expect(p.getByRole('button', { name: '筆記' })).toHaveAttribute('aria-pressed', 'false');
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('5');
    await expect(p.locator('.pz-num:not(.is-given)')).toHaveText('5');
  });
});

/* ---------- 窄畫面 ---------- */

test.describe('窄畫面', () => {
  for (const width of [390, 360, 320]) {
    test.describe(`${width} 寬`, () => {
      test.use({
        contextOptions: { reducedMotion: 'reduce' },
        viewport: { width, height: 800 },
        hasTouch: true,
      });
      test('四種謎題、每個分頁與玩家的 HTML 都沒有橫向捲動', async ({ page }) => {
        const errors = await open(page);
        await noHorizontalScroll(page);
        await page.getByRole('button', { name: /^找字：/ }).click();
        await ready(page);
        for (const kind of ['找字', '迷宮', '數織', '數獨']) {
          await page.getByRole('radio', { name: kind }).click();
          for (const t of ['紙面', '玩家與 GM', '題目']) {
            await tab(page, t).click();
            await noHorizontalScroll(page);
          }
        }
        expect(errors).toEqual([]);
        /* 放大來畫：一格至少 20 px，可以平移，40 × 40 的最後一格也畫得到 */
        await page.getByRole('radio', { name: '數織' }).click();
        for (const name of ['寬', '高']) {
          const box = page.getByRole('spinbutton', { name, exact: true });
          await box.fill('40');
          await box.press('Enter');
        }
        await page.getByRole('button', { name: '放大來畫' }).click();
        const big = page.getByTestId('picture-editor-big');
        const scroll = page.getByTestId('picture-editor-big-scroll');
        const area = (await big.boundingBox()) as { width: number };
        expect(area.width / 40).toBeGreaterThanOrEqual(20);
        await page.getByRole('radio', { name: '平移' }).click();
        const view = (await scroll.boundingBox()) as {
          x: number;
          y: number;
          width: number;
          height: number;
        };
        for (let i = 0; i < 6; i++) {
          await page.mouse.move(view.x + view.width - 12, view.y + view.height - 12);
          await page.mouse.down();
          await page.mouse.move(view.x + 12, view.y + 12, { steps: 3 });
          await page.mouse.up();
        }
        await page.getByRole('radio', { name: '畫', exact: true }).click();
        await page.mouse.click(view.x + view.width - 20, view.y + view.height - 20);
        await saved(page, (x) => x.nonogram.bits.slice(-41).includes('1'));
        await noHorizontalScroll(page);
        await page.keyboard.press('Escape');
        await page.getByRole('radio', { name: '數獨' }).click();
        await ready(page);
        if (width !== 390) return;
        /* 觸控：找字點頭尾 */
        const bytes = (await exportAs(page, '玩家的 HTML')).bytes;
        const file = test.info().outputPath('m.html');
        writeFileSync(file, bytes);
        const p = await page.context().newPage();
        await p.goto(`file://${file}`);
        await noHorizontalScroll(p);
        await p.getByRole('button', { name: '5', exact: true }).tap();
        await expect(p.locator('.pz-num:not(.is-given)')).toHaveCount(1);
      });
    });
  }
});

/* ---------- 視覺基準 ---------- */

test('視覺回歸：1280 寬（找字）', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await begin(page, '找字');
  await closeToasts(page);
  await expect(page).toHaveScreenshot('puzzle-sheet-1280.png', {
    fullPage: true,
    mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
  });
  expect(errors).toEqual([]);
});

test.describe('390 寬的視覺基準', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 390, height: 800 } });
  test('視覺回歸：390 寬（數織）', async ({ page }) => {
    const errors = await begin(page, '數織');
    await closeToasts(page);
    await expect(page).toHaveScreenshot('puzzle-sheet-390.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    expect(errors).toEqual([]);
  });
});

test('視覺回歸：解答紙（四種）', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await begin(page, '找字');
  await page.getByRole('switch', { name: '顯示解答' }).click();
  for (const [i, name] of (['找字', '迷宮', '數織', '數獨'] as const).entries()) {
    if (i) {
      await page.getByTestId('samples').click();
      await page.getByRole('button', { name: new RegExp(`^${name}：`) }).click();
      await page.getByRole('button', { name: '套用', exact: true }).click();
      await expect(page.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true');
      await ready(page);
      await closeToasts(page);
    }
    await expect(sheet(page)).toHaveScreenshot(`puzzle-sheet-answer-${i + 1}.png`);
  }
});
