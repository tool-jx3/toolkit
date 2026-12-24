/**
 * 懷舊招牌產生器（建置產物 next|tools/retro-sign/）的端對端測試：
 * - 開頁：沒有 console error、範本畫面（縮圖真的畫出來）、頁尾；
 * - 字型沒有的字：換成後備字型並列出是哪幾個、哪個字型都沒有的字空著；字型載不到時說明；
 * - 八種招牌各自記得樣子；文字、圖案、舊、種子、痕跡、壞掉的燈、時間、牆、角度；
 * - 復原、自動儲存、專案檔、全部重來與上次的作業、快捷鍵；
 * - 匯出：PNG（和預覽逐像素相同、透明的光暈）、倍率、三個時間的 ZIP、APNG、WebP、GIF、複製圖片；
 * - 390／360／320 寬沒有橫向捲動；1280／390 視覺基準圖（字型擋掉，用系統的字型）。
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { getTool, outputDir } from '../../src/registry';
import { parseGif } from '../helpers/gif';
import { parseApng, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('retro-sign') ?? { id: 'retro-sign', status: 'next' })}/`;

const call = <T>(page: Page, src: string, arg?: unknown) =>
  page.evaluate(
    ([s, a]) => {
      // biome-ignore lint/suspicious/noExplicitAny: 測試入口
      const h = (window as any).__retroSign;
      return new Function('h', 'a', `return (${s})(h, a)`)(h, a);
    },
    [src, arg] as const,
  ) as Promise<T>;

// biome-ignore lint/suspicious/noExplicitAny: 測試入口的作業
const doc = (page: Page) => call<any>(page, '(h) => h.doc()');
/** 直接改作業（不測介面的地方用）：src 是 (d, a) => 的函式本體 */
const edit = (page: Page, src: string, arg?: unknown) =>
  call<void>(page, `(h, a) => h.edit((d) => { ${src} })`, arg);

const canvas = (page: Page) => page.getByTestId('sign-canvas');
const ready = (page: Page) =>
  expect(canvas(page)).toHaveAttribute('data-ready', 'true', { timeout: 60_000 });

/** 改了設定之後等新的圖：先確定作業變了，再等畫好 */
async function redrawn(page: Page, change: () => Promise<unknown>) {
  const before = JSON.stringify(await doc(page));
  await change();
  await expect.poll(async () => JSON.stringify(await doc(page))).not.toBe(before);
  await ready(page);
}

/** 預覽畫布的指紋 */
const print = (page: Page) =>
  canvas(page).evaluate((c: HTMLCanvasElement) => {
    const { data } = (c.getContext('2d') as CanvasRenderingContext2D).getImageData(
      0,
      0,
      c.width,
      c.height,
    );
    let h = 2166136261;
    for (let i = 0; i < data.length; i += 5) h = Math.imul(h ^ data[i], 16777619);
    return `${c.width}x${c.height}:${h >>> 0}`;
  });

/** 畫布一塊的平均亮度（0～1 的範圍） */
const brightness = (page: Page, x0: number, y0: number, x1: number, y1: number) =>
  canvas(page).evaluate(
    (c: HTMLCanvasElement, [a, b, d, e]) => {
      const x = Math.floor(a * c.width);
      const y = Math.floor(b * c.height);
      const w = Math.ceil((d - a) * c.width);
      const h = Math.ceil((e - b) * c.height);
      const { data } = (c.getContext('2d') as CanvasRenderingContext2D).getImageData(x, y, w, h);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2];
      return sum / (w * h * 3);
    },
    [x0, y0, x1, y1] as const,
  );

async function open(page: Page, { sample = '喫茶店' as string | null, fonts = false } = {}) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  if (!fonts)
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
      r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
    );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '懷舊招牌產生器' })).toBeVisible();
  await page.waitForFunction(() => !!(window as unknown as { __retroSign?: unknown }).__retroSign);
  if (sample) {
    await page.getByRole('button', { name: new RegExp(`^${sample}`) }).click();
    await ready(page);
  }
  return errors;
}

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const pickFormat = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: '格式' }).getByRole('radio', { name, exact: true }).click();

async function exportFile(page: Page, format: string) {
  await pickFormat(page, format);
  await page.getByRole('button', { name: /^匯出 / }).click();
  const link = page.getByRole('link', { name: '下載', exact: true });
  await expect(link).toBeVisible({ timeout: 80_000 });
  const wait = page.waitForEvent('download');
  await link.click();
  const file = await wait;
  return {
    name: file.suggestedFilename(),
    bytes: new Uint8Array(readFileSync((await file.path()) as string)),
  };
}

const noHorizontalScroll = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);

test.describe('開頁與範本', () => {
  test('範本畫面、縮圖、頁尾；套用範本後畫出來', async ({ page }) => {
    const errors = await open(page, { sample: null });
    await expect(page.getByRole('heading', { name: '要掛什麼樣的招牌？' })).toBeVisible();
    const cards = page.locator('[data-template-start] [data-thumb]');
    expect(await cards.count()).toBeGreaterThanOrEqual(12);
    await expect(page.locator('[data-template-start] [data-thumb="waiting"]')).toHaveCount(0, {
      timeout: 60_000,
    });
    /* 縮圖不是一片空白：每張都有明暗 */
    const flat = await cards.locator('canvas').evaluateAll(
      (list) =>
        list.filter((c) => {
          const { width: w, height: h } = c as HTMLCanvasElement;
          const ctx = (c as HTMLCanvasElement).getContext('2d') as CanvasRenderingContext2D;
          const { data } = ctx.getImageData(0, 0, w, h);
          let lo = 255;
          let hi = 0;
          for (let i = 0; i < data.length; i += 4) {
            lo = Math.min(lo, data[i]);
            hi = Math.max(hi, data[i]);
          }
          return hi - lo < 60;
        }).length,
    );
    expect(flat).toBe(0);
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: 'kanade0525/showa-retro-css' }),
    ).toHaveAttribute('href', 'https://github.com/kanade0525/showa-retro-css');
    await page.getByRole('button', { name: /^小酒館/ }).click();
    await ready(page);
    const d = await doc(page);
    expect([d.kind, d.name, d.lamps]).toEqual(['neon', '星屑酒場', { 1: 'flicker' }]);
    await expect(page.getByTestId('sign-size')).toHaveText(/^1600 × \d+ px$/);
    expect(errors).toEqual([]);
  });

  test('全部重來回到範本畫面，可以回到上次的作業', async ({ page }) => {
    await open(page);
    await redrawn(page, () => edit(page, `d.name = '夜長';`));
    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: '全部重來' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
    await expect(page.getByRole('heading', { name: '要掛什麼樣的招牌？' })).toBeVisible();
    await page.getByRole('button', { name: /上次的作業/ }).click();
    await ready(page);
    expect((await doc(page)).name).toBe('夜長');
  });
});

test.describe('鍵盤', () => {
  test('用 Enter 選範本之後，焦點在設定的分頁列', async ({ page }) => {
    await open(page, { sample: null });
    for (const pick of [/^喫茶店/, /^從預設的招牌開始/]) {
      await page.getByRole('button', { name: pick }).focus();
      await page.keyboard.press('Enter');
      await ready(page);
      await expect(page.getByRole('tab', { name: '招牌', exact: true })).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('tab', { name: '文字', exact: true })).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      if (pick.source.startsWith('^喫')) {
        await page.getByRole('button', { name: '專案' }).click();
        await page.getByRole('menuitem', { name: /重來/ }).click();
        await page.getByRole('button', { name: '重設' }).click();
      }
    }
  });
});

test.describe('字型', () => {
  const font = (file: string) =>
    readFileSync(join(import.meta.dirname, '../../src/core/fonts/files', file));

  test('字型沒有的字換成後備字型並列出來；都沒有的空著', async ({ page }) => {
    /* 店名的字型只有「月光堂」三個字；後備的思源黑體什麼字都有，除了 𠮷 */
    const cubic = font('cubic-11/Cubic_11.woff2');
    const codes = (s: string) =>
      Array.from(s, (c) => `U+${(c.codePointAt(0) as number).toString(16)}`).join(', ');
    await page.route(/fonts\.googleapis\.com/, (r) => {
      const family = /family=([^:&]+)/.exec(r.request().url())?.[1].replaceAll('+', ' ') ?? '';
      const face = (range: string) =>
        `@font-face { font-family: '${family}'; font-weight: 100 900; src: url(https://fonts.gstatic.com/x.woff2) format('woff2');${range} }`;
      const body = /Dela/.test(family)
        ? face(` unicode-range: ${codes('月光堂')};`)
        : /Noto Sans (TC|JP)/.test(family)
          ? face('')
          : '';
      return r.fulfill({ status: 200, contentType: 'text/css', body });
    });
    await page.route(/fonts\.gstatic\.com/, (r) =>
      r.fulfill({
        status: 200,
        contentType: 'font/woff2',
        headers: { 'access-control-allow-origin': '*' },
        body: cubic,
      }),
    );
    const errors = await open(page, { sample: '藥局', fonts: true });
    await tab(page, '文字');
    await redrawn(page, () => page.getByTestId('sign-name').fill('月光堂'));
    await expect(page.getByTestId('font-note')).toHaveCount(0);
    await redrawn(page, () => page.getByTestId('sign-name').fill('月光澡堂麵'));
    await expect(page.getByTestId('font-note')).toContainText('沒有「澡麵」');
    await expect(page.getByTestId('font-note')).toContainText('思源黑體');
    const some = await print(page);
    await redrawn(page, () => page.getByTestId('sign-name').fill('月光澡堂麵\u{10D37}'));
    await expect(page.getByTestId('font-note')).toContainText('沒有字型可以畫');
    expect(await print(page)).not.toBe(some);
    /* 在別的分頁，預覽下面也看得到 */
    await tab(page, '場景');
    await expect(page.getByTestId('lost-note')).toContainText('沒有字型可以畫「\u{10D37}」');
    await redrawn(page, () => edit(page, `d.name = '月光';`));
    await expect(page.getByTestId('lost-note')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('這台電腦沒有的字型：說明並先用別的字型畫，不列出「沒有的字」', async ({ page }) => {
    const errors = await open(page);
    await tab(page, '文字');
    for (const source of ['upload', 'local']) {
      await redrawn(page, () =>
        edit(
          page,
          `d.looks[d.kind].font = { source: '${source}', family: '我的手寫字 ${source}', weight: 400 };`,
        ),
      );
      const note = page.getByTestId('font-note');
      await expect(note).toHaveText(
        `這台電腦沒有「我的手寫字 ${source}」這個字型，先用別的字型畫。`,
      );
    }
    expect(errors).toEqual([]);
  });

  test('字型欄位說明字的寫法：只有 Yuji 系列舉「麵」的例子', async ({ page }) => {
    await open(page);
    await tab(page, '文字');
    const noodle = page.getByText('例如「麵」會畫成「麺」');
    const japanese = page.getByText('日文字型有些字的寫法和繁中不同');
    const old = page.getByText('這個字型的「真」是舊寫法「眞」。');
    /* 燈箱的 RocknRoll One：「麵」是對的，用不舉例的一句 */
    await expect(japanese).toBeVisible();
    await expect(noodle).toHaveCount(0);
    await redrawn(page, () => edit(page, `d.kind = 'neon';`));
    await expect(old).toBeVisible();
    await expect(japanese).toHaveCount(0);
    await redrawn(page, () =>
      edit(page, `d.smallFont = { source: 'google', family: 'Yuji Syuku', weight: 400 };`),
    );
    await expect(noodle).toBeVisible();
    await expect(japanese).toHaveCount(0);
  });

  test('霓虹的筆畫太密時換成粉圓體彎並說明；Yuji Boku 說明英數用哪個字型', async ({ page }) => {
    /* 每個字型都給同一個檔案：看的是有沒有換、有沒有說 */
    const cubic = font('cubic-11/Cubic_11.woff2');
    await page.route(/fonts\.googleapis\.com/, (r) => {
      const family = /family=([^:&]+)/.exec(r.request().url())?.[1].replaceAll('+', ' ') ?? '';
      return r.fulfill({
        status: 200,
        contentType: 'text/css',
        body: `@font-face { font-family: '${family}'; font-weight: 100 900; src: url(https://fonts.gstatic.com/x.woff2) format('woff2'); }`,
      });
    });
    await page.route(/fonts\.gstatic\.com/, (r) =>
      r.fulfill({
        status: 200,
        contentType: 'font/woff2',
        headers: { 'access-control-allow-origin': '*' },
        body: cubic,
      }),
    );
    const errors = await open(page, { sample: '電影院', fonts: true });
    await tab(page, '文字');
    await redrawn(page, () => page.getByTestId('sign-name').fill('一口'));
    await expect(page.getByTestId('font-note')).toHaveCount(0);
    const few = await print(page);
    await redrawn(page, () => page.getByTestId('sign-name').fill('鬱麵龍'));
    await expect(page.getByTestId('font-note')).toContainText('改照「粉圓體');
    expect(await print(page)).not.toBe(few);
    expect(await call<string[]>(page, '(h) => h.faces()')).toEqual(['Huninn', 'Huninn', 'Huninn']);

    const hint = page.getByText('改用同系列的「Yuji Syuku」畫');
    await expect(hint).toHaveCount(0);
    await redrawn(page, () => edit(page, `d.kind = 'wood'; d.name = 'BAR月光';`));
    await expect(hint).toBeVisible();
    await expect(page.getByTestId('font-note')).toHaveCount(0);
    const boku = await call<string[]>(page, '(h) => h.faces()');
    expect(boku).toEqual(['Yuji Syuku', 'Yuji Syuku', 'Yuji Syuku', 'Yuji Boku', 'Yuji Boku']);
    expect(errors).toEqual([]);
  });

  test('字型載不到時說明，招牌照樣畫得出來', async ({ page }) => {
    await open(page);
    await tab(page, '文字');
    await expect(page.getByTestId('font-note')).toContainText('載不到');
  });
});

test.describe('設定', () => {
  test('八種招牌都畫得出來、各自記得樣子', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = await open(page);
    const seen = new Set<string>();
    for (const kind of ['琺瑯', '側掛', '霓虹', '木招牌', '布簾', '燈籠', '遮雨棚', '燈箱']) {
      await redrawn(page, () => page.getByRole('radio', { name: kind, exact: true }).click());
      seen.add(await print(page));
    }
    expect(seen.size).toBe(8);
    /* 燈箱改成直書，換到木招牌再換回來還是直書 */
    await redrawn(page, () => page.getByRole('radio', { name: '直書' }).click());
    await redrawn(page, () => page.getByRole('radio', { name: '木招牌', exact: true }).click());
    await expect(page.getByRole('radio', { name: '橫書' })).toBeChecked();
    await redrawn(page, () => page.getByRole('radio', { name: '燈箱', exact: true }).click());
    await expect(page.getByRole('radio', { name: '直書' })).toBeChecked();
    /* 固定方向的招牌不給選 */
    await redrawn(page, () => page.getByRole('radio', { name: '布簾', exact: true }).click());
    await expect(page.getByRole('radio', { name: '直書' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('每種招牌自己的選項都會改變畫面', async ({ page }) => {
    test.setTimeout(150_000);
    await open(page);
    const cases: [string, string[]][] = [
      ['琺瑯', ['沒有', '鉚釘']],
      ['側掛', ['鐵板', '往左']],
      ['霓虹', ['只有鐵架', '外框的燈管']],
      ['木招牌', ['寫字', '貼金箔', '木框']],
      ['布簾', ['長的布']],
      ['燈籠', ['圓形', '一字一個']],
      ['遮雨棚', ['直邊']],
      ['燈箱', ['小字的色帶']],
    ];
    for (const [kind, options] of cases) {
      await redrawn(page, () => page.getByRole('radio', { name: kind, exact: true }).click());
      for (const o of options) {
        const before = await print(page);
        const radio = page.getByRole('radio', { name: o, exact: true });
        await redrawn(page, () =>
          radio.count().then((n) => (n ? radio : page.getByRole('switch', { name: o })).click()),
        );
        expect(await print(page), `${kind}：${o}`).not.toBe(before);
      }
    }
  });

  test('舊的程度、種子、痕跡；同樣的設定畫出一樣的圖', async ({ page }) => {
    await open(page, { sample: '書店' });
    const first = await print(page);
    await tab(page, '舊與壞');
    const seed = (await doc(page)).seed;
    await redrawn(page, () =>
      page.getByRole('tabpanel').getByRole('button', { name: '換一個樣子' }).click(),
    );
    expect((await doc(page)).seed).not.toBe(seed);
    expect(await print(page)).not.toBe(first);
    await redrawn(page, () => edit(page, 'd.seed = a;', seed));
    expect(await print(page)).toBe(first);
    await redrawn(page, () => page.getByRole('checkbox', { name: '生鏽' }).click());
    expect((await doc(page)).without).toEqual(['rust']);
    expect(await print(page)).not.toBe(first);
    /* 重新整理後還是同一張 */
    await redrawn(page, () => page.getByRole('checkbox', { name: '生鏽' }).click());
    await expect(page.getByRole('status').filter({ hasText: '已自動儲存' })).toBeVisible();
    await page.reload();
    await ready(page);
    expect(await print(page)).toBe(first);
  });

  test('壞掉的燈：亮 → 忽明忽暗 → 不亮；改店名時跟著字', async ({ page }) => {
    await open(page);
    await redrawn(page, () => edit(page, `d.time = 'night'; d.age = 0; d.icon = 'cup';`));
    await tab(page, '舊與壞');
    /* 第二個字的地方（圖案在左邊，店名在右邊三分之二） */
    const at = [0.51, 0.4, 0.55, 0.56] as const;
    const lit = await brightness(page, ...at);
    const lamp = page.locator('[data-lamp="1"]');
    await expect(lamp).toHaveAccessibleName('茶：亮');
    await redrawn(page, () => lamp.click());
    await expect(lamp).toHaveAccessibleName('茶：忽明忽暗');
    const half = await brightness(page, ...at);
    await redrawn(page, () => lamp.click());
    await expect(lamp).toHaveAccessibleName('茶：不亮');
    const dark = await brightness(page, ...at);
    expect(half).toBeLessThan(lit * 0.8);
    expect(dark).toBeLessThan(half * 0.8);
    /* 圖案的燈在店名變長之後還是圖案的 */
    await redrawn(page, () => page.locator('[data-lamp="4"]').click());
    await tab(page, '文字');
    await redrawn(page, () => page.getByTestId('sign-name').fill('喫茶夜長夢多'));
    expect((await doc(page)).lamps).toEqual({ 1: 'dead', 6: 'flicker' });
    await tab(page, '舊與壞');
    await redrawn(page, () => page.getByRole('button', { name: '全部亮' }).click());
    expect((await doc(page)).lamps).toEqual({});
    /* 白天提醒燈沒有開；不會發光的招牌沒有這一項 */
    await redrawn(page, () => lamp.click());
    await redrawn(page, () => page.keyboard.press('1'));
    await expect(page.getByText('白天燈沒有開，黃昏與晚上才看得出來。')).toBeVisible();
    await redrawn(page, () => edit(page, `d.kind = 'enamel';`));
    await expect(page.getByText('這種招牌不會發光。')).toBeVisible();
  });

  test('店名的寫法：平頭粗線、中間挖線、粗細與寬度；霓虹是鐵皮字加燈管', async ({ page }) => {
    const errors = await open(page, { sample: '純喫茶' });
    await tab(page, '文字');
    const style = page.getByRole('radiogroup', { name: '店名的寫法' });
    await expect(style.getByRole('radio', { name: '中間挖線' })).toBeChecked();
    const seen = [await print(page)];
    const next = async (change: () => Promise<unknown>) => {
      await redrawn(page, change);
      const now = await print(page);
      expect(seen).not.toContain(now);
      seen.push(now);
    };
    await next(() => style.getByRole('radio', { name: '平頭粗線' }).click());
    await next(() => page.getByRole('slider', { name: '筆畫粗細' }).press('End'));
    await next(() => page.getByRole('slider', { name: '字的寬度' }).press('Home'));
    await next(() => style.getByRole('radio', { name: '照字型' }).click());
    await expect(page.getByRole('slider', { name: '筆畫粗細' })).toHaveCount(0);
    await next(() => edit(page, `d.kind = 'neon';`));
    await expect(style.getByRole('radio')).toHaveCount(2);
    await next(() => style.getByRole('radio', { name: '鐵皮字加燈管' }).click());
    expect((await doc(page)).looks.neon.lettering).toBe('bold');
    expect(errors).toEqual([]);
  });

  test('改店名：燈跟著字走，清空再重打也在；復原一起回來', async ({ page }) => {
    await open(page, { sample: '小酒館' });
    await redrawn(page, () => edit(page, `d.name = '星屑酒場'; d.lamps = { 0: 'dead' };`));
    await tab(page, '文字');
    const name = page.getByTestId('sign-name');
    await name.click();
    await page.keyboard.press('Home');
    await redrawn(page, () => page.keyboard.insertText('大'));
    expect((await doc(page)).lamps).toEqual({ 1: 'dead' });
    await page.keyboard.press('ControlOrMeta+a');
    await redrawn(page, () => page.keyboard.press('Delete'));
    expect((await doc(page)).lamps).toEqual({});
    await redrawn(page, () => page.keyboard.insertText('月光酒場'));
    expect((await doc(page)).lamps).toEqual({ 0: 'dead' });
    await name.blur();
    await redrawn(page, () => page.getByRole('button', { name: /^復原/ }).click());
    expect(await doc(page)).toMatchObject({ name: '星屑酒場', lamps: { 0: 'dead' } });
  });

  test('拿掉圖案後，只有圖案在閃的招牌不能播放、不能匯出動圖；換回來還在', async ({ page }) => {
    await open(page);
    await redrawn(page, () =>
      edit(page, `d.name = '酒場'; d.icon = 'cup'; d.time = 'night'; d.lamps = { 2: 'flicker' };`),
    );
    const play = page.getByRole('button', { name: '播放閃爍' });
    await expect(play).toBeEnabled();
    await redrawn(page, () => edit(page, `d.icon = 'none';`));
    await expect(play).toBeDisabled();
    await expect(
      page.getByRole('radiogroup', { name: '格式' }).getByRole('radio', { name: 'APNG' }),
    ).toBeDisabled();
    await redrawn(page, () => edit(page, `d.icon = 'cup';`));
    await expect(play).toBeEnabled();
  });

  test('時間、上照的燈、牆、角度', async ({ page }) => {
    await open(page, { sample: '書店' });
    await tab(page, '場景');
    const day = await brightness(page, 0, 0, 1, 1);
    await redrawn(page, () =>
      page.getByRole('tabpanel').getByRole('radio', { name: '晚上' }).click(),
    );
    /* 沒有燈的晚上：路燈的光，比白天暗、但店名還讀得出來 */
    const night = await brightness(page, 0, 0, 1, 1);
    expect(night).toBeLessThan(day * 0.65);
    expect(night).toBeGreaterThan(day * 0.35);
    const sign = await brightness(page, 0.25, 0.4, 0.75, 0.6);
    await redrawn(page, () => page.getByRole('switch', { name: '上照的燈' }).click());
    expect(await brightness(page, 0.25, 0.4, 0.75, 0.6)).toBeGreaterThan(sign * 1.15);
    const walls = new Set<string>();
    for (const w of ['木板', '磁磚', '磚', '鐵捲門', '浪板', '不要牆（透明）']) {
      await redrawn(page, async () => {
        await page.getByRole('combobox', { name: '牆' }).click();
        await page.getByRole('option', { name: w, exact: true }).click();
      });
      walls.add(await print(page));
    }
    expect(walls.size).toBe(6);
    await expect(page.getByText('四周留多少')).toHaveCount(0);
    const front = await page.getByTestId('sign-size').textContent();
    await redrawn(page, () => edit(page, 'd.angle = 30;'));
    expect(await page.getByTestId('sign-size').textContent()).not.toBe(front);
    /* 側掛固定正面、會發光的不用上照的燈 */
    await redrawn(page, () => edit(page, `d.kind = 'side';`));
    await expect(page.getByText('側掛的招牌固定正面。')).toBeVisible();
    await expect(page.getByRole('switch', { name: '上照的燈' })).toBeDisabled();
  });

  test('不發光的招牌在黃昏與晚上提示開上照的燈，按一下就開', async ({ page }) => {
    await open(page, { sample: '藥局' });
    const turnOn = page.getByRole('button', { name: '開上照的燈' });
    await expect(turnOn).toHaveCount(0);
    await redrawn(page, () => edit(page, `d.time = 'night';`));
    await expect(page.getByText('這種招牌自己不會發光，黃昏與晚上比較暗。')).toBeVisible();
    await redrawn(page, () => turnOn.click());
    expect((await doc(page)).spot).toBe(true);
    await expect(turnOn).toHaveCount(0);
    /* 會發光的招牌不提示 */
    await redrawn(page, () => edit(page, `d.spot = false; d.time = 'dusk';`));
    await expect(turnOn).toBeVisible();
    await redrawn(page, () => edit(page, `d.kind = 'neon';`));
    await expect(turnOn).toHaveCount(0);
  });

  test('復原與重做、快捷鍵', async ({ page }) => {
    await open(page);
    const first = await print(page);
    await redrawn(page, () => page.keyboard.press('3'));
    expect((await doc(page)).time).toBe('night');
    await redrawn(page, () => page.keyboard.press('r'));
    await redrawn(page, () => page.keyboard.press('ControlOrMeta+z'));
    await redrawn(page, () => page.keyboard.press('ControlOrMeta+z'));
    expect(await print(page)).toBe(first);
    await redrawn(page, () => page.keyboard.press('ControlOrMeta+Shift+z'));
    expect((await doc(page)).time).toBe('night');
    /* 打字時快捷鍵不作用；打一段字是一步 */
    await tab(page, '文字');
    await page.getByTestId('sign-name').click();
    await page.keyboard.press('End');
    await redrawn(page, () => page.keyboard.type('r12'));
    expect((await doc(page)).name).toBe('喫茶夜長r12');
    expect((await doc(page)).time).toBe('night');
    await page.getByTestId('sign-name').blur();
    await redrawn(page, () => page.keyboard.press('ControlOrMeta+z'));
    expect((await doc(page)).name).toBe('喫茶夜長');
  });

  test('播放閃爍：畫面會變，停下來回到靜止的樣子', async ({ page }) => {
    await open(page, { sample: '小酒館' });
    const still = await print(page);
    await page.getByRole('button', { name: '播放閃爍' }).click();
    const looks = new Set<string>();
    await expect
      .poll(async () => looks.add(await print(page)).size, { timeout: 20_000, intervals: [40] })
      .toBeGreaterThanOrEqual(3);
    await page.getByRole('button', { name: '停止' }).click();
    await expect.poll(() => print(page)).toBe(still);
    /* 改成白天：沒有東西可以播 */
    await redrawn(page, () => page.keyboard.press('1'));
    await expect(page.getByRole('button', { name: '播放閃爍' })).toBeDisabled();
  });

  test('專案檔：存下來、改掉、再開回來', async ({ page }) => {
    await open(page, { sample: '當鋪' });
    const first = await print(page);
    const wait = page.waitForEvent('download');
    await page.keyboard.press('ControlOrMeta+s');
    const file = await wait;
    expect(file.suggestedFilename()).toMatch(/^懷舊招牌_\d{8}\.json$/);
    const text = readFileSync((await file.path()) as string, 'utf8');
    expect(JSON.parse(text)).toMatchObject({ tool: 'retro-sign', version: 1 });
    await redrawn(page, () => edit(page, `d.name = '別的店'; d.kind = 'awning';`));
    const path = join(mkdtempSync(join(tmpdir(), 'retro-sign-')), 'sign.json');
    writeFileSync(path, text);
    await redrawn(page, async () => {
      await page.getByRole('button', { name: '專案' }).click();
      const chooser = page.waitForEvent('filechooser');
      await page.getByRole('menuitem', { name: /開啟專案檔/ }).click();
      await (await chooser).setFiles(path);
      await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
    });
    expect(await print(page)).toBe(first);
  });
});

test.describe('匯出', () => {
  test('PNG：和預覽逐像素相同；不要牆時背景透明、光暈到邊緣剛好沒有', async ({ page }) => {
    await open(page, { sample: '夏日祭典' });
    const { name, bytes } = await exportFile(page, 'PNG');
    expect(name).toBe('納涼大會_燈籠_晚上.png');
    const chunks = parseChunks(bytes);
    const { width, height } = readIhdr(chunks);
    expect(width).toBe(1600);
    const same = await page.evaluate(
      async ([b64, w, h]) => {
        const c = document.querySelector('[data-testid=sign-canvas]') as HTMLCanvasElement;
        const img = await createImageBitmap(
          await (await fetch(`data:image/png;base64,${b64}`)).blob(),
        );
        const o = document.createElement('canvas');
        o.width = w as number;
        o.height = h as number;
        const x = o.getContext('2d') as CanvasRenderingContext2D;
        x.drawImage(img, 0, 0);
        const a = x.getImageData(0, 0, o.width, o.height).data;
        const p = (c.getContext('2d') as CanvasRenderingContext2D).getImageData(
          0,
          0,
          c.width,
          c.height,
        ).data;
        let far = 0;
        let edge = 0;
        let clear = 0;
        let soft = 0;
        for (let i = 0; i < a.length; i += 4) {
          far = Math.max(far, Math.abs(a[i + 3] - p[i + 3]));
          if (a[i + 3] > 200) far = Math.max(far, Math.abs(a[i] - p[i]));
          if (a[i + 3] === 0) clear++;
          else if (a[i + 3] < 90) soft++;
          const n = i / 4;
          const cx = n % o.width;
          const cy = Math.floor(n / o.width);
          if (!cx || !cy || cx === o.width - 1 || cy === o.height - 1)
            edge = Math.max(edge, a[i + 3]);
        }
        return { size: [c.width, c.height], far, edge, clear, soft };
      },
      [Buffer.from(bytes).toString('base64'), width, height] as const,
    );
    expect(same.size).toEqual([width, height]);
    expect(same.far).toBeLessThanOrEqual(1);
    expect(same.edge).toBeLessThanOrEqual(2);
    expect(same.clear).toBeGreaterThan(1000);
    expect(same.soft).toBeGreaterThan(20_000);
  });

  test('200% 匯出時頁面照樣有反應，一秒內可以取消', async ({ page }) => {
    await open(page, { sample: '旅館' });
    await redrawn(page, () => edit(page, `d.kind = 'lightbox'; d.name = '湯'; d.age = 60;`));
    await page.getByRole('combobox', { name: '尺寸' }).click();
    await page.getByRole('option', { name: /^200%/ }).click();
    await page.getByRole('button', { name: /^匯出 PNG/ }).click();
    const cancel = page.getByRole('button', { name: /^取消/ });
    await cancel.waitFor();
    /* 按下去到真的停下來 */
    const took = await cancel.evaluate(async (b) => {
      const from = performance.now();
      (b as HTMLElement).click();
      while (b.isConnected && performance.now() - from < 10_000)
        await new Promise((r) => setTimeout(r, 10));
      return performance.now() - from;
    });
    expect(took).toBeLessThan(1000);
    await expect(page.getByText('已取消匯出').first()).toBeVisible();
    await expect(page.getByRole('link', { name: '下載', exact: true })).toHaveCount(0);
  });

  test('存成 PNG 的途中取消：不等編碼，馬上可以再匯出，編好的丟掉', async ({ page }) => {
    await open(page);
    /* 讓第一次編碼停住，等測試放行 */
    await page.evaluate(() => {
      const w = window as unknown as { encoding?: () => void };
      const real = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (done, ...rest) {
        HTMLCanvasElement.prototype.toBlob = real;
        w.encoding = () => real.call(this, done, ...rest);
      };
    });
    const start = page.getByRole('button', { name: /^匯出 PNG/ });
    await start.click();
    await page.waitForFunction(() => 'encoding' in window);
    await page.getByRole('button', { name: /^取消/ }).click();
    await expect(start).toBeEnabled();
    await expect(page.getByText('已取消匯出').first()).toBeVisible();
    await page.evaluate(() => (window as unknown as { encoding: () => void }).encoding());
    const link = page.getByRole('link', { name: '下載', exact: true });
    await expect(link).toHaveCount(0);
    await start.click();
    await expect(link).toBeVisible();
  });

  test('倍率；三個時間的 ZIP', async ({ page }) => {
    await open(page, { sample: '藥局' });
    await pickFormat(page, '三個時間（ZIP）');
    await page.getByRole('combobox', { name: '尺寸' }).click();
    await page.getByRole('option', { name: /^50%/ }).click();
    const { name, bytes } = await exportFile(page, '三個時間（ZIP）');
    expect(name).toBe('百歲堂藥舖_琺瑯_三個時間.zip');
    const files = unzipSync(bytes);
    expect(Object.keys(files)).toEqual([
      '百歲堂藥舖_琺瑯_1白天.png',
      '百歲堂藥舖_琺瑯_2黃昏.png',
      '百歲堂藥舖_琺瑯_3晚上.png',
    ]);
    const sizes = Object.values(files).map((f) => readIhdr(parseChunks(f)));
    for (const s of sizes) expect([s.width, s.height]).toEqual([sizes[0].width, 800]);
    expect(new Set(Object.values(files).map((f) => f.length)).size).toBe(3);
  });

  test('動圖：要有忽明忽暗的燈；APNG、GIF、WebP 首尾相接', async ({ page }) => {
    test.setTimeout(150_000);
    await open(page, { sample: '廢棄的旅館' });
    await redrawn(page, () => edit(page, `d.motion.seconds = 2; d.wall = 'none'; d.angle = 0;`));
    await pickFormat(page, 'APNG');
    await page.getByRole('combobox', { name: '尺寸' }).click();
    await page.getByRole('option', { name: /^25%/ }).click();
    const apng = await exportFile(page, 'APNG');
    expect(apng.name).toBe('忘歸旅館_燈箱_晚上.png');
    const parsed = parseApng(apng.bytes);
    expect(parsed.numPlays).toBe(0);
    expect(parsed.frames.length).toBeGreaterThan(3);
    const total = parsed.frames.reduce((s, f) => s + f.delayNum / (f.delayDen || 100), 0);
    expect(total).toBeCloseTo(2, 1);
    expect(parsed.ihdr.width).toBe(400);
    const gif = await exportFile(page, 'GIF');
    expect(parseGif(gif.bytes).frames.length).toBeGreaterThan(3);
    const webp = await exportFile(page, 'WebP');
    expect(strFromU8(webp.bytes.subarray(0, 4))).toBe('RIFF');
    expect(strFromU8(webp.bytes.subarray(8, 12))).toBe('WEBP');
    /* 白天不能匯出動圖，原因寫在格式下面 */
    await redrawn(page, () => page.keyboard.press('1'));
    await expect(
      page.getByRole('radiogroup', { name: '格式' }).getByRole('radio', { name: 'APNG' }),
    ).toBeDisabled();
    await expect(page.getByText(/動圖要有忽明忽暗的燈/)).toBeVisible();
  });

  test('複製圖片', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, { sample: '鐘錶行' });
    await page.getByRole('button', { name: '複製圖片' }).click();
    await expect(page.getByText('已複製圖片', { exact: true })).toBeVisible({ timeout: 30_000 });
    const size = await page.evaluate(async () => {
      const [item] = await navigator.clipboard.read();
      const img = await createImageBitmap(await item.getType('image/png'));
      return [img.width, img.height];
    });
    expect(size[1]).toBe(1600);
  });
});

test.describe('版面', () => {
  const masks = (page: Page) => [page.getByRole('status').filter({ hasText: '自動儲存' })];

  test('視覺回歸：1280 寬', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1200 });
    const errors = await open(page, { sample: '小酒館' });
    await expect(page.locator('[data-kind-thumbs="8"]')).toBeVisible({ timeout: 30_000 });
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot('retro-sign-1280.png', {
      fullPage: true,
      mask: masks(page),
    });
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });

  test('視覺回歸：390 寬（手機）', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await open(page, { sample: '廢棄的旅館' });
    await tab(page, '舊與壞');
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page).toHaveScreenshot('retro-sign-390.png', {
      fullPage: true,
      mask: masks(page),
    });
    expect(errors).toEqual([]);
  });

  test('390、360、320 寬：範本畫面、每個分頁、每種招牌都沒有橫向捲動', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await open(page, { sample: null });
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await noHorizontalScroll(page);
    }
    await page.getByRole('button', { name: /^小酒館/ }).click();
    await ready(page);
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const t of ['招牌', '文字', '舊與壞', '場景']) {
        await tab(page, t);
        await noHorizontalScroll(page);
      }
      await pickFormat(page, 'APNG');
      await noHorizontalScroll(page);
    }
    await tab(page, '招牌');
    for (const kind of ['琺瑯', '側掛', '木招牌', '布簾', '燈籠', '遮雨棚', '燈箱']) {
      await page.getByRole('radio', { name: kind, exact: true }).click();
      await noHorizontalScroll(page);
    }
    expect(errors).toEqual([]);
  });
});
