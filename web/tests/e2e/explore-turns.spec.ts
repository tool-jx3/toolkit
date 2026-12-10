/**
 * 探索回合與隨機遭遇（建置產物 next/explore-turns/）的端對端測試：
 * - 開頁沒有錯誤、頁尾只有靈感來源、群組分頁；
 * - 空白鍵推進（輸入欄裡不作用、按住不連發）、命中時的遭遇卡、鎖住、處理完畢、復原／重做、撤回、重新整理後還原；
 * - 檢定的設定（換骰子時門檻跟著換、BCDice 的寫法、每 N 回合）、範例情境；
 * - 計時器：真實時間（關頁再開照樣算、離開期間結束的通知）、遊戲時間（跟著回合倒數、撤回時退回）；
 * - 遭遇表：編輯、檢查、讀入 CSV／JSON（原作的格式、壞檔、超過上限）、匯出 CSV／JSON；
 * - 5e 的 XP；送到先攻與戰鬥追蹤；
 * - 390／360／320 寬沒有橫向捲動；1280／390 視覺基準。
 *
 * 擲骰用 `window.__cocRandom` 注入：`queue(page, [面, 骰子面數], …)` 依序給，用完之後一律給 0.999（d100 擲出 100，不命中）。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const URL = `/${outputDir(getTool('explore-turns') ?? { id: 'explore-turns', status: 'next' })}/`;
const KEY = 'trpg-toolkit:explore-turns';

async function routeFonts(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
}

async function open(page: Page, url = URL) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.addInitScript(() => {
    const w = window as unknown as { __rq: number[]; __cocRandom: () => number };
    w.__rq = [];
    w.__cocRandom = () => (w.__rq.length ? (w.__rq.shift() as number) : 0.999);
  });
  await routeFonts(page);
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1, name: '探索回合與隨機遭遇' })).toBeVisible();
  return errors;
}

/** 依序擲出這些面：[面, 骰子的面數] */
async function queue(page: Page, ...faces: [number, number][]) {
  await page.evaluate((list) => {
    const w = window as unknown as { __rq: number[] };
    for (const [f, s] of list) w.__rq.push((f - 0.5) / s);
  }, faces);
}

const turn = (page: Page) => page.getByTestId('turn');
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const toastText = (page: Page, text: string) =>
  page.getByRole('region', { name: /通知/ }).getByText(text).first();

/** 等自動儲存寫好（回合數） */
async function saved(page: Page, t: number) {
  await page.waitForFunction(
    ([key, n]) => {
      const raw = localStorage.getItem(key as string);
      return !!raw && JSON.parse(raw).state.data.turn === n;
    },
    [KEY, t] as const,
  );
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

test.describe('1280 寬', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

  test('開頁：沒有錯誤、頁尾只有靈感來源、群組分頁、還沒開始', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('footer')).toHaveText('靈感來源：Sectr99/DungeonTracker');
    await expect(page.locator('footer a')).toHaveAttribute(
      'href',
      'https://github.com/Sectr99/DungeonTracker',
    );
    await expect(page.getByRole('link', { name: '先攻與戰鬥追蹤' })).toBeVisible();
    await expect(turn(page)).toHaveText('0');
    await expect(page.getByTestId('clock')).toHaveText('第 1 天 08:00');
    await expect(page.getByTestId('quiet')).toContainText('開始探索');
    await expect(page.getByTestId('check-summary')).toContainText('1D100<=35');
    await expect(page.getByTestId('timer')).toHaveAttribute('data-name', '火把');
    expect(errors).toEqual([]);
  });

  test('存檔的 tables 不是陣列：用範例的表（驗證 L2）；範例數值的提示', async ({ page }) => {
    const errors = await open(page);
    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          state: {
            data: {
              turn: 'x',
              tables: 'no',
              party: [],
              settings: { checkDice: '1D20', target: 7 },
            },
          },
          version: 1,
        }),
      );
    }, KEY);
    await page.reload();
    await expect(turn(page)).toHaveText('0');
    await expect(page.getByTestId('active-table')).toContainText('地城（淺層）');
    await expect(page.getByTestId('check-summary')).toContainText('1D20<=7');
    await page.getByRole('tab', { name: '遭遇表' }).click();
    await expect(page.getByTestId('table-item')).toHaveCount(5);
    await expect(page.getByTestId('examples-note')).toHaveText(
      '範例的 CR、HP、AC 只是示範用的估計，不是官方數值。',
    );
    expect(errors).toEqual([]);
  });

  test('空白鍵推進、遭遇卡與鎖住、處理完畢、復原／重做、撤回、重新整理後還原', async ({ page }) => {
    const errors = await open(page);
    await page.keyboard.press('Space');
    await expect(turn(page)).toHaveText('1');
    await expect(page.getByTestId('elapsed')).toHaveText('經過 10 分');
    await expect(page.getByTestId('quiet')).toContainText('平安無事');
    await expect(page.getByTestId('quiet')).toContainText('1D100 擲出 100');

    /* 命中：1D100＝12、地城 1D12＝3（苔光鼠 2D4＝2＋3） */
    await queue(page, [12, 100], [3, 12], [2, 4], [3, 4]);
    await page.keyboard.press('Space');
    const card = page.getByTestId('encounter');
    await expect(card).toHaveAttribute('data-name', '苔光鼠');
    await expect(page.getByTestId('enc-count')).toHaveText('5（2D4）');
    await expect(page.getByTestId('table-roll')).toHaveText('地城（淺層）・1D12＝3');
    await expect(page.locator('[data-testid="track"] li[data-enc]')).toHaveCount(1);

    /* 鎖住：空白鍵、按鈕都不能推進 */
    await page.keyboard.press('Space');
    await expect(turn(page)).toHaveText('2');
    await expect(page.getByTestId('advance')).toBeDisabled();
    await expect(page.getByTestId('locked')).toBeVisible();

    /* 輸入欄裡的空白鍵不推進 */
    await page.getByRole('tab', { name: '遭遇表' }).click();
    await btn(page, '處理完畢').click();
    await expect(page.getByTestId('quiet')).toContainText('「苔光鼠」處理完畢');
    await page.getByRole('tab', { name: '回合與檢定' }).click();
    await page.getByRole('spinbutton', { name: '門檻' }).focus();
    await page.keyboard.press('Space');
    await expect(turn(page)).toHaveText('2');
    await page.locator('body').click({ position: { x: 5, y: 5 } });

    /* 復原：回到處理中；再一次：回到第 1 回合；重做 */
    await page.keyboard.press('Control+z');
    await expect(card).toBeVisible();
    await page.keyboard.press('Control+z');
    await expect(turn(page)).toHaveText('1');
    await page.keyboard.press('Control+Shift+z');
    await expect(turn(page)).toHaveText('2');
    await expect(card).toHaveAttribute('data-name', '苔光鼠');

    /* 重新整理：回合、紀錄、處理中的遭遇都在 */
    await saved(page, 2);
    await page.reload();
    await expect(turn(page)).toHaveText('2');
    await expect(page.getByTestId('encounter')).toHaveAttribute('data-name', '苔光鼠');
    await expect(page.getByTestId('log-entry')).toHaveCount(2);

    /* 撤回最後一筆：第 1 回合、沒有處理中的遭遇 */
    await page.getByTestId('undo-last').click();
    await expect(turn(page)).toHaveText('1');
    await expect(page.getByTestId('encounter')).toHaveCount(0);
    await expect(page.getByTestId('log-entry')).toHaveCount(1);
    await expect(page.getByTestId('advance')).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test('按住空白鍵不連發；關掉鎖住時推進就當作結束；只檢定不推進時間；新的探索', async ({
    page,
  }) => {
    const errors = await open(page);
    await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    await expect(turn(page)).toHaveText('1');

    await page.getByRole('switch', { name: '遭遇處理完畢之前，鎖住下一回合' }).click();
    await queue(page, [1, 100], [1, 12]);
    await page.getByTestId('advance').click();
    await expect(page.getByTestId('encounter')).toHaveAttribute('data-name', '落石');
    await page.getByTestId('advance').click();
    await expect(turn(page)).toHaveText('3');
    await expect(page.getByTestId('quiet')).toContainText('平安無事');
    await expect(page.getByTestId('log-entry').nth(1)).toContainText('沒處理完');

    await queue(page, [20, 100], [9, 12]);
    await btn(page, '只檢定').click();
    await expect(page.getByTestId('encounter')).toHaveAttribute('data-name', '地底商人');
    await expect(turn(page)).toHaveText('3');
    await expect(page.getByTestId('elapsed')).toHaveText('經過 30 分');

    await btn(page, '新的探索').click();
    await page.getByRole('alertdialog').getByRole('button', { name: '開始新的探索' }).click();
    await expect(turn(page)).toHaveText('0');
    await expect(page.getByTestId('log-entry')).toHaveCount(0);
    await page.keyboard.press('Control+z');
    await expect(turn(page)).toHaveText('3');
    expect(errors).toEqual([]);
  });

  test('檢定的設定：換骰子時門檻跟著換、BCDice 的寫法、每 N 回合；範例情境', async ({ page }) => {
    const errors = await open(page);
    const target = page.getByRole('spinbutton', { name: '門檻' });
    await page.getByRole('radio', { name: '1D20', exact: true }).click();
    await expect(target).toHaveValue('7');
    await expect(page.getByTestId('chance')).toContainText('每次檢定 35%');
    await page.getByRole('radio', { name: '自訂' }).click();
    const custom = page.getByTestId('check-custom');
    await custom.fill('１Ｄ６＜＝２');
    await custom.press('Enter');
    await expect(page.getByTestId('check-summary')).toContainText('1D6<=2');
    await expect(target).toHaveValue('2');
    await custom.fill('2D6>9');
    await custom.press('Enter');
    await expect(page.getByTestId('check-summary')).toContainText('2D6>=10');
    await expect(page.getByTestId('chance')).toContainText('16.7%');
    await custom.fill('骰子');
    await custom.press('Enter');
    await expect(page.getByText('看不懂這個算式')).toBeVisible();

    await page.getByRole('spinbutton', { name: '每幾回合檢定一次' }).fill('2');
    await page.getByRole('spinbutton', { name: '每幾回合檢定一次' }).press('Enter');
    await expect(page.getByTestId('check-summary')).toContainText(
      '每 2 回合檢定（下次：第 2 回合）',
    );
    await page.getByTestId('advance').click();
    await expect(page.getByTestId('quiet')).toContainText('這回合不檢定');

    /* 範例情境：荒野旅行 */
    await page.getByRole('combobox', { name: '情境' }).click();
    await page.getByRole('option', { name: /荒野旅行/ }).click();
    await btn(page, '套用').click();
    await expect(page.getByTestId('check-summary')).toContainText('1D6<=1');
    await expect(page.getByTestId('active-table')).toContainText('荒野（森林與丘陵）');
    await expect(page.getByRole('spinbutton', { name: '回合長度' })).toHaveValue('4');
    await expect(page.getByTestId('track-label')).toContainText('6 回合一段（1 天）');
    expect(errors).toEqual([]);
  });

  test('計時器：真實時間關頁再開照樣算、離開期間結束的通知；遊戲時間跟著回合倒數', async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const t0 = new Date('2026-12-10T10:00:00+08:00').getTime();
    const p1 = await context.newPage();
    await p1.clock.install({ time: t0 });
    const errors = await open(p1);
    await page1Start(p1);
    await p1.close();

    /* 30 分鐘後再開：剩 30:00 */
    const p2 = await context.newPage();
    await p2.clock.install({ time: t0 + 30 * 60_000 + 500 });
    errors.push(...(await open(p2)));
    await expect(p2.getByTestId('timer-left')).toHaveText('30:00');
    await expect(p2.getByTestId('timer')).toHaveAttribute('data-status', 'running');
    await p2.close();

    /* 2 小時後：離開的時候結束了 */
    const p3 = await context.newPage();
    await p3.clock.install({ time: t0 + 2 * 3600_000 });
    errors.push(...(await open(p3)));
    await expect(toastText(p3, '離開的時候，「火把」結束了')).toBeVisible();
    await expect(p3.getByTestId('timer')).toHaveAttribute('data-status', 'ended');
    await expect(p3.getByTestId('timer-left')).toHaveText('已結束');

    /* 遊戲時間：法術 10 分，推進一回合就結束 */
    await btn(p3, '新增計時器').click();
    const dlg = p3.getByRole('dialog', { name: '新增計時器' });
    await dlg.getByRole('button', { name: '法術 10 分（遊戲時間）' }).click();
    await dlg.getByRole('button', { name: '加入並開始' }).click();
    const spell = p3.locator('[data-testid="timer"][data-name="法術"]');
    await expect(spell.getByTestId('timer-left')).toHaveText('還有 10 分（約 1 回合）');
    await p3.getByTestId('advance').click();
    await expect(toastText(p3, '「法術」結束了')).toBeVisible();
    await expect(spell).toHaveAttribute('data-status', 'ended');
    await expect(p3.getByTestId('log-entry').first()).toContainText('「法術」結束');
    await p3.getByTestId('undo-last').click();
    await expect(spell.getByTestId('timer-left')).toHaveText('還有 10 分（約 1 回合）');

    /* 開著的時候到時間：通知一次、記成結束 */
    const torch = p3.locator('[data-testid="timer"][data-name="火把"]');
    await p3.getByRole('button', { name: '重新開始：火把' }).click();
    await expect(torch).toHaveAttribute('data-status', 'running');
    await p3.clock.fastForward('01:00:02');
    await expect(toastText(p3, '「火把」結束了')).toBeVisible();
    await expect(torch).toHaveAttribute('data-status', 'ended');
    expect(errors).toEqual([]);
    await context.close();

    async function page1Start(p: Page) {
      await p.getByRole('button', { name: '開始：火把' }).click();
      await expect(p.getByTestId('timer')).toHaveAttribute('data-status', 'running');
      await p.waitForFunction((key) => {
        const raw = localStorage.getItem(key);
        return !!raw && JSON.parse(raw).state.data.timers[0].endsAt !== null;
      }, KEY);
    }
  });

  test('遭遇表：編輯一列、檢查、新增表；讀入原作的 CSV、壞檔與超過上限；匯出 CSV／JSON', async ({
    page,
  }) => {
    const errors = await open(page);
    await page.getByRole('tab', { name: '遭遇表' }).click();
    await page.getByRole('button', { name: '編輯：都市夜晚' }).click();
    const ed = page.getByTestId('table-editor');
    await expect(ed.getByTestId('row-editor')).toHaveCount(10);
    await expect(ed.getByText('沒有問題。')).toBeVisible();
    await ed.getByRole('textbox', { name: '第 10 列「熟面孔」：骰值' }).fill('11');
    await ed.getByRole('textbox', { name: '第 10 列「熟面孔」：骰值' }).blur();
    await expect(ed.getByText('骰值 10 沒有對到任何一列')).toBeVisible();
    await expect(ed.getByText('第 10 列的骰值超出骰子擲得出來的範圍')).toBeVisible();
    await page.keyboard.press('Control+z');
    await expect(ed.getByText('沒有問題。')).toBeVisible();
    await btn(page, '完成').click();

    /* 新增表：1D6 的六列空白，開編輯 */
    await btn(page, '新增遭遇表').click();
    await expect(page.getByTestId('table-editor').getByTestId('row-editor')).toHaveCount(6);
    await expect(page.getByTestId('table-editor').getByText('第 1-6 列沒有名稱')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('table-item')).toHaveCount(6);

    /* 讀入原作的 CSV（加成新的表） */
    const input = page.locator('input[type="file"]');
    const csv = [
      'roll,name,cr,count,desc',
      '1,"Giant Rats","CR 1/8","2d4","Squealing in the walls"',
      '2,"Ghoul","CR 1","1","A hunched figure"',
    ].join('\n');
    await input.setInputFiles({
      name: 'tier1.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv),
    });
    await page.getByRole('alertdialog').getByRole('button', { name: '加成新的表' }).click();
    await expect(toastText(page, '已讀入「tier1」（2 列）')).toBeVisible();
    await expect(page.locator('[data-testid="table-item"][data-active]')).toHaveAttribute(
      'data-name',
      'tier1',
    );
    await expect(page.getByTestId('active-table')).toContainText('tier1');

    /* 壞檔 */
    await input.setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ nope'),
    });
    await expect(toastText(page, '這不是 JSON 檔（格式錯誤）。')).toBeVisible();
    const many = ['roll,name', ...Array.from({ length: 101 }, (_, i) => `${i + 1},x${i}`)].join(
      '\n',
    );
    await input.setInputFiles({
      name: 'many.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(many),
    });
    await expect(toastText(page, '這張表有 101 列，上限是 100 列。')).toBeVisible();
    await input.setInputFiles({
      name: 'big.csv',
      mimeType: 'text/csv',
      buffer: Buffer.alloc(1_000_001, 0x41),
    });
    await expect(toastText(page, '檔案超過 1 MB。')).toBeVisible();

    /* 匯出目前的表 */
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      btn(page, '匯出 CSV（範本）').click(),
    ]);
    expect(dl.suggestedFilename()).toBe('遭遇表_tier1.csv');
    const text = readFileSync((await dl.path()) as string, 'utf8');
    expect(text.split('\r\n').slice(0, 3)).toEqual([
      '﻿roll,name,cr,count,desc,detail,hp,ac',
      '1,Giant Rats,1/8,2d4,Squealing in the walls,,,',
      '2,Ghoul,1,1,A hunched figure,,,',
    ]);
    const [dj] = await Promise.all([page.waitForEvent('download'), btn(page, '匯出 JSON').click()]);
    const o = JSON.parse(readFileSync((await dj.path()) as string, 'utf8'));
    expect(o).toMatchObject({
      format: 'trpg-toolkit:encounter-table',
      name: 'tier1',
      dice: '1D4',
    });
    expect(o.rows).toHaveLength(2);
    expect(errors).toEqual([]);
  });

  test('5e 的 XP：擊敗並分配、升級的通知；送到先攻與戰鬥追蹤', async ({ page, context }) => {
    const errors = await open(page);
    await page.getByRole('tab', { name: '5e 的 XP' }).click();
    await page.getByRole('switch', { name: '5e 的 XP 分配' }).click();
    await page.getByRole('button', { name: '角色 1升一級' }).click();
    await page.getByRole('button', { name: '角色 1降一級' }).click();
    /* 骨窩蜘蛛 CR 1/2 × 2 ＝ 200 XP，4 人各 50 */
    await queue(page, [1, 100], [6, 12], [2, 2]);
    await page.getByTestId('advance').click();
    await expect(page.getByTestId('encounter')).toContainText('1/2（100 XP × 2 ＝ 200 XP）');
    await expect(page.getByTestId('difficulty')).toContainText('XP 總和 200：低難度');

    const [ct] = await Promise.all([
      context.waitForEvent('page'),
      btn(page, '送到先攻與戰鬥追蹤').click(),
    ]);
    await routeFonts(ct);
    await expect(ct.getByText('已加入「探索回合與隨機遭遇」的 2 位').first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(ct.locator('[data-testid="combatant"]')).toHaveCount(2);
    await expect(ct.getByLabel('骨窩蜘蛛 A的 AC')).toHaveValue('13');
    await expect(ct.getByLabel('骨窩蜘蛛 B的 HP 上限')).toHaveValue('18');
    await expect(ct.getByLabel('骨窩蜘蛛 A的備註（只有 GM 看得到）')).toHaveValue(
      'CR 1/2｜用獸骨搭窩的大蜘蛛，網上掛著前人遺落的鑰匙串。',
    );
    await ct.close();
    await expect(toastText(page, '已送出 2 隻到先攻與戰鬥追蹤')).toBeVisible();

    await btn(page, '擊敗並分配 XP').click();
    await expect(toastText(page, '每人得到 50 XP')).toBeVisible();
    await expect(page.getByTestId('player').first()).toHaveAttribute('data-xp', '50');
    await expect(page.getByTestId('xp-summary')).toContainText('200');
    await expect(page.getByTestId('quiet')).toContainText('擊敗了「骨窩蜘蛛」，每人 +50 XP');

    /* 再一隻：石像 CR 2 ＝ 450，每人 112 → 162；還不到 300 */
    await queue(page, [1, 100], [11, 12]);
    await page.getByTestId('advance').click();
    await btn(page, '擊敗並分配 XP').click();
    await expect(page.getByTestId('player').first()).toHaveAttribute('data-xp', '162');
    /* 第三隻：再 112 → 274；第四隻 → 386，升 2 級 */
    for (let i = 0; i < 2; i++) {
      await queue(page, [1, 100], [11, 12]);
      await page.getByTestId('advance').click();
      await btn(page, '擊敗並分配 XP').click();
    }
    await expect(toastText(page, '角色 1 升到 2 級！')).toBeVisible();
    await expect(page.getByTestId('player').first()).toHaveAttribute('data-level', '2');
    await page.getByTestId('undo-last').click();
    await expect(page.getByTestId('player').first()).toHaveAttribute('data-level', '1');
    await expect(page.getByTestId('player').first()).toHaveAttribute('data-xp', '274');

    await btn(page, '關於規則內容').click();
    await expect(page.getByTestId('about-rules')).toContainText(
      'This work includes material from the System Reference Document 5.2.1',
    );
    expect(errors).toEqual([]);
  });

  test('專案檔：存了再開逐欄相同、全部重來；遭遇表一覽標出抽到的列；Ctrl＋S', async ({ page }) => {
    const errors = await open(page);
    await queue(page, [12, 100], [6, 12], [2, 2]);
    await page.keyboard.press('Space');
    /* summary 上的空白鍵是開合，不是推進 */
    await page.getByTestId('table-view').locator('summary').focus();
    await page.keyboard.press('Space');
    await expect(page.getByTestId('table-view')).toHaveAttribute('open', '');
    await expect(turn(page)).toHaveText('1');
    const hit = page.getByTestId('table-view').locator('tr[data-hit]');
    await expect(hit).toHaveCount(1);
    await expect(hit).toContainText('骨窩蜘蛛');
    await saved(page, 1);
    const before = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) as string).state.data,
      KEY,
    );

    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.keyboard.press('Control+s'),
    ]);
    expect(dl.suggestedFilename()).toMatch(/^探索回合與隨機遭遇_\d{8}\.json$/);
    const path = (await dl.path()) as string;
    const file = JSON.parse(readFileSync(path, 'utf8'));
    expect(file).toMatchObject({
      format: 'trpg-toolkit-project',
      tool: 'explore-turns',
      version: 1,
    });
    expect(file.data).toEqual(before);

    await btn(page, '專案').click();
    await page.getByRole('menuitem', { name: /全部重來/ }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
    await expect(turn(page)).toHaveText('0');
    await btn(page, '專案').click();
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
    ]);
    await chooser.setFiles(path);
    await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
    await expect(turn(page)).toHaveText('1');
    await expect(page.getByTestId('encounter')).toHaveAttribute('data-name', '骨窩蜘蛛');
    await saved(page, 1);
    const after = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) as string).state.data,
      KEY,
    );
    expect(after).toEqual(before);
    expect(errors).toEqual([]);
  });

  test('視覺回歸：1280 寬', async ({ page }) => {
    const errors = await open(page);
    await page.keyboard.press('Space');
    await queue(page, [12, 100], [3, 12], [2, 4], [3, 4]);
    await page.keyboard.press('Space');
    await expect(page.getByTestId('encounter')).toBeVisible();
    await saved(page, 2);
    await page.reload();
    await expect(page.getByTestId('encounter')).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot('explore-turns-1280.png', {
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });
});

test.describe('擲骰的演出', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('跳動的數字約 0.65 秒後出現結果；演出中不能再推進；關掉演出時直接顯示', async ({ page }) => {
    const errors = await open(page);
    await page.keyboard.press('Space');
    await expect(page.getByTestId('rolling')).toBeVisible();
    await expect(page.getByTestId('advance')).toBeDisabled();
    await page.keyboard.press('Space');
    await expect(page.getByTestId('quiet')).toContainText('平安無事');
    await expect(turn(page)).toHaveText('1');
    await page.getByRole('switch', { name: '擲骰的演出' }).click();
    await page.getByTestId('advance').click();
    await expect(turn(page)).toHaveText('2');
    await expect(page.getByTestId('rolling')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('窄畫面', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 390, height: 844 } });

  test('390：進行的區域在上、沒有橫向捲動；視覺基準', async ({ page }) => {
    const errors = await open(page);
    await queue(page, [12, 100], [3, 12], [2, 4], [3, 4]);
    await page.keyboard.press('Space');
    await expect(page.getByTestId('encounter')).toBeVisible();
    const playTop = await page
      .getByTestId('turn-header')
      .evaluate((e) => e.getBoundingClientRect().top);
    const tabsTop = await page
      .getByRole('tab', { name: '遭遇表' })
      .evaluate((e) => e.getBoundingClientRect().top);
    expect(playTop).toBeLessThan(tabsTop);
    await noHorizontalScroll(page);
    await saved(page, 1);
    await page.reload();
    await expect(page.getByTestId('encounter')).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot('explore-turns-390.png', {
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
      fullPage: true,
    });
    expect(errors).toEqual([]);
  });

  for (const width of [360, 320]) {
    test(`${width}：三個分頁、編輯表的對話框、新增計時器都沒有橫向捲動`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      const errors = await open(page);
      await noHorizontalScroll(page);
      for (const tab of ['遭遇表', '5e 的 XP']) {
        await page.getByRole('tab', { name: tab }).click();
        await noHorizontalScroll(page);
      }
      await page.getByRole('switch', { name: '5e 的 XP 分配' }).click();
      await noHorizontalScroll(page);
      await page.getByRole('tab', { name: '遭遇表' }).click();
      await page.getByRole('button', { name: '編輯：地城（淺層）' }).click();
      const dlg = page.getByRole('dialog');
      const box = await dlg.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= width + 0.5).toBe(true);
      const rowBox = await page.getByTestId('row-editor').first().boundingBox();
      expect(rowBox && rowBox.x + rowBox.width <= width + 0.5).toBe(true);
      await page.keyboard.press('Escape');
      await btn(page, '新增計時器').click();
      const tb = await page.getByRole('dialog', { name: '新增計時器' }).boundingBox();
      expect(tb && tb.x + tb.width <= width + 0.5).toBe(true);
      expect(errors).toEqual([]);
    });
  }
});
