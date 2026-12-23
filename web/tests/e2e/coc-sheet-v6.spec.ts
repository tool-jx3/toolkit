/**
 * CoC 調查員角色卡 2026-12-05（參考 65256619ko-sudo/TRPG_Char_Maker，規格 F74～F88）：
 * 6 版模式（版本切換、能力值表、6 版的紙面與計算、CCFOLIA）、成長紀錄、一把武器好幾個傷害式、
 * PNG 嵌入角色資料與讀入、讀回 CCFOLIA 的角色資料、分享連結；390 寬沒有橫向捲動。
 */
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const URL = `/${outputDir(getTool('coc-sheet') ?? { id: 'coc-sheet', status: 'next' })}/`;

async function open(page: Page, hash = '') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL + hash);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  return errors;
}

const btn = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true });
const field = (page: Page | Locator, label: string) => page.getByLabel(label, { exact: true });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const page1 = (page: Page) => page.getByTestId('sheet-paper').locator('.cs-page[data-page="1"]');
const sheets = (page: Page) => page.getByRole('list', { name: '角色卡清單' }).getByRole('listitem');

async function copied(page: Page) {
  await btn(page, '複製 CCFOLIA 角色資料').click();
  await expect(page.getByText('已複製到剪貼簿').first()).toBeVisible();
  return JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
}

/** 6 版的屬性（基本） */
async function fillStats6(page: Page) {
  await tab(page, '屬性與狀態');
  const vals = { STR: 12, CON: 13, POW: 14, DEX: 11, APP: 10, SIZ: 15, INT: 16, EDU: 15 };
  for (const [k, v] of Object.entries(vals)) await field(page, `${k} 基本`).fill(String(v));
  await field(page, 'EDU 增加分').fill('2');
  await field(page, 'EDU 增加分').press('Tab');
}

test.describe('6 版與新的輸入輸出', () => {
  test.use({
    permissions: ['clipboard-read', 'clipboard-write'],
    viewport: { width: 1280, height: 900 },
  });

  test('6 版：切換、能力值表、紙面、CCFOLIA；技能填過時換回 7 版先確認、可以復原', async ({
    page,
  }) => {
    const errors = await open(page);
    await field(page, '姓名').fill('林子安');
    /* 技能表還是預設的：不用確認 */
    await page.getByRole('radio', { name: '6 版' }).click();
    await expect(page1(page).locator('.cs-title')).toContainText('6 版');
    await expect(sheets(page).first()).toContainText('6 版・林子安');
    await fillStats6(page);
    await expect(page.getByTestId('stat6-EDU-total')).toContainText('17');
    await expect(page.getByTestId('stat6-EDU-total')).toContainText('×5＝85');
    /* 紙面：屬性值＋×5、HP／MP／SAN、DB、閃避、72 格技能、沒有體格 */
    const stat = (k: string) => page1(page).locator(`[data-stat="${k}"]`);
    await expect(stat('STR').locator('.cs-r')).toHaveText('12');
    await expect(stat('STR').locator('.cs-x5')).toHaveText('60');
    await expect(stat('POW')).toContainText('幸運');
    await expect(stat('POW').locator('.cs-x5')).toHaveText('70');
    await expect(stat('EDU').locator('.cs-r')).toHaveText('17');
    await expect(page1(page).locator('.cs-hp .cs-mini')).toHaveText('14');
    await expect(page1(page).locator('.cs-mp .cs-mini')).toHaveText('14');
    await expect(page1(page).locator('.cs-san .cs-mini').first()).toHaveText('70');
    await expect(page1(page).locator('.cs-combat .cs-oval')).toHaveText(['+1D4']);
    await expect(page1(page).locator('.cs-combat .cs-v1')).toHaveText('22');
    await expect(page1(page).locator('.cs-sk')).toHaveCount(72);
    await expect(page1(page).locator('.cs-sk').first()).toContainText('拳擊（50%）');
    await expect(page1(page).locator('.cs-wrow[data-weapon="0"] .cs-wc').nth(1)).toHaveText('50');
    /* 戰鬥分頁沒有體格 */
    await tab(page, '戰鬥');
    await expect(field(page, '體格')).toHaveCount(0);
    await expect(page.getByTestId('combat-dodge')).toHaveText('22');
    /* CCFOLIA */
    let json = await copied(page);
    expect(json.data.status.map((s: { label: string }) => s.label)).toEqual(['HP', 'MP', 'SAN']);
    expect(json.data.params.find((p: { label: string }) => p.label === 'EDU').value).toBe('17');
    expect(json.data.commands.split('\n').slice(0, 4)).toEqual([
      'CC<={SAN} 理智檢定',
      'CC<=80 靈感',
      'CC<=70 幸運',
      'CC<=85 知識',
    ]);
    await page.getByRole('radio', { name: 'CCB' }).click();
    json = await copied(page);
    expect(json.data.commands).toContain('CCB<=50 拳擊');
    /* 技能填過 → 換回 7 版要確認；取消不變 */
    await tab(page, '技能');
    await field(page, '職業（偵查）').fill('40');
    await field(page, '職業（偵查）').press('Tab');
    await tab(page, '基本資料');
    await page.getByRole('radio', { name: '7 版' }).click();
    const dialog = page.getByRole('alertdialog', { name: '改成7 版的角色卡？' });
    await expect(dialog).toBeVisible();
    await btn(dialog, '取消').click();
    await expect(page1(page).locator('.cs-sk')).toHaveCount(72);
    await page.getByRole('radio', { name: '7 版' }).click();
    await btn(page.getByRole('alertdialog'), '改版本').click();
    await expect(page1(page).locator('.cs-sk')).toHaveCount(60);
    await expect(page1(page).locator('[data-stat="EDU"] .cs-r')).toHaveText('17');
    /* 復原回到 6 版 */
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('Control+z');
    await expect(page1(page).locator('.cs-sk')).toHaveCount(72);
    /* 新增的角色卡跟著目前的版本 */
    await btn(page, '新增角色卡').click();
    await expect(page1(page).locator('.cs-title')).toContainText('6 版');
    expect(errors).toEqual([]);
  });

  test('成長紀錄：新增、套用到角色卡、取消套用', async ({ page }) => {
    const errors = await open(page);
    await tab(page, '屬性與狀態');
    await field(page, 'POW 意志').fill('60');
    await tab(page, '技能');
    await btn(page, '新增紀錄').click();
    await field(page, '劇本名稱（劇本名稱未填）').fill('幽靈船');
    await page.getByRole('combobox', { name: '對象（第 1 項）' }).click();
    await page.getByRole('option', { name: '偵查' }).click();
    /* 空白時按 ↑ 從 0 開始 */
    await field(page, '增減（第 1 項）').press('ArrowUp');
    await expect(field(page, '增減（第 1 項）')).toHaveValue('1');
    await field(page, '增減（第 1 項）').fill('5');
    await btn(page, '新增一項').click();
    await page.getByRole('combobox', { name: '對象（第 2 項）' }).click();
    await page.getByRole('option', { name: '理智（目前）' }).click();
    await field(page, '增減（第 2 項）').fill('-3');
    await field(page, '增減（第 2 項）').press('Tab');
    const spot = page1(page).locator('.cs-sk').nth(53);
    await expect(spot).toContainText('偵查');
    await expect(spot.locator('.cs-r')).toHaveText('25');
    await btn(page, '套用到角色卡').click();
    await expect(page.getByText('已套用到角色卡').first()).toBeVisible();
    await expect(spot.locator('.cs-r')).toHaveText('30');
    await expect(page1(page).locator('.cs-san .cs-now')).toHaveText('57');
    await expect(page.getByRole('list', { name: '成長紀錄' })).toContainText(
      '已套用・偵查 +5、理智（目前） −3',
    );
    await expect(field(page, '增減（第 1 項）')).toBeDisabled();
    await btn(page, '取消套用').click();
    await expect(spot.locator('.cs-r')).toHaveText('25');
    await expect(page1(page).locator('.cs-san .cs-now')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('一把武器好幾個傷害式：紙面以「／」接在後面、聊天面板多一行', async ({ page }) => {
    const errors = await open(page);
    await tab(page, '戰鬥');
    await btn(page, '新增武器').click();
    await field(page, '武器名稱（未命名的武器）').fill('霰彈槍');
    await field(page, '傷害（霰彈槍）').fill('4D6');
    await btn(page, '新增傷害式（霰彈槍）').click();
    await field(page, '傷害式 2 的名稱（霰彈槍）').fill('中距離');
    await field(page, '傷害式 2（霰彈槍）').fill('2D6');
    await btn(page, '新增傷害式（霰彈槍）').click();
    await field(page, '傷害式 3（霰彈槍）').fill('1D6');
    await expect(page1(page).locator('.cs-wrow[data-weapon="1"]')).toContainText('4D6／2D6／1D6');
    const json = await copied(page);
    const lines = json.data.commands.split('\n');
    const i = lines.indexOf('4D6 霰彈槍（傷害）');
    expect(lines.slice(i, i + 3)).toEqual([
      '4D6 霰彈槍（傷害）',
      '2D6 霰彈槍（中距離）（傷害）',
      '1D6 霰彈槍（3）（傷害）',
    ]);
    await btn(page, '刪除傷害式 3（霰彈槍）').click();
    await expect(page1(page).locator('.cs-wrow[data-weapon="1"]')).toContainText('4D6／2D6');
    expect(errors).toEqual([]);
  });

  test('PNG 嵌入角色資料 → 讀入那張圖；沒有資料的圖、CCFOLIA 的角色資料（貼上）', async ({
    page,
  }) => {
    const errors = await open(page);
    await field(page, '姓名').fill('林子安');
    await page.getByRole('radio', { name: '6 版' }).click();
    await fillStats6(page);
    /* 不開時的 PNG 沒有資料 */
    const [plain] = await Promise.all([
      page.waitForEvent('download'),
      btn(page, '匯出 PNG').click(),
    ]);
    const plainPath = (await plain.path()) as string;
    await page.getByRole('switch', { name: 'PNG 嵌入角色資料' }).click();
    const [dl] = await Promise.all([page.waitForEvent('download'), btn(page, '匯出 PNG').click()]);
    const pngPath = (await dl.path()) as string;
    expect(readFileSync(pngPath).includes(Buffer.from('trpg-toolkit'))).toBe(true);
    expect(readFileSync(plainPath).includes(Buffer.from('trpg-toolkit'))).toBe(false);
    /* 讀入 */
    const importBtn = page.getByRole('button', {
      name: '讀入角色卡（PNG 或 CCFOLIA 的角色 JSON）',
    });
    await importBtn.click();
    const dialog = page.getByRole('dialog', { name: '讀入角色卡' });
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      btn(dialog, '選擇檔案').click(),
    ]);
    await chooser.setFiles(pngPath);
    await expect(page.getByText('已讀入「林子安」').first()).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(sheets(page)).toHaveCount(2);
    await expect(page1(page).locator('.cs-title')).toContainText('6 版');
    await expect(page1(page).locator('[data-stat="EDU"] .cs-r')).toHaveText('17');
    /* 沒有資料的圖 */
    await importBtn.click();
    const [c2] = await Promise.all([
      page.waitForEvent('filechooser'),
      btn(dialog, '選擇檔案').click(),
    ]);
    await c2.setFiles(plainPath);
    await expect(page.getByText('這張圖片裡沒有角色卡的資料').first()).toBeVisible();
    /* 對話框留著，可以改貼 CCFOLIA 的角色資料 */
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheets(page)).toHaveCount(2);
    /* CCFOLIA 的角色資料（貼上）：讀回來輸出一樣 */
    const json = await copied(page);
    await importBtn.click();
    await field(dialog, '貼上 CCFOLIA 的角色資料或聊天面板').fill(JSON.stringify(json));
    await btn(dialog, '讀入貼上的內容').click();
    await expect(page.getByText('已讀入「林子安」（6 版）').first()).toBeVisible();
    await expect(sheets(page)).toHaveCount(3);
    expect(await copied(page)).toEqual(json);
    /* 試算表公式拼出來的壞 JSON：修補後讀入，通知講修了什麼 */
    await importBtn.click();
    await field(dialog, '貼上 CCFOLIA 的角色資料或聊天面板').fill(
      JSON.stringify(json)
        .replace('\\n', '\n')
        .replace('"林子安"', '"林子午"')
        .replace(/\}$/, ',}'),
    );
    await btn(dialog, '讀入貼上的內容').click();
    await expect(page.getByText('已讀入「林子午」（6 版）').first()).toBeVisible();
    await expect(
      page.getByText('修補後讀入：文字裡直接的換行或 Tab、多的逗號。請核對內容。').first(),
    ).toBeVisible();
    await expect(sheets(page)).toHaveCount(4);
    /* 名字是一長串英數字：320 寬時通知在畫面裡折行，右邊不會切掉 */
    const long = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghij';
    await importBtn.click();
    await field(dialog, '貼上 CCFOLIA 的角色資料或聊天面板').fill(
      JSON.stringify(json).replace('"林子安"', `"${long}"`),
    );
    await page.setViewportSize({ width: 320, height: 800 });
    await btn(dialog, '讀入貼上的內容').click();
    const title = page.getByText(`已讀入「${long}」`).first();
    await expect(title).toBeVisible();
    const box = await title.evaluate(async (e) => {
      const li = e.closest('li') as HTMLElement;
      /* 等滑進來的動畫結束再量，不然量到的是還在畫面外的位置 */
      await Promise.all(li.getAnimations().map((a) => a.finished));
      const range = document.createRange();
      range.selectNodeContents(e);
      return { text: range.getBoundingClientRect().right, inner: li.clientWidth - li.scrollWidth };
    });
    expect(box.text).toBeLessThanOrEqual(320 - 16);
    expect(box.inner).toBeGreaterThanOrEqual(0);
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(sheets(page)).toHaveCount(5);
    /* 看不懂的內容 */
    await importBtn.click();
    await field(dialog, '貼上 CCFOLIA 的角色資料或聊天面板').fill('隨便寫的');
    await btn(dialog, '讀入貼上的內容').click();
    await expect(
      page.getByText('這不是角色卡的 PNG，也不是 CCFOLIA 的角色資料。').first(),
    ).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('分享連結：產生連結，打開連結加到角色卡清單', async ({ page, context }) => {
    const errors = await open(page);
    await field(page, '姓名').fill('林子安');
    await btn(page, '分享連結…').click();
    const dialog = page.getByTestId('share-dialog');
    const link = dialog.getByRole('textbox', { name: '連結' });
    await expect(link).toHaveValue(/#c=/);
    const url = await link.inputValue();
    /* Esc 關掉後焦點回到「分享連結…」 */
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(btn(page, '分享連結…')).toBeFocused();
    const other = await context.newPage();
    const e2: string[] = [];
    other.on('pageerror', (e) => e2.push(e.message));
    await other.goto(url);
    await expect(other.getByTestId('share-notice')).toContainText(
      '這個連結裡有一張角色卡「林子安」',
    );
    await btn(other, '加到角色卡清單').click();
    await expect(other.getByTestId('share-notice')).toHaveCount(0);
    /* 同一個瀏覽器：原本那一張＋加入的一張（加入的那張是目前的角色卡） */
    await expect(sheets(other)).toHaveCount(2);
    await expect(other.getByTestId('sheet-paper')).toContainText('林子安');
    expect(new globalThis.URL(other.url()).hash).toBe('');
    await other.reload();
    await expect(other.getByTestId('share-notice')).toHaveCount(0);
    await expect(sheets(other)).toHaveCount(2);
    expect(e2).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test.describe('窄畫面', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('390／360／320 × 深色／淺色：6 版的每個分頁、成長紀錄、其他傷害式、讀入對話框沒有橫向捲動', async ({
    page,
  }) => {
    const errors = await open(page);
    await page.getByRole('radio', { name: '6 版' }).click();
    await tab(page, '技能');
    await btn(page, '新增紀錄').click();
    await tab(page, '戰鬥');
    await btn(page, '新增傷害式（徒手）').click();
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    for (const theme of ['深色', '淺色'])
      for (const width of [390, 360, 320]) {
        if (theme === '淺色' && width === 390)
          await page.getByRole('button', { name: '切換成淺色' }).click();
        await page.setViewportSize({ width, height: 844 });
        for (const t of ['基本資料', '屬性與狀態', '技能', '戰鬥', '背景與物品']) {
          await tab(page, t);
          expect(await overflow(), `${theme} ${width} ${t}`).toBe(0);
        }
        /* 能力值表的欄位沒有被擠出畫面 */
        await tab(page, '屬性與狀態');
        const box = await page.getByLabel('STR 其他', { exact: true }).boundingBox();
        expect((box?.x ?? 0) + (box?.width ?? 0), `${width}`).toBeLessThanOrEqual(width);
        const importBtn = page.getByRole('button', {
          name: '讀入角色卡（PNG 或 CCFOLIA 的角色 JSON）',
        });
        await importBtn.click();
        await expect(page.getByRole('dialog', { name: '讀入角色卡' })).toBeVisible();
        expect(await overflow(), `${width} 讀入`).toBe(0);
        await page.keyboard.press('Escape');
      }
    expect(errors).toEqual([]);
  });
});

test.describe('寬畫面的固定欄', () => {
  for (const [width, height] of [
    [1280, 900],
    [1920, 1080],
  ])
    test(`${width}×${height}：7 版、6 版的輸出區都不用捲（D40）`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const errors = await open(page);
      const measure = () =>
        page.evaluate(() => {
          const pane = document.querySelector('[class*="sticky-pane"]') as HTMLElement;
          const out = document.querySelector('section[aria-label="輸出"]') as HTMLElement;
          return {
            scroll: pane.scrollHeight - pane.clientHeight,
            bottom: out.getBoundingClientRect().bottom,
            preview: (
              document.querySelector('[aria-label="角色卡預覽"]') as HTMLElement
            ).getBoundingClientRect().height,
          };
        });
      for (const ed of ['7 版', '6 版']) {
        await page.getByRole('radio', { name: ed }).click();
        const m = await measure();
        expect(m.scroll, ed).toBe(0);
        expect(m.bottom, ed).toBeLessThanOrEqual(height);
        expect(m.preview, ed).toBeGreaterThanOrEqual(320);
      }
      expect(errors).toEqual([]);
    });
});
