/** 角色與世界觀維基：閱讀、建立與連結、改標題、內文的東西、關係圖、匯出的網頁、分享、CCFOLIA、存檔 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'lore-wiki';
const wiki = (page: Page) => page.locator('#lore-wiki-view');
const list = (page: Page) => page.getByRole('navigation', { name: '頁面', exact: true });
const go = (page: Page, name: string) =>
  list(page).getByRole('button', { name, exact: true }).click();
const mode = (page: Page, name: '閱讀' | '編輯') =>
  page.getByRole('radio', { name, exact: true }).click();
const body = (page: Page) => page.locator('.ProseMirror').first();
const create = async (page: Page, title: string) => {
  await page.getByTestId('find-page').fill(title);
  await page.getByTestId('find-page').press('Enter');
};
const blank = async (page: Page) => {
  await page.getByTestId('start-blank').click();
  await expect(list(page).getByRole('listitem')).toHaveCount(0);
};
const menu = async (page: Page, testId: string, item: string | RegExp) => {
  await page.getByTestId(testId).click();
  await page.getByRole('menuitem', { name: item }).click();
};

test('閱讀範例：連來連去、遮住的字、折疊、關係圖只看一個人；看過不算改過', async ({ page }) => {
  const errors = await openTool(page, ID);
  await wiki(page).getByRole('link', { name: '沈未晴' }).first().click();
  await expect(wiki(page).getByRole('heading', { level: 1 }).last()).toHaveText('沈未晴');
  const mask = wiki(page).locator('.info .mask');
  await mask.click();
  await expect(mask).toHaveAttribute('aria-expanded', 'true');
  await wiki(page).getByRole('button', { name: '收合「個性」' }).click();
  await expect(wiki(page).getByText('不會游泳。')).toBeHidden();
  await wiki(page).locator('.info a', { hasText: '周以安' }).click();
  await expect(wiki(page).getByRole('heading', { level: 1 }).last()).toHaveText('周以安');
  await go(page, '潮汐鎮的人們');
  await wiki(page).locator('svg .n').first().click();
  await expect(wiki(page).locator('svg .dim').first()).toBeAttached();
  /* 打開編輯再關掉，什麼都沒改：不多一步復原 */
  await go(page, '沈未晴');
  await mode(page, '編輯');
  await expect(body(page)).toBeVisible();
  await nextStep(page);
  await expect(page.getByRole('button', { name: /^復原/ }).first()).toBeDisabled();
  expect(errors).toEqual([]);
});

test('建立頁面、用 [[ 連結、從紅字建立、改標題時連結一起改、重新整理還在', async ({ page }) => {
  const errors = await openTool(page, ID);
  await blank(page);
  await create(page, '林小滿');
  await create(page, '阿海');
  await body(page).click();
  await page.keyboard.type('朋友是[[林');
  await page
    .getByTestId('link-menu')
    .getByRole('button', { name: /林小滿/ })
    .click();
  await page.keyboard.type('，住在[[燈塔]]。');
  await expect(body(page)).toContainText('[[林小滿]]，住在[[燈塔]]。');
  await mode(page, '閱讀');
  await wiki(page).getByRole('link', { name: '燈塔', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '這一頁的標題' })).toHaveValue('燈塔');
  await go(page, '林小滿');
  await mode(page, '編輯');
  const title = page.getByRole('textbox', { name: '這一頁的標題' });
  await title.fill('林大滿');
  await title.press('Enter');
  await expect(
    page.getByText('1 個連到這一頁的連結也一起改了', { exact: false }).first(),
  ).toBeVisible();
  await go(page, '阿海');
  await expect(body(page)).toContainText('[[林大滿]]');
  await page.waitForTimeout(900);
  await page.reload();
  await expect(list(page).getByRole('listitem')).toHaveCount(3);
  await go(page, '阿海');
  await mode(page, '閱讀');
  await expect(wiki(page).getByRole('link', { name: '林大滿' }).first()).toBeVisible();
  /* 整份不佔 localStorage */
  const size = await page.evaluate(() => JSON.stringify(localStorage).length);
  expect(size).toBeLessThan(20_000);
  expect(errors).toEqual([]);
});

test('內文放進能力圖、年表、折疊、作者筆記、註腳；資料表加列；復原', async ({ page }) => {
  const errors = await openTool(page, ID);
  await blank(page);
  await create(page, '大退潮');
  await body(page).click();
  for (const item of [/^能力圖/, /^年表/, /^折疊/, /^作者筆記/]) {
    await menu(page, 'insert', item);
    await page.keyboard.press('Control+End');
    await nextStep(page);
  }
  await expect(page.getByTestId('panel')).toHaveCount(2);
  await page.getByRole('button', { name: '加一列' }).last().click();
  await mode(page, '閱讀');
  await expect(wiki(page).locator('.abi')).toHaveCount(1);
  await mode(page, '編輯');
  await page.getByRole('button', { name: /^復原/ }).first().click();
  await page.getByRole('button', { name: /^復原/ }).first().click();
  await expect(page.getByTestId('panel')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('關係圖：放人進來、連線、拖曳、改關係、存成圖片', async ({ page }) => {
  const errors = await openTool(page, ID);
  await blank(page);
  await create(page, '甲');
  await create(page, '乙');
  await menu(page, 'add-menu', /^關係圖/);
  await page.getByTestId('add-people').click();
  for (const n of ['甲', '乙'])
    await page.getByRole('dialog').getByText(n, { exact: true }).click();
  await page.getByTestId('people-ok').click();
  await page.getByTestId('wire').click();
  /* 剛放進來的乙還選著：從乙連到甲 */
  const handles = page.getByRole('group', { name: '人與關係，可以拖曳' });
  await handles.getByRole('button', { name: /^甲/ }).click();
  await expect(page.getByTestId('edge-panel')).toBeVisible();
  await page.getByTestId('edge-panel').getByRole('textbox').first().fill('青梅竹馬');
  const before = await canvasPrint(page, 'chart-canvas');
  await handles.getByRole('button', { name: /^甲/ }).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(() => canvasPrint(page, 'chart-canvas')).not.toBe(before);
  await page.getByRole('button', { name: '存成圖片' }).click();
  await page.getByRole('button', { name: '匯出 PNG', exact: true }).click();
  await expect(
    page.getByTestId('export-result').getByRole('link', { name: '下載' }),
  ).toHaveAttribute('download', /\.png$/, { timeout: 20_000 });
  await mode(page, '閱讀');
  await expect(wiki(page).locator('svg')).toContainText('青梅竹馬');
  expect(errors).toEqual([]);
});

test('匯出的網頁：離線就能逛，不公開的頁與作者筆記不在裡面', async ({ page, context }) => {
  const errors = await openTool(page, ID);
  await go(page, '沈未晴');
  await mode(page, '編輯');
  await go(page, '聞潮');
  await page.getByRole('switch', { name: '不公開' }).click();
  await page.getByTestId('wiki-html').click();
  const save = page.getByTestId('wiki-html-dialog').getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled({ timeout: 20_000 });
  const file = await download(page, () => save.click());
  const html = await readFile(await file.path(), 'utf8');
  const out = await context.newPage();
  const outside: string[] = [];
  out.on('pageerror', (e) => errors.push(e.message));
  out.on('request', (r) => {
    if (!/^(data|blob):|wiki\.html$/.test(r.url())) outside.push(r.url());
  });
  await out.route('**/wiki.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await out.goto('/wiki.html');
  await expect(out.getByRole('heading', { level: 1, name: '潮汐鎮設定集' })).toBeVisible();
  await out.getByRole('searchbox').fill('鑰匙');
  await out
    .getByRole('link', { name: /第十三把鑰匙/ })
    .first()
    .click();
  await expect(out.getByRole('heading', { level: 1, name: '第十三把鑰匙' }).first()).toBeVisible();
  await out.goBack();
  await expect(out.getByRole('heading', { level: 1, name: '潮汐鎮設定集' })).toBeVisible();
  await expect(out.getByRole('link', { name: '聞潮', exact: true })).toHaveCount(0);
  expect(html).not.toContain('作者筆記');
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('用連結傳一頁：先看再加，加了之後網址清乾淨；壞掉的連結說打不開', async ({ page }) => {
  const errors = await openTool(page, ID);
  await go(page, '沈未晴');
  await menu(page, 'page-menu', /^用連結分享/);
  const url = await page
    .getByTestId('page-link')
    .getByRole('textbox', { name: '連結' })
    .inputValue();
  expect(url).toContain('#page=');
  await page.goto('about:blank');
  await page.goto(url);
  await expect(page.getByRole('dialog')).toContainText('有人傳了「沈未晴」給你');
  await page.getByTestId('take-page').click();
  await expect(list(page).getByRole('button', { name: '沈未晴 2' })).toBeVisible();
  expect(page.url()).not.toContain('#page=');
  await page.goto('about:blank');
  await page.goto(`${url.split('#')[0]}#page=壞掉`);
  await expect(page.getByRole('dialog')).toContainText('這個連結打不開');
  expect(errors).toEqual([]);
});

test('一次加很多頁、貼上 CCFOLIA 的角色', async ({ page }) => {
  const errors = await openTool(page, ID);
  await blank(page);
  await menu(page, 'add-menu', /^一次加很多頁/);
  await page.getByRole('dialog').getByRole('textbox').fill('甲\n乙\n\n甲');
  await page.getByRole('button', { name: '加 2 頁' }).click();
  await expect(list(page).getByRole('listitem')).toHaveCount(2);
  await menu(page, 'add-menu', /^從 CCFOLIA/);
  const data = {
    kind: 'character',
    data: {
      name: '林小滿',
      memo: '記者',
      initiative: 50,
      status: [{ label: 'HP', value: 11, max: 12 }],
      params: [
        { label: 'STR', value: '50' },
        { label: 'CON', value: '60' },
        { label: 'POW', value: '70' },
      ],
    },
  };
  await page.getByRole('dialog').getByRole('textbox').fill(JSON.stringify(data));
  await page.getByRole('button', { name: '加 1 個角色' }).click();
  await mode(page, '閱讀');
  await expect(wiki(page)).toContainText('11 / 12');
  await expect(wiki(page).locator('.abi')).toContainText('POW');
  expect(errors).toEqual([]);
});

test('樣式、主色、標題編號都會換；刪除的頁可以復原', async ({ page }) => {
  const errors = await openTool(page, ID);
  await mode(page, '編輯');
  const paper = () => wiki(page).evaluate((e) => getComputedStyle(e).getPropertyValue('--paper'));
  const seen = new Set<string>();
  for (const t of [
    '白紙',
    '夜間',
    '羊皮紙',
    '機密檔案',
    '終端機',
    '櫻色',
    '星空',
    '深紅哥德',
    '報紙',
  ]) {
    await page
      .getByRole('radio', { name: t })
      .or(page.getByRole('button', { name: t }))
      .first()
      .click();
    // 換樣式要等重畫，每一種的紙色都和前面的不同
    if (seen.size) await expect.poll(async () => seen.has(await paper())).toBe(false);
    seen.add(await paper());
  }
  expect(seen.size).toBe(9);
  await go(page, '沈未晴');
  await menu(page, 'page-menu', /^刪除這一頁/);
  await page.getByRole('button', { name: '刪除', exact: true }).click();
  await expect(list(page).getByRole('button', { name: '沈未晴' })).toHaveCount(0);
  await page.getByRole('button', { name: /^復原/ }).first().click();
  await expect(list(page).getByRole('button', { name: '沈未晴' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('複製一頁、換順序、改封面的字', async ({ page }) => {
  const errors = await openTool(page, ID);
  const names = () =>
    list(page).getByRole('region', { name: '角色' }).getByRole('listitem').allTextContents();
  await go(page, '沈未晴');
  await menu(page, 'page-menu', '複製一頁');
  expect((await names())[1]).toBe('沈未晴（複本）');
  await menu(page, 'page-menu', '在清單裡往上');
  expect((await names())[0]).toBe('沈未晴（複本）');
  await mode(page, '編輯');
  await page.getByRole('button', { name: /^封面橫幅/ }).click();
  await page.getByRole('textbox', { name: '上面的小字' }).fill('另一個她');
  await mode(page, '閱讀');
  await expect(wiki(page).locator('.cover')).toContainText('另一個她');
  expect(errors).toEqual([]);
});

visualTests(ID);
