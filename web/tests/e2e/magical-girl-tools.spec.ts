/** 2026-12-23 魔法少女題材的六個工具：畫面上做得到的事、動圖真的存得出來、視覺回歸 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const button = (page: Page | Locator, name: string) =>
  page.getByRole('button', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(() => canvasPrint(page, id)).not.toBe(before);
}
/** 下拉選單（用標籤找） */
async function pick(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true });
  await f.fill(String(value));
  await f.blur();
}
/** 停住，回到開頭；end：停在最後一格 */
async function stopAt(page: Page, end: boolean) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  await button(page, '回到開頭').click();
  if (end) await page.getByRole('slider', { name: '時間軸' }).press('End');
}
/** 一張小圖（右半邊透明） */
const photo = async (page: Page) =>
  Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 300;
      const g = c.getContext('2d')!;
      g.fillStyle = '#20a040';
      g.fillRect(40, 20, 100, 270);
      return c.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );
const upload = async (page: Page) =>
  page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '立繪.png', mimeType: 'image/png', buffer: await photo(page) });
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
/** 動圖：RIFF…WEBP 而且有 ANIM */
async function saveWebp(page: Page): Promise<Buffer> {
  await tab(page, '匯出');
  await pick(page, '尺寸', '50%（480×270）');
  await button(page, '匯出 WebP').click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  return bytesOf(await download(page, () => link.click()));
}

/* ---------- 變身演出 ---------- */
test('henshin：換背景、髮型、武器、台詞；放自己的立繪', async ({ page }) => {
  const errors = await openTool(page, 'henshin');
  const id = 'henshin-canvas';
  await stopAt(page, true);
  await changes(page, id, () => box(page, '名字').fill('露娜'));
  await changes(page, id, () => pick(page, '髮型', '長直髮'));
  await tab(page, '演出');
  await changes(page, id, () => radio(page, '星空'));
  await changes(page, id, () => pick(page, '象徵', '月亮'));
  await tab(page, '角色');
  await changes(page, id, () => upload(page));
  await expect(page.getByRole('combobox', { name: '髮型' })).toHaveCount(0);
  expect(errors).toEqual([]);
});
test('henshin：存成會動的 WebP，播一次就停', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'henshin');
  await tab(page, '演出');
  await setNumber(page, '全長', 4);
  await pick(page, '尺寸', '960 × 540');
  const file = await saveWebp(page);
  expect(file.subarray(8, 12).toString()).toBe('WEBP');
  const at = file.indexOf('ANIM');
  expect(at).toBeGreaterThan(0);
  /* ANIM：長度 4、底色 4、播幾次 2 */
  expect(file.readUInt16LE(at + 12)).toBe(1);
  expect(errors).toEqual([]);
});

/* ---------- 變身寶石 ---------- */
test('magic-gem：形狀、外框、混濁；複製成棋子', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, 'magic-gem');
  const id = 'gem-canvas';
  await changes(page, id, () => radio(page, '愛心'));
  await changes(page, id, () => radio(page, '蝴蝶結'));
  await tab(page, '混濁');
  await changes(page, id, () => setNumber(page, '現在', 90));
  await setNumber(page, '分成幾階', 3);
  await page.getByTestId('gem-ccfolia').click();
  await expect.poll(() => clipboard(page)).toContain('"kind": "character"');
  expect(errors).toEqual([]);
});

/* ---------- 魔法少女設定 ---------- */
test('magical-girl：抽一整隊、拿掉一位、換人看、留著再抽、藏起願望', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, 'magical-girl');
  const rows = page.getByTestId('girl-members').locator('li');
  await setNumber(page, '人數', 4);
  await changes(page, 'girl-canvas', () => page.getByTestId('girl-team').click());
  await expect(rows).toHaveCount(4);
  await rows.nth(1).getByRole('button', { name: /^拿掉/ }).click();
  await expect(rows).toHaveCount(3);
  await button(page, '多抽一位').click();
  await expect(rows).toHaveCount(4);

  await tab(page, '這一位');
  await page.getByTestId('girl-pick').click();
  await page.getByRole('option').nth(2).click();
  const name = box(page, '本名');
  const kept = await name.inputValue();
  await button(page, '留著本名').click();
  await nextStep(page);
  const title = await page.getByTestId('girl-title').inputValue();
  await page.getByTestId('girl-roll').click();
  await expect(page.getByTestId('girl-title')).not.toHaveValue(title);
  await expect(name).toHaveValue(kept);

  const wish = await page.getByTestId('girl-wish').inputValue();
  await page.getByTestId('girl-ccfolia').click();
  await expect.poll(() => clipboard(page)).toContain(kept);
  expect(await clipboard(page)).toContain(wish);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '寫出願望和代價' }).click();
  await tab(page, '這一位');
  await page.getByTestId('girl-ccfolia').click();
  await expect.poll(() => clipboard(page)).not.toContain(wish);
  expect(errors).toEqual([]);
});

/* ---------- 魔女結界 ---------- */
test('witch-barrier：主題連顏色一起換、前景中間是透明的、不抖動就不會變', async ({ page }) => {
  const errors = await openTool(page, 'witch-barrier');
  const id = 'barrier-canvas';
  await stopAt(page, false);
  await changes(page, id, () => pick(page, '主題', '花園'));
  await expect(box(page, '底')).toHaveValue('#dfe9c4');
  await changes(page, id, () => pick(page, '背景的空間', '有地板的房間'));
  await changes(page, id, () => button(page, '背景換一種排法').click());
  const middle = () =>
    page.getByTestId(id).evaluate((e) => {
      const c = e as HTMLCanvasElement;
      return c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data[3];
    });
  expect(await middle()).toBe(255);
  await changes(page, id, () => radio(page, '前景'));
  await expect.poll(middle).toBe(0);
  await changes(page, id, () => button(page, '前景換一種排法').click());
  await changes(page, id, () => radio(page, '合起來'));
  await expect.poll(middle).toBe(255);
  await tab(page, '細節');
  await setNumber(page, '幅度', 0);
  await expect(page.getByRole('spinbutton', { name: '一秒換幾次' })).toHaveCount(0);
  expect(errors).toEqual([]);
});
test('witch-barrier：自己挑元素：一個一個、整類、隨機、全部不選；花紋紙可以全部不要', async ({
  page,
}) => {
  const errors = await openTool(page, 'witch-barrier');
  const id = 'barrier-canvas';
  await stopAt(page, false);
  await tab(page, '元素');
  const count = page.getByTestId('barrier-count');
  await radio(page, '自己挑');
  await expect(count).toHaveText(/^挑了 \d+ 種$/);
  await changes(page, id, () => button(page, '全部不選').click());
  await expect(count).toContainText('一種都沒挑');
  await changes(page, id, () => button(page, '眼睛').first().click());
  await expect(count).toHaveText('挑了 1 種');
  await changes(page, id, () => button(page, '這一類全部選').click());
  await expect(count).toHaveText('挑了 18 種');
  await changes(page, id, () => page.getByTestId('barrier-random').click());
  await expect(count).toHaveText('挑了 14 種');
  await changes(page, id, () => radio(page, '主題的'));
  await expect(count).toHaveCount(0);

  const papers = page.getByRole('group', { name: '花紋紙' }).getByRole('button');
  await changes(page, id, async () => {
    for (let i = 0; i < (await papers.count()); i++) await papers.nth(i).click();
  });
  await expect(papers.and(page.locator('[aria-pressed=true]'))).toHaveCount(0);
  await expect(page.getByText('一種都沒選，背景只剩底色。')).toBeVisible();
  expect(errors).toEqual([]);
});
test('witch-barrier：整類關掉、點掉主題附的剪紙、把塗鴉紙條花紋紙也拿來擺', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'witch-barrier');
  const id = 'barrier-canvas';
  await stopAt(page, false);
  await pick(page, '背景的空間', '有地板的房間');
  await tab(page, '元素');
  const home = await canvasPrint(page, id);
  const toggle = (name: string) => page.getByRole('switch', { name, exact: true });
  const parts = '花紋紙 牆上的圓窗 棋盤地板 剪紙 蠟筆塗鴉 魔女文字紙條 四周變暗 紙的顆粒'.split(
    ' ',
  );
  for (const name of parts) await changes(page, id, () => toggle(name).click());
  for (const name of parts) await toggle(name).click();
  await expect.poll(() => canvasPrint(page, id)).toBe(home);
  /* 點掉再放回來，和原來一樣 */
  const eye = page
    .getByRole('group', { name: '畫面上的剪紙' })
    .getByRole('button', { name: '眼睛', exact: true });
  await changes(page, id, () => eye.click());
  await expect(eye).toHaveAttribute('aria-pressed', 'false');
  await eye.click();
  await expect.poll(() => canvasPrint(page, id)).toBe(home);

  await page.getByTestId('barrier-arrange').click();
  const items = page.locator('[data-sticker]');
  const now = page.getByTestId('barrier-selected');
  const bar = page.getByTestId('barrier-arrange-bar');
  await radio(page, '花紋紙');
  await expect(items).toHaveCount(12);
  await button(page, '選上一張').click();
  await expect(now).toHaveText('圓窗（第 12 張，共 12 張）');
  await changes(page, id, () => button(page, '刪除').click());
  await expect(items).toHaveCount(11);
  await button(page, '加一張').click();
  await changes(page, id, () => bar.getByRole('radio', { name: '星芒' }).click());
  await changes(page, id, () => button(bar, '眼睛').click());
  await expect(now).toHaveText('眼睛花紋紙（第 12 張，共 12 張）');
  /* 擺剪紙的時候，塗鴉和紙條直接點就換過去 */
  await radio(page, '剪紙');
  await page.locator('[data-region="scribbles:0"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: '塗鴉', exact: true })).toBeChecked();
  await expect(now).toContainText('第 1 筆');
  await changes(page, id, () => page.keyboard.press('Delete'));
  await button(page, '加一筆').click();
  await changes(page, id, () => button(bar, '幽靈').click());
  await expect(now).toContainText('幽靈');
  await radio(page, '文字紙條');
  await expect(items).toHaveCount(2);
  await button(page, '選下一條').click();
  await changes(page, id, () => setNumber(page, '長度', 40));
  await changes(page, id, () => button(page, '移到前景').click());
  await expect(items).toHaveCount(1);
  /* 同一種全部拿掉：其他的還是自動排 */
  await radio(page, '剪紙');
  const n = await items.count();
  await button(page, '選下一張').click();
  await changes(page, id, () => button(page, '同一種全部拿掉').click());
  expect(await items.count()).toBeLessThan(n);
  await expect(button(bar, '改回自動排')).toBeDisabled();
  /* 換空間：花紋紙重新排 */
  await tab(page, '結界');
  await pick(page, '背景的空間', '一圈一圈的隧道');
  await radio(page, '花紋紙');
  await expect(items).toHaveCount(8);
  expect(errors).toEqual([]);
});
test('witch-barrier：混進館藏的老照片、自己挑一張、自己擺一張', async ({ page }) => {
  const errors = await openTool(page, 'witch-barrier');
  const id = 'barrier-canvas';
  await stopAt(page, false);
  await tab(page, '元素');
  await changes(page, id, () => page.getByRole('switch', { name: '混進老照片與館藏物品' }).click());
  await expect(page.getByText(/張圖在準備/)).toHaveCount(0);
  await radio(page, '自己挑');
  /* 混進的館藏圖也帶過來 */
  await expect(page.getByRole('button', { name: /^館藏物品/ })).toContainText('挑了');
  await changes(page, id, () => button(page, '全部不選').click());
  await page.getByRole('button', { name: /^館藏物品/ }).click();
  await changes(page, id, () => button(page, '狐面').click());
  await expect(page.getByTestId('barrier-count')).toHaveText('挑了 1 種');
  await page.getByTestId('barrier-arrange').click();
  await button(page, '加一張').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: '老照片與景' }).click();
  await changes(page, id, () => dialog.getByRole('button', { name: '洋館' }).click());
  await expect(page.getByTestId('barrier-selected')).toContainText('洋館');
  expect(errors).toEqual([]);
});
test('witch-barrier：自己擺剪紙：拖曳、復原、鍵盤、加一張、換前後、移到前景、刪除、改回自動排', async ({
  page,
}) => {
  const errors = await openTool(page, 'witch-barrier');
  const id = 'barrier-canvas';
  await stopAt(page, false);
  await page.getByTestId('barrier-arrange').click();
  const pieces = page.locator('[data-sticker]');
  const now = page.getByTestId('barrier-selected');
  const auto = button(page, '改回自動排').last();
  const n = await pieces.count();
  expect(n).toBeGreaterThan(20);
  /* 最上面的一張：點一下只選取，不改內容 */
  const top = pieces.last();
  const at = () => top.getAttribute('data-placement');
  const home = await at();
  const b = (await top.boundingBox())!;
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 4];
  await page.mouse.click(x, y);
  await expect(now).toContainText(`第 ${n} 張，共 ${n} 張`);
  await expect(auto).toBeDisabled();
  /* 拖曳是一步復原 */
  await changes(page, id, async () => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y - 80, { steps: 6 });
    await page.mouse.up();
  });
  await expect(auto).toBeEnabled();
  expect(await at()).not.toBe(home);
  await page.getByRole('button', { name: /^復原/ }).first().click();
  await expect.poll(at).toBe(home);
  await expect(auto).toBeDisabled();
  /* 方向鍵、大小與角度 */
  await nextStep(page);
  await page.keyboard.press('Shift+ArrowUp');
  await expect.poll(at).not.toBe(home);
  await setNumber(page, '大小', 40);
  await setNumber(page, '角度', 90);
  await expect.poll(at).toMatch(/,432,432,90$/);
  /* 加一張，放到最後面 */
  await button(page, '加一張').click();
  await changes(page, id, () =>
    page.getByRole('dialog').getByRole('button', { name: '黑貓' }).click(),
  );
  await expect(now).toHaveText(`黑貓（第 ${n + 1} 張，共 ${n + 1} 張）`);
  await changes(page, id, () => button(page, '最後面').click());
  await expect(now).toHaveText(`黑貓（第 1 張，共 ${n + 1} 張）`);
  await button(page, '換一種').click();
  await changes(page, id, () =>
    page.getByRole('dialog').getByRole('button', { name: '眼睛' }).click(),
  );
  await expect(now).toContainText('眼睛');
  /* 換主題、換排法都不會動到自己擺的 */
  const first = await pieces.first().getAttribute('data-placement');
  await pick(page, '主題', '宇宙');
  await button(page, '背景換一種排法').click();
  await expect(pieces.first()).toHaveAttribute('data-placement', first!);
  /* 移到前景：兩層一起看，背景少一張、前景多一張 */
  await button(page, '移到前景').click();
  await expect(page.getByRole('radio', { name: '合起來', exact: true })).toBeChecked();
  await expect(pieces).toHaveCount(n);
  await radio(page, '擺前景');
  await pieces.last().focus();
  await page.keyboard.press('Enter');
  await expect(now).toContainText('眼睛');
  const front = await pieces.count();
  await page.keyboard.press('Delete');
  await expect(pieces).toHaveCount(front - 1);
  await button(page, '全部拿掉').click();
  await expect(pieces).toHaveCount(0);
  await auto.click();
  await expect(pieces).not.toHaveCount(0);
  await page.getByTestId('barrier-arrange').click();
  await expect(pieces).toHaveCount(0);
  await expect(page.getByRole('slider', { name: '時間軸' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('witch-barrier：背景和前景各有自己的設定，互不影響', async ({ page }) => {
  const errors = await openTool(page, 'witch-barrier');
  const id = 'barrier-canvas';
  await stopAt(page, false);
  const back = await canvasPrint(page, id);
  await tab(page, '細節');
  const layer = page.getByRole('radiogroup', { name: '編輯哪一層' });
  await changes(page, id, () => layer.getByRole('radio', { name: '前景' }).click());
  await expect(page.getByRole('spinbutton', { name: '四周變暗' })).toHaveCount(0);
  await changes(page, id, () => setNumber(page, '數量', 100));
  await changes(page, id, () => box(page, '魔女文字').fill('HELLO'));
  await layer.getByRole('radio', { name: '背景' }).click();
  await expect.poll(() => canvasPrint(page, id)).toBe(back);
  await expect(box(page, '魔女文字')).not.toHaveValue('HELLO');
  expect(errors).toEqual([]);
});
test('witch-barrier：存成會抖動的 WebP', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'witch-barrier');
  await pick(page, '尺寸', '橫式 960 × 540（檔案小）');
  await tab(page, '細節');
  await setNumber(page, '一輪', 1);
  const file = await saveWebp(page);
  /* 一秒 5 格就是 5 張，不會重複存 */
  expect(file.toString('latin1').split('ANMF').length - 1).toBe(5);
  expect(errors).toEqual([]);
});

/* ---------- 魔女檔案 ---------- */
test('witch-file：重抽、公開一項、換造型與版面、放自己的圖', async ({ page }) => {
  const errors = await openTool(page, 'witch-file');
  const id = 'witch-canvas';
  const title = page.getByTestId('witch-title');
  const before = await title.inputValue();
  await changes(page, id, () => page.getByTestId('witch-roll').click());
  await expect(title).not.toHaveValue(before);
  await changes(page, id, () => page.getByTestId('witch-open-weak').click());
  await expect(page.getByTestId('witch-open-weak')).toHaveAttribute('aria-pressed', 'true');
  await changes(page, id, () => button(page, '全部蓋住').click());
  await changes(page, id, () => radio(page, '黑頁'));
  await changes(page, id, () => page.getByRole('switch', { name: '玩家版只看得到剪影' }).click());
  await tab(page, '匯出');
  await expect(page.getByText('【？？？的魔女】')).toBeVisible();
  await tab(page, '造型');
  await changes(page, id, () => page.getByTestId('witch-look').click());
  await changes(page, id, () => radio(page, '造型'));
  await upload(page);
  await expect(page.getByRole('radio', { name: '造型', exact: true })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: '頭' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

/* ---------- 動畫標題卡 ---------- */
test('anime-title：五張、三種風格、這一話演完了、放自己的立繪', async ({ page }) => {
  const errors = await openTool(page, 'anime-title');
  const id = 'anime-canvas';
  for (const v of ['副標', '中場', '下回預告', '待續', '標題'])
    await changes(page, id, () => radio(page, v));
  const next = await page.getByTestId('anime-next').inputValue();
  await page.getByTestId('anime-advance').click();
  await expect(page.getByTestId('anime-subtitle')).toHaveValue(next);
  await expect(page.getByRole('spinbutton', { name: '第幾話' })).toHaveValue('2');
  await tab(page, '樣子');
  await changes(page, id, () => radio(page, '暗黑'));
  await expect(box(page, '主色')).toHaveValue('#c22748');
  await changes(page, id, () => radio(page, '復古'));
  await changes(page, id, () => upload(page));
  expect(errors).toEqual([]);
});

/* 動圖停在同一個時間再截 */
const SHOTS: [string, ((page: Page) => Promise<unknown>)?][] = [
  ['henshin', (page) => stopAt(page, true)],
  ['magic-gem'],
  ['magical-girl'],
  ['witch-barrier', (page) => stopAt(page, false)],
  ['witch-file'],
  ['anime-title'],
];
for (const [id, prepare] of SHOTS)
  test.describe(`${id} 的畫面`, () => {
    visualTests(id, prepare);
  });
