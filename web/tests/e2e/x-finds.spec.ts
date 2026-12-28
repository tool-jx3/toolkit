/** 2026-12-23 從 X 上找到的九個新工具，與併進現有工具的五項：畫面上做得到的事、玩家的 HTML 真的玩一次、動畫、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import {
  bytesOf,
  canvasPrint,
  download,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const spin = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
const flip = (page: Page, name: string) => page.getByRole('switch', { name }).click();
const choose = async (page: Page, label: string, option: string) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
};
const root = (page: Page) => page.locator('.pz');
async function fill(page: Page, name: string, value: string) {
  await spin(page, name).fill(value);
  await spin(page, name).blur();
}
/** 點了之後畫布會變 */
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(async () => (await canvasPrint(page, id)) !== before, id).toBe(true);
}
async function gif(page: Page, view = '動畫') {
  await radio(page, view);
  await tab(page, '匯出');
  await radio(page, 'GIF');
  await button(page, '匯出 GIF').click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const bytes = await bytesOf(await download(page, () => link.click()));
  expect(bytes.subarray(0, 6).toString()).toBe('GIF89a');
}
const png = async (
  w: number,
  h: number,
  at: (x: number, y: number) => readonly [number, number, number, number],
) => {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(at(x, y), (y * w + x) * 4);
  return Buffer.from(await encodePng(px, w, h));
};
const file = (name: string, buffer: Buffer, mimeType = 'image/png') => ({ name, mimeType, buffer });
/** 圓形的去背圖 */
const ball = () =>
  png(300, 400, (x, y) =>
    Math.hypot(x - 150, y - 200) < 120 ? [90, 120, 200, 255] : [0, 0, 0, 0],
  );

/* ---------- 語錄拼貼圖 ---------- */
test('語錄拼貼圖：改句子、排法、樣子；從 CCFOLIA 的日誌挑一句加進來', async ({ page }) => {
  const errors = await openTool(page, 'quote-wall');
  const id = 'quote-canvas';
  await changes(page, id, () => box(page, '一行一句').fill('★★ 澪：門後面沒有房間。\n大成功！'));
  await changes(page, id, () => radio(page, '寫出名字'));
  await tab(page, '樣子');
  await changes(page, id, () => radio(page, '霓虹'));
  await changes(page, id, () => choose(page, '圖的比例', '9:16 手機直幅'));
  await changes(page, id, () => flip(page, '打亂順序'));
  await tab(page, '從紀錄挑');
  const line = (who: string, text: string) =>
    `<p style="color:#888888;"><span> [main]</span><span>${who}</span> : <span>${text}</span></p>`;
  const html = `<!DOCTYPE html><html><head><title>ccfolia</title></head><body>${line('老周', '鑰匙一直在你手上。')}${line('阿光', '我先去睡了。')}</body></html>`;
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(file('log.html', Buffer.from(html), 'text/html'));
  const log = page.getByTestId('quote-log');
  await expect(log).toContainText('我先去睡了。');
  await box(page, '找').fill('鑰匙');
  await expect(log).not.toContainText('我先去睡了。');
  await log.getByRole('button').first().click();
  await tab(page, '句子');
  await expect(box(page, '一行一句')).toHaveValue(/鑰匙一直在你手上。/);
  expect(errors).toEqual([]);
});

/* ---------- 格子揭圖 ---------- */
test('格子揭圖：點圖打開、換切法、自己畫線、寫條件', async ({ page }) => {
  const errors = await openTool(page, 'panel-reveal');
  const id = 'panel-canvas';
  const lids = page.getByTestId('panel-toggle').getByRole('button');
  const shut = lids.and(page.locator('[aria-pressed=false]'));
  const n = await shut.count();
  await changes(page, id, () => shut.last().click({ force: true }));
  await expect(shut).toHaveCount(n - 1);
  await changes(page, id, () => choose(page, '切成', '碎玻璃'));
  await changes(page, id, () => fill(page, '幾塊', '30'));
  await expect(lids).toHaveCount(30);
  await choose(page, '切成', '自己畫線');
  await radio(page, '切線');
  const handle = page.getByRole('group', { name: '切線的兩端' }).getByRole('button').first();
  await changes(page, id, async () => {
    await handle.focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+ArrowDown');
  });
  await tab(page, '蓋子');
  await radio(page, '全部蓋住');
  await changes(page, id, () => choose(page, '樣子', '斜紋'));
  await tab(page, '每一塊');
  await radio(page, '主持人的對照');
  await changes(page, id, () => box(page, '打開的條件').first().fill('偵查成功'));
  expect(errors).toEqual([]);
});

test('格子揭圖：去背的圖只切有圖的部分；放到動畫匯出', async ({ page }) => {
  test.slow();
  await openTool(page, 'panel-reveal');
  await fill(page, '一排幾塊', '6');
  await fill(page, '幾排', '6');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(file('ball.png', await ball()));
  const lids = page.getByTestId('panel-toggle').getByRole('button');
  await expect(lids).toHaveCount(36);
  await page.getByRole('switch', { name: '只切有圖的部分' }).click();
  await expect.poll(() => lids.count()).toBeLessThan(34);
  expect(await lids.count()).toBeGreaterThan(10);
  await gif(page);
});

test('格子揭圖：玩家自己點開、鍵盤也可以、全部打開', async ({ page }) => {
  test.slow();
  await openTool(page, 'panel-reveal');
  const html = await openPlayerHtml(page, 'panel-html');
  expect(html).not.toContain('https://fonts');
  const lids = root(page).locator('.pr-lid');
  const n = await lids.count();
  expect(n).toBeGreaterThan(3);
  await lids.first().click({ force: true });
  await expect(root(page).locator('.pr-open')).toHaveCount(1);
  await lids.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(root(page).locator('.pr-open')).toHaveCount(2);
  await button(page, '隨機打開一塊').click();
  await expect(root(page).locator('.pr-open')).toHaveCount(3);
  await button(page, '全部打開').click();
  await expect(root(page)).toContainText('全部打開了。', { timeout: 15_000 });
  await button(page, '全部蓋回去').click();
  await expect(root(page).locator('.pr-open')).toHaveCount(0);
});

/* ---------- 架空租屋網 ---------- */
test('架空租屋網：換一間、指定條件、改內容、五張圖', async ({ page }) => {
  const errors = await openTool(page, 'house-listing');
  const id = 'house-canvas';
  await changes(page, id, () => page.getByTestId('house-draw').click());
  await tab(page, '內容');
  await changes(page, id, () => fill(page, '月租', '12345'));
  await changes(page, id, () => box(page, '告知事項').fill('半夜請不要應門。'));
  await tab(page, '房子');
  for (const v of ['搜尋結果', '傳單', '格局圖', '外觀'])
    await changes(page, id, () => radio(page, v));
  await changes(page, id, () => flip(page, '窗戶裡站著人'));
  await changes(page, id, async () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles(file('ball.png', await ball())),
  );
  await radio(page, '格局圖');
  await changes(page, id, () => flip(page, '左右相反'));
  await tab(page, '匯出');
  await expect(page.getByText('12,345').first()).toBeVisible();
  expect(errors).toEqual([]);
});

/* ---------- 數字家紋 ---------- */
test('數字家紋：同樣的數字同一個；對稱、線條、外框；題目卷與解答', async ({ page }) => {
  const errors = await openTool(page, 'number-crest');
  const id = 'crest-canvas';
  const field = box(page, '數字或名字');
  await field.fill('20181223');
  await field.blur();
  await page.waitForTimeout(300);
  const first = await canvasPrint(page, id);
  await changes(page, id, () => field.fill('20181224'));
  await field.fill('2018-12-23');
  await expect.poll(() => canvasPrint(page, id)).toBe(first);
  await radio(page, '題目卷');
  await changes(page, id, () => radio(page, '解答'));
  await tab(page, '樣子');
  await radio(page, '紋章');
  await changes(page, id, () => choose(page, '對稱', '左右對稱'));
  await changes(page, id, () => radio(page, '念珠'));
  await changes(page, id, () => flip(page, '寫出數字'));
  expect(errors).toEqual([]);
});
test('數字家紋：一筆一筆畫出來的動畫', async ({ page }) => {
  test.slow();
  await openTool(page, 'number-crest');
  await gif(page);
});

/* ---------- 排序演出 ---------- */
test('排序演出：換切法、演算法、打亂；聲音；動畫', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'sort-reveal');
  const id = 'sort-canvas';
  await radio(page, '排到一半');
  await changes(page, id, () => radio(page, '方塊'));
  await changes(page, id, () => fill(page, '幾片', '24'));
  await tab(page, '排序');
  await changes(page, id, () => choose(page, '演算法', '合併排序'));
  await changes(page, id, () => fill(page, '錯開', '90'));
  await fill(page, '排多久', '1');
  await tab(page, '匯出');
  await page.getByTestId('sort-listen').click();
  await radio(page, 'WAV');
  const sound = await download(page, () => page.getByTestId('sort-audio').click());
  expect((await bytesOf(sound)).subarray(0, 4).toString()).toBe('RIFF');
  await gif(page);
  expect(errors).toEqual([]);
});

/* ---------- 角色名冊 ---------- */
test('角色名冊：貼 CCFOLIA 的角色、排序、五張圖、存成 CSV 再讀回來', async ({ page }) => {
  const errors = await openTool(page, 'pc-roster');
  const id = 'roster-canvas';
  const pc = (name: string, dex: number) =>
    JSON.stringify({
      kind: 'character',
      data: {
        name,
        memo: '職業：園丁\n年齡：41\n身高：188',
        params: [
          { label: 'STR', value: '50' },
          { label: 'DEX', value: String(dex) },
        ],
        status: [{ label: 'HP', value: 11, max: 11 }],
      },
    });
  await tab(page, '讀進來');
  await page.getByTestId('roster-paste').fill(`${pc('測試甲', 95)}\n${pc('測試乙', 20)}`);
  await changes(page, id, () => page.getByRole('button', { name: /加進名冊/ }).click());
  await tab(page, '角色');
  await expect(page.getByText('測試乙').first()).toBeVisible();
  await tab(page, '比較');
  await changes(page, id, () => choose(page, '照什麼排', 'DEX 敏捷'));
  await changes(page, id, () => flip(page, '大的在前面'));
  for (const v of ['身高', '排行', '各項第一名', '能力比較'])
    await changes(page, id, () => radio(page, v));
  await changes(page, id, () => flip(page, '深色底'));
  await tab(page, '匯出');
  const csv = await download(page, () => page.getByTestId('roster-csv').click());
  const text = (await bytesOf(csv)).toString('utf8');
  expect(text).toContain('測試甲,園丁,41,188,7,50,,,95');
  await tab(page, '讀進來');
  await page.getByTestId('roster-paste').fill(text);
  await page.getByRole('button', { name: /加進名冊/ }).click();
  await tab(page, '角色');
  await expect(page.getByText('測試甲')).not.toHaveCount(1);
  expect(errors).toEqual([]);
});

/* ---------- 魔法學院 ---------- */
test('魔法學院：改學院與題目，通知書與機會跟著變', async ({ page }) => {
  const errors = await openTool(page, 'magic-school');
  const id = 'school-canvas';
  await changes(page, id, () => radio(page, '夜空'));
  await tab(page, '學院');
  await changes(page, id, () => box(page, '院訓').fill('先點燈，再進門。'));
  await tab(page, '題目');
  const odds = page.getByTestId('school-odds');
  const before = await odds.innerText();
  await page
    .getByRole('combobox', { name: /主要給誰/ })
    .first()
    .click();
  await page.getByRole('option').last().click();
  await expect(odds).not.toHaveText(before);
  await radio(page, '題目卷');
  await changes(page, id, () => radio(page, '計分表'));
  expect(errors).toEqual([]);
});
test('魔法學院：玩家寫名字、作答、回上一題，存下通知書，再測一次', async ({ page }) => {
  test.slow();
  await openTool(page, 'magic-school');
  await openPlayerHtml(page, 'school-html');
  await root(page).getByRole('textbox', { name: '你的名字' }).fill('霧原澪');
  await button(page, '開始測驗').click();
  const options = root(page).locator('.ms-opt');
  await options.first().click();
  await expect(root(page)).toContainText('第 2 題');
  await button(page, '上一題').click();
  await expect(options.first()).toHaveAttribute('aria-pressed', 'true');
  for (let i = 0; i < 12 && (await options.count()); i++) {
    const nth = await root(page).locator('.ms-nth').innerText();
    await options.first().click();
    await expect(root(page).locator('.ms-nth').filter({ hasText: nth })).toHaveCount(0);
  }
  await expect(root(page).locator('.ms-got')).toContainText('霧原澪，你被分到', {
    timeout: 15_000,
  });
  const letter = await download(page, () => button(page, '存下通知書').click());
  expect(letter.suggestedFilename()).toMatch(/^霧原澪-.+\.png$/);
  expect((await bytesOf(letter)).length).toBeGreaterThan(20_000);
  await button(page, '再測一次').click();
  await expect(button(page, '開始測驗')).toBeVisible();
});

/* ---------- 角色閃卡 ---------- */
test('角色閃卡：卡框、閃膜、放自己的圖；動畫', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'holo-card');
  const id = 'holo-canvas';
  for (const v of ['全圖', '偶像']) await changes(page, id, () => radio(page, v));
  await changes(page, id, async () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles(file('ball.png', await ball())),
  );
  await changes(page, id, () => fill(page, '圖的大小', '180'));
  await tab(page, '閃膜');
  await changes(page, id, () => choose(page, '花樣', '碎冰'));
  await changes(page, id, () => radio(page, '金'));
  await changes(page, id, () => button(page, '拉絲金背景').click());
  await tab(page, '匯出');
  await expect(page.getByText('文字版').first()).toBeVisible();
  await expect(page.locator('textarea, pre').filter({ hasText: '夜間採訪' }).first()).toBeVisible();
  const shiny = await canvasPrint(page, id);
  await radio(page, '不閃的正面');
  await expect.poll(async () => (await canvasPrint(page, id)) !== shiny).toBe(true);
  await gif(page);
  expect(errors).toEqual([]);
});
test('角色閃卡：加一層，挑顏色、補上與擦掉、放圖案', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'holo-card');
  const id = 'holo-canvas';
  const layers = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem('trpg-toolkit:holo-card') ?? '{}').state?.data?.layers,
    );
  await tab(page, '閃膜');
  await changes(page, id, () => button(page, '都不貼').click());
  /* 沒有膜的時候，「加一層」是打開的 */
  await changes(page, id, () => button(page, '金屬').click());
  await choose(page, '貼在哪裡', '挑顏色');
  await page.getByRole('button', { name: /在卡片上點顏色/ }).click();
  const draw = page.getByTestId('holo-draw');
  const at = async (x: number, y: number) => {
    const b = (await draw.boundingBox())!;
    return [b.x + (x / 750) * b.width, b.y + (y / 1050) * b.height] as const;
  };
  await page.mouse.click(...(await at(290, 480)));
  await expect.poll(async () => (await layers())[0].picks[0]).not.toBe('#e6c15a');
  expect((await layers())[0].picks).toHaveLength(1);
  await page.mouse.click(...(await at(400, 280)));
  await expect.poll(async () => (await layers())[0].picks.length).toBe(2);
  for (const [name, erase] of [
    ['補上', false],
    ['擦掉', true],
  ] as const) {
    await radio(page, name);
    await expect(page.getByTestId('holo-region')).toBeVisible();
    await changes(page, id, async () => {
      await page.mouse.move(...(await at(200, 300)));
      await page.mouse.down();
      await page.mouse.move(...(await at(erase ? 260 : 420, 320)), { steps: 6 });
      await page.mouse.up();
    });
    await expect.poll(async () => (await layers())[0].strokes.at(-1)?.erase).toBe(erase);
  }
  await changes(page, id, () => button(page, '清掉補上與擦掉的地方').click());
  await radio(page, '不塗');
  await expect(draw).toHaveCount(0);
  await changes(page, id, () => choose(page, '貼在哪裡', '放圖案'));
  const mark = button(page, '圖案').and(page.locator('[data-testid=holo-overlay] *'));
  await mark.focus();
  await changes(page, id, () => page.keyboard.press('Shift+ArrowDown'));
  await expect.poll(async () => (await layers())[0].y).toBe(320);
  await changes(page, id, () => page.getByRole('button', { name: /^刪掉「/ }).click());
  await expect.poll(async () => (await layers()).length).toBe(0);
  expect(errors).toEqual([]);
});
test('角色閃卡：沒去背的圖切出人物，只當範圍用', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'holo-card');
  const flat = await png(300, 420, (x, y) =>
    Math.hypot(x - 150, y - 150) < 90 ? [200, 90, 120, 255] : [255, 255, 255, 255],
  );
  await page.locator('input[type=file]').first().setInputFiles(file('flat.png', flat));
  await expect(page.getByText('flat.png')).toBeVisible();
  await tab(page, '閃膜');
  await expect(page.getByText('分不出人物')).toBeVisible();
  await button(page, '去背').click();
  const dialog = page.getByRole('dialog', { name: '去背' });
  await expect(dialog.getByTestId('cutout-result')).toBeVisible();
  await changes(page, 'holo-canvas', () => dialog.getByRole('button', { name: '用這張' }).click());
  await expect(page.getByText('人物的範圍：用去背的圖。')).toBeVisible();
  await tab(page, '圖與卡框');
  await expect(page.getByText('flat.png')).toBeVisible();
  expect(errors).toEqual([]);
});
test('角色閃卡：玩家轉動、翻面', async ({ page }) => {
  test.slow();
  await openTool(page, 'holo-card');
  await openPlayerHtml(page, 'holo-html');
  const card = root(page).locator('.hc-card');
  const inner = root(page).locator('.hc-inner');
  await expect(root(page).locator('canvas.hc-foil')).toBeVisible();
  await card.hover({ position: { x: 20, y: 40 } });
  await page.waitForTimeout(700);
  const left = await inner.evaluate((e) => (e as HTMLElement).style.transform);
  await card.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(700);
  expect(await inner.evaluate((e) => (e as HTMLElement).style.transform)).not.toBe(left);
  await page.keyboard.press('Enter');
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(root(page)).toContainText('現在是背面。');
});

/* ---------- 翻開的魔法書 ---------- */
test('翻開的魔法書：書皮、咒文、出現的圖；動畫', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'spell-book');
  const id = 'book-canvas';
  await radio(page, '攤平的兩頁');
  await changes(page, id, () => radio(page, '圖案'));
  await tab(page, '書');
  await radio(page, '闔上的書');
  await changes(page, id, () => page.getByRole('radio', { name: '星空' }).click());
  await changes(page, id, () => box(page, '封面的書名').fill('歸鄉錄'));
  await radio(page, '打開後');
  await tab(page, '光與動畫');
  await changes(page, id, () => fill(page, '光點的數量', '0'));
  await fill(page, '翻幾頁', '1');
  await fill(page, '速度', '200');
  await fill(page, '咒文停多久', '0.5');
  await gif(page);
  expect(errors).toEqual([]);
});

/* ---------- 併進現有工具的 ---------- */
test('變身寶石：隨機抽一顆，做成頭像', async ({ page }) => {
  const errors = await openTool(page, 'magic-gem');
  const id = 'gem-canvas';
  await changes(page, id, () => page.getByTestId('gem-draw').click());
  await changes(page, id, () => page.getByTestId('gem-draw').click());
  await tab(page, '頭像');
  await radio(page, '頭像');
  const size = await page
    .getByTestId(id)
    .evaluate((e) => [(e as HTMLCanvasElement).width, (e as HTMLCanvasElement).height]);
  expect(size[0]).toBe(size[1]);
  /* 隨機抽到的可能本來就是蕾絲：先換成別的 */
  await page.getByRole('radio', { name: '素色' }).click();
  await page.waitForTimeout(300);
  await changes(page, id, () => page.getByRole('radio', { name: '蕾絲' }).click());
  expect(errors).toEqual([]);
});

test('證件：做一張架空條碼，放到卡片上', async ({ page }) => {
  const errors = await openTool(page, 'id-ticket');
  await tab(page, '樣式');
  await page.getByTestId('decor-code-open').click();
  const dialog = page.getByRole('dialog', { name: /條碼/ });
  const look = () =>
    page.getByTestId('decor-code-preview').locator('img').first().getAttribute('src');
  const before = await look();
  await dialog.getByRole('button', { name: '換一個' }).click();
  await expect.poll(look).not.toBe(before);
  const svg = await download(page, () =>
    dialog.getByRole('button', { name: 'SVG', exact: true }).click(),
  );
  expect((await bytesOf(svg)).toString()).toContain('<svg');
  await dialog.getByRole('button', { name: '放到卡片上' }).click();
  await expect(page.getByText('已放入 1 張裝飾圖').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('差分管理器：框一個範圍，其他張裁在同一個位置，放回清單再匯出', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'variant-manager');
  /* 同一個人放在不同的地方，嘴巴不一樣 */
  const person = (w: number, h: number, dx: number, dy: number, mouth: number) =>
    png(w, h, (px, py) => {
      const [x, y] = [px - dx, py - dy];
      if (Math.abs(x) < mouth && Math.abs(y - 34) < 4) return [180, 40, 50, 255];
      if (Math.hypot(Math.abs(x) - 22, y) < 8) return [40, 40, 90, 255];
      if (Math.hypot(x, y) < 60) return [250, 220, 200, 255];
      if (Math.hypot(x, y + 14) < 78) return [90, 50, 40, 255];
      if (Math.abs(x) < 50 + (y - 60) / 4 && y > 50 && y < 260) return [60, 90, 160, 255];
      return [0, 0, 0, 0];
    });
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles([
      file('mio_a.png', await person(300, 420, 150, 110, 10)),
      file('mio_b.png', await person(420, 500, 260, 150, 24)),
      file('mio_c.png', await person(280, 400, 120, 96, 4)),
    ]);
  await page.getByTestId('align-open').click();
  await expect(button(page, '開始找')).toBeDisabled();
  await button(page, '框出範圍…').click();
  const crop = page.getByRole('dialog', { name: '框出要裁的範圍' });
  for (const [name, v] of [
    ['X', 60],
    ['Y', 20],
    ['寬', 180],
    ['高', 200],
  ] as const) {
    const f = crop.getByRole('spinbutton', { name, exact: true });
    await f.fill(String(v));
    await f.blur();
  }
  for (const [name, v] of [
    ['X', '60'],
    ['Y', '20'],
  ] as const) {
    const f = crop.getByRole('spinbutton', { name, exact: true });
    await f.fill(v);
    await f.blur();
  }
  await crop.getByRole('button', { name: '確定' }).click();
  await expect(page.getByTestId('align-range')).toHaveText('180 × 200 px');
  await button(page, '開始找').click();
  const scores = page.getByTestId('align-score');
  await expect(scores).toHaveCount(2, { timeout: 30_000 });
  await expect(button(page, '開始找')).toBeEnabled();
  for (const t of await scores.allTextContents()) expect(t).toContain('沒問題');
  const list = page.getByTestId('align-list').getByRole('button');
  await list.nth(1).click();
  await expect(spin(page, '左右')).toHaveValue('170');
  await expect(spin(page, '上下')).toHaveValue('60');
  await page.getByRole('application').focus();
  await page.keyboard.press('ArrowRight');
  await expect(spin(page, '左右')).toHaveValue('169');
  await page.keyboard.press('ArrowLeft');
  await page.getByTestId('align-apply').click();
  await expect(page.getByText('已裁好 3 張，差分名和順序不變。')).toBeVisible();
  const zip = await download(page, () => button(page, '匯出 ZIP').click());
  const files = Object.entries(unzipSync(new Uint8Array(await bytesOf(zip)))).filter(([n]) =>
    n.endsWith('.png'),
  );
  expect(files).toHaveLength(3);
  for (const [, data] of files) {
    const v = Buffer.from(data);
    expect([v.readUInt32BE(16), v.readUInt32BE(20)]).toEqual([180, 200]);
  }
  await button(page, '回到裁切前').click();
  await expect(page.getByText('已回到裁切前的圖。')).toBeVisible();
  expect(errors).toEqual([]);
});

/* ---------- 截圖 ---------- */
for (const [id, view] of [
  ['quote-wall'],
  ['panel-reveal'],
  ['house-listing'],
  ['number-crest'],
  ['sort-reveal', '排到一半'],
  ['pc-roster'],
  ['magic-school'],
  ['holo-card'],
  ['spell-book', '打開後'],
] as const)
  test.describe(id, () => {
    visualTests(id, async (page) => {
      if (view) await radio(page, view);
      await page.waitForTimeout(500);
    });
  });
