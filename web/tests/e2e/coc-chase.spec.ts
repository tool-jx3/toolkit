/**
 * CoC 追逐面板（建置產物 tools/coc-chase/）的端對端測試：
 * - 開頁沒有錯誤、頁尾只有靈感來源、範例的追逐；
 * - 標準規則：速度檢定（面板內擲、填入外部的骰值、直接選）、開始追逐、對抗 DEX、險境（擲骰的建議、1D3、欠下的行動）、
 *   快捷鍵 m／e（輸入欄裡不作用）、復原／重做、重新整理後還原；
 * - 載具：拿掉險境、全速前進、衝撞障礙、隨機險境；
 * - 簡易規則：花幸運、孤注一擲、失去 1D6、不移動、復原、重傷；
 * - 準備檔與隊伍名單：存檔、讀入 coc-chase-manager 的第 1、3 版、選陣營、壞檔、超過上限、比較新的版本；
 * - 卡庫：貼上 CCFOLIA 的角色資料、加入追逐、MOV 自動算；複製日誌與指令；
 * - 390／360／320 寬沒有橫向捲動，對話框不超出畫面；1280／390 視覺基準。
 *
 * 擲骰用 `window.__cocRandom` 注入：`d100s(page, 30, 5)` 依序給百分骰（先個位、再十位），`faces(page, [面, 面數])` 給一般的骰子；
 * 用完之後一律給 0.999。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const URL = `/${outputDir(getTool('coc-chase') ?? { id: 'coc-chase', status: 'next' })}/`;
const STORE_KEY = 'trpg-toolkit:coc-chase';

async function open(page: Page) {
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
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: 'CoC 追逐面板' })).toBeVisible();
  return errors;
}

/** 百分骰的結果（先個位骰、再十位骰） */
async function d100s(page: Page, ...values: number[]) {
  const list = values.flatMap((v) => {
    const ones = v % 10;
    const tens = Math.floor(v / 10) % 10;
    return [(ones + 0.5) / 10, (tens + 0.5) / 10];
  });
  await page.evaluate((l) => (window as unknown as { __rq: number[] }).__rq.push(...l), list);
}

async function faces(page: Page, ...faces: [number, number][]) {
  await page.evaluate(
    (l) => (window as unknown as { __rq: number[] }).__rq.push(...l.map(([f, s]) => (f - 0.5) / s)),
    faces,
  );
}

const btn = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const toastText = (page: Page, text: string | RegExp) =>
  page.getByRole('region', { name: /通知/ }).getByText(text).first();
const member = (page: Page, name: string) =>
  page.locator(`[data-testid="member"][data-name="${name}"]`);
const speedRow = (page: Page, name: string) =>
  page.locator(`[data-testid="speed-row"][data-name="${name}"]`);
const logLines = (page: Page) => page.getByTestId('log-line');

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

async function saved(page: Page, check: (data: Record<string, unknown>) => boolean) {
  await page.waitForFunction(
    ([key, src]) => {
      const raw = localStorage.getItem(key as string);
      if (!raw) return false;
      const fn = new Function('d', `return (${src})(d);`) as (d: unknown) => boolean;
      return fn(JSON.parse(raw).state.data);
    },
    [STORE_KEY, check.toString()] as const,
  );
}

/** 範例：全部速度檢定選「成功」後開始 */
async function launchAllSuccess(page: Page) {
  const rows = page.getByTestId('speed-row');
  const n = await rows.count();
  for (let i = 0; i < n; i += 1)
    await rows.nth(i).getByRole('radio', { name: '成功', exact: true }).click();
  await page.getByTestId('launch').click();
  await expect(page.getByTestId('round')).toHaveText('第 1 輪');
}

async function newChaseFromFiles(page: Page) {
  await page.getByRole('tab', { name: '準備檔' }).click();
  await page.getByTestId('new-chase').click();
  await page.getByRole('alertdialog').getByRole('button', { name: '新的追逐' }).click();
  await expect(page.getByText('還沒有參與者', { exact: false }).first()).toBeVisible();
}

test.describe('1280 寬', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

  test('開頁：沒有錯誤、頁尾只有靈感來源、範例的追逐', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('footer')).toHaveText('靈感來源：mkapornaky/coc-chase-manager');
    await expect(page.getByTestId('round')).toHaveText('準備中');
    await expect(page.getByTestId('spot')).toHaveCount(6);
    await expect(page.getByTestId('member')).toHaveCount(5);
    await expect(page.getByTestId('obstacle')).toHaveCount(4);
    await expect(page.getByTestId('launch')).toBeDisabled();
    await expect(page.getByText('還沒有速度檢定的結果：', { exact: false })).toBeVisible();
    await page.getByRole('tab', { name: '速查' }).click();
    await expect(page.getByTestId('rules')).toContainText('不是規則書的原文');
    await expect(page.getByTestId('rules')).toContainText('Chaosium Inc.');
    expect(errors).toEqual([]);
  });

  test('壞掉的自動存檔回到範例；全部重來的說明和結果一致', async ({ page }) => {
    await page.addInitScript((key) => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem(key, JSON.stringify({ state: { data: { members: 5 } }, version: 1 }));
      }
    }, STORE_KEY);
    const errors = await open(page);
    await expect(page.getByTestId('member')).toHaveCount(5);
    await expect(page.getByTestId('spot')).toHaveCount(6);
    /* 改一點再全部重來：說明寫卡庫變回範例的卡 */
    await page.getByRole('tab', { name: '準備檔' }).click();
    await page.getByTestId('new-chase').click();
    await page.getByRole('alertdialog').getByRole('button', { name: '新的追逐' }).click();
    await page.getByRole('tab', { name: '卡庫' }).click();
    await page
      .locator('[data-testid="card"][data-name="計程車"]')
      .getByRole('button', { name: '計程車 的選單' })
      .click();
    await page.getByRole('menuitem', { name: '複製一張' }).click();
    await expect(page.getByTestId('card')).toHaveCount(4);
    await expect(page.locator('[data-testid="card"][data-name^="計程車"]')).toHaveCount(2);
    await page
      .locator('[data-testid="card"][data-name="計程車"]')
      .getByRole('button', { name: '計程車 的選單' })
      .click();
    await page.getByRole('menuitem', { name: '刪除' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
    await expect(page.getByTestId('card')).toHaveCount(3);
    await btn(page, '專案').click();
    await page.getByRole('menuitem', { name: /全部重來/ }).click();
    await expect(page.getByRole('alertdialog')).toContainText('卡庫也變回範例的三張卡');
    await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
    await expect(page.getByTestId('member')).toHaveCount(5);
    await expect(page.getByTestId('card')).toHaveCount(3);
    expect(errors).toEqual([]);
  });

  test('標準規則：速度檢定、開始、對抗 DEX、險境、快捷鍵、復原、重新整理', async ({ page }) => {
    const errors = await open(page);
    /* 調查員：玩家在房間擲 30（填入）；NPC 甲：面板內擲 05（極限成功）；其他直接選 */
    await speedRow(page, '林雅婷')
      .getByRole('spinbutton', { name: '林雅婷：外部的骰值' })
      .fill('30');
    await btn(page, '林雅婷：填入').click();
    await speedRow(page, '陳志明').getByRole('radio', { name: '成功', exact: true }).click();
    await d100s(page, 5);
    await btn(page, '黑衣信徒 甲：面板內擲').click();
    await speedRow(page, '黑衣信徒 乙').getByRole('radio', { name: '成功', exact: true }).click();
    await speedRow(page, '巷子裡的東西').getByRole('radio', { name: '失敗', exact: true }).click();
    await expect(
      speedRow(page, '黑衣信徒 甲').getByRole('radio', { name: '極限成功' }),
    ).toHaveAttribute('data-state', 'on');
    await expect(
      logLines(page).filter({ hasText: '林雅婷：速度檢定 D100 對 60：30 困難成功（外部的骰值）' }),
    ).toHaveCount(1);
    await page.getByTestId('launch').click();
    await expect(page.getByTestId('round')).toHaveText('第 1 輪');
    /* 位置：甲 1（MOV 9）、乙與東西 0、志明 3、雅婷 5（顯示＋1）；最慢的 MOV 6 */
    await expect(member(page, '黑衣信徒 甲').getByTestId('stat-at')).toHaveText('2');
    await expect(member(page, '巷子裡的東西').getByTestId('stat-at')).toHaveText('1');
    await expect(member(page, '陳志明').getByTestId('stat-at')).toHaveText('4');
    await expect(member(page, '林雅婷').getByTestId('stat-at')).toHaveText('6');
    await expect(member(page, '黑衣信徒 甲').getByTestId('stat-actions')).toHaveText('4／4');
    await expect(member(page, '陳志明').getByTestId('stat-actions')).toHaveText('1／1');

    /* DEX 同值（甲、乙都是 55）：甲 80、乙 05 → 乙先 */
    await expect(page.getByTestId('tie')).toContainText('黑衣信徒 甲、黑衣信徒 乙');
    await d100s(page, 80, 5);
    await btn(page, '擲對抗 DEX').click();
    await expect(page.getByTestId('tie')).toHaveCount(0);
    await expect(page.getByTestId('member')).toHaveText([
      /巷子裡的東西/,
      /林雅婷/,
      /黑衣信徒 乙/,
      /黑衣信徒 甲/,
      /陳志明/,
    ]);

    /* 巷子裡的東西：翻倒的攤車（跳躍或 DEX → DEX 70）；面板內擲 25 → 通過（建議的按鈕變主要） */
    await expect(page.getByTestId('turn')).toHaveText('輪到：巷子裡的東西');
    await expect(page.getByTestId('hazard')).toContainText('前面的險境：翻倒的攤車');
    await expect(
      page.getByTestId('hazard').getByRole('spinbutton', { name: '技能值' }),
    ).toHaveValue('70');
    await d100s(page, 25);
    await page.getByTestId('hazard-roll-roll').click();
    await expect(page.getByTestId('hazard-roll-result')).toHaveText('25：困難成功 → 通過');
    await expect(page.getByTestId('pass')).toHaveAttribute('title', '照擲骰的結果');
    await page.getByTestId('pass').click();
    await expect(page.getByTestId('actions-left')).toHaveText('移動行動：剩 2／每輪 3');
    /* 擁擠的人潮（閃避・困難）：沒有閃避 → DEX 全部 70；外部的骰值 50 → 一般成功 → 失敗；1D3＝2 → 欠 1 */
    await expect(page.getByTestId('hazard')).toContainText('擁擠的人潮');
    await page.getByTestId('hazard').getByRole('spinbutton', { name: '外部的骰值' }).fill('50');
    await page.getByTestId('hazard-roll-fill').click();
    await expect(page.getByTestId('hazard-roll-result')).toHaveText('50：一般成功 → 失敗');
    await faces(page, [2, 3]);
    await page.getByTestId('fail').click();
    await expect(member(page, '巷子裡的東西').getByTestId('stat-debt')).toHaveText('1');
    await expect(member(page, '巷子裡的東西').getByTestId('stat-at')).toHaveText('3');
    await expect(
      logLines(page).filter({
        hasText: '巷子裡的東西 沒通過險境「擁擠的人潮」，失去 2 個行動，欠 1 個行動',
      }),
    ).toHaveCount(1);

    /* 林雅婷：m 移動；輸入欄裡的 m 不作用 */
    await expect(page.getByTestId('turn')).toHaveText('輪到：林雅婷');
    const other = page.getByRole('textbox', { name: '其他行動' });
    await other.fill('m');
    await other.press('m');
    await expect(member(page, '林雅婷').getByTestId('stat-at')).toHaveText('6');
    await other.fill('');
    await page.locator('body').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press('m');
    await expect(member(page, '林雅婷').getByTestId('stat-at')).toHaveText('7');
    await expect(page.getByTestId('spot')).toHaveCount(7);
    /* 復原／重做 */
    await page.keyboard.press('Control+z');
    await expect(member(page, '林雅婷').getByTestId('stat-at')).toHaveText('6');
    await page.keyboard.press('Control+Shift+z');
    await expect(member(page, '林雅婷').getByTestId('stat-at')).toHaveText('7');
    /* e：結束這一輪；欠的先還 */
    await page.keyboard.press('e');
    await expect(page.getByTestId('round')).toHaveText('第 2 輪');
    await expect(member(page, '巷子裡的東西').getByTestId('stat-actions')).toHaveText('2／3');
    await expect(member(page, '巷子裡的東西').getByTestId('stat-debt')).toHaveText('0');
    /* 突發險境 */
    await btn(page, '玩家提出').click();
    await expect(page.getByTestId('sudden')).toHaveText('下一個由 KP 提出');

    await saved(page, (d) => d.round === 2);
    await page.reload();
    await expect(page.getByTestId('round')).toHaveText('第 2 輪');
    await expect(member(page, '林雅婷').getByTestId('stat-at')).toHaveText('7');
    await expect(page.getByTestId('sudden')).toHaveText('下一個由 KP 提出');
    expect(errors).toEqual([]);
  });

  test('載具：拿掉險境、全速前進、衝撞障礙、隨機險境', async ({ page }) => {
    const errors = await open(page);
    await newChaseFromFiles(page);
    await page.getByRole('tab', { name: '準備檔' }).click();
    await page.getByTestId('load-example').click();
    await page.getByRole('alertdialog').getByRole('button', { name: '載入範例追逐' }).click();
    /* 只留林雅婷（逃），計程車（追）從卡庫加入 */
    for (const n of ['陳志明', '黑衣信徒 甲', '黑衣信徒 乙', '巷子裡的東西']) {
      await member(page, n)
        .getByRole('button', { name: `${n} 的選單` })
        .click();
      await page.getByRole('menuitem', { name: '移除…' }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: '移除' }).click();
    }
    await page.getByRole('tab', { name: '卡庫' }).click();
    await btn(page, '計程車 加入追的一方').click();
    await expect(page.getByTestId('member')).toHaveCount(2);
    await launchAllSuccess(page);
    /* 雅婷 MOV 8 在地點 3；計程車 MOV 14 在地點 1，7 個行動 */
    await expect(member(page, '計程車').getByTestId('stat-actions')).toHaveText('7／7');
    await page.getByTestId('move').click();
    await expect(page.getByTestId('turn')).toHaveText('輪到：計程車');
    /* 拿掉地點 1 之後的險境 → 全速 3：停在人潮前；通過後不另外花行動、走完 */
    await page.getByRole('listitem', { name: '地點 1 之後：' }).getByTestId('obstacle').click();
    await page.getByRole('dialog').getByRole('button', { name: '拿掉' }).click();
    await page.getByTestId('floor-3').click();
    await expect(member(page, '計程車').getByTestId('tag')).toHaveText(
      '全速前進中：險境 1 顆懲罰骰',
    );
    await expect(page.getByTestId('hazard')).toContainText('全速前進中');
    await page.getByTestId('pass').click();
    await expect(member(page, '計程車').getByTestId('stat-at')).toHaveText('4');
    await expect(member(page, '計程車').getByTestId('stat-actions')).toHaveText('6／7');
    /* 鐵捲門（障礙 10）：衝撞 4D10＝12 → 打破 */
    await expect(page.getByTestId('hazard')).toContainText('前面的障礙：拉下一半的鐵捲門');
    await faces(page, [3, 10], [3, 10], [3, 10], [3, 10]);
    await page.getByTestId('ram').click();
    await page.getByRole('tab', { name: '日誌' }).click();
    await expect(
      logLines(page).filter({ hasText: '計程車 衝撞障礙：4D10＝12（3＋3＋3＋3）' }),
    ).toHaveCount(1);
    await expect(logLines(page).filter({ hasText: '，打破了' })).toHaveCount(1);
    await expect(member(page, '計程車').getByTestId('stat-actions')).toHaveText('5／7');
    await expect(page.getByTestId('move')).toBeVisible();
    /* 隨機險境（地點 3 之後）：90 → 困難 */
    await page.getByRole('listitem', { name: '地點 3 之後：' }).getByTestId('gap-add').click();
    await d100s(page, 90);
    await page.getByTestId('obstacle-random').click();
    await expect(
      page.getByRole('listitem', { name: '地點 3 之後：' }).getByTestId('obstacle'),
    ).toHaveText('險境：隨機險境（困難）');
    expect(errors).toEqual([]);
  });

  test('簡易規則：花幸運、孤注一擲、失去 1D6、不移動、復原、重傷', async ({ page }) => {
    const errors = await open(page);
    await page.getByRole('radio', { name: '簡易規則' }).click();
    await expect(page.getByTestId('spot-check').first()).toHaveText('挑戰：閃避');
    await page.getByTestId('begin').click();
    await expect(page.getByTestId('round')).toHaveText('第 1 輪');
    /* 林雅婷（閃避 52）擲出 60：失敗；花 8 點幸運 */
    await expect(page.getByTestId('turn')).toHaveText('輪到：林雅婷');
    await page.getByTestId('turn-panel').getByRole('spinbutton', { name: '外部的骰值' }).fill('60');
    await page.getByTestId('mvp-roll-fill').click();
    await expect(page.getByTestId('failed')).toContainText('（擲出 60，要 52 以下）');
    await page.getByTestId('spend-luck').click();
    await expect(member(page, '林雅婷').getByTestId('stat-at')).toHaveText('2');
    await expect(member(page, '林雅婷')).toContainText('47');
    /* 陳志明（閃避 25）擲出 80：幸運不夠；孤注一擲再擲 20 → 通過 */
    await expect(page.getByTestId('turn')).toHaveText('輪到：陳志明');
    await page.getByTestId('turn-panel').getByRole('spinbutton', { name: '外部的骰值' }).fill('80');
    await page.getByTestId('mvp-roll-fill').click();
    await expect(page.getByTestId('spend-luck')).toBeDisabled();
    await page.getByTestId('push').click();
    await expect(page.getByTestId('turn-panel')).toContainText('孤注一擲：再擲一次「閃避」');
    await page.getByTestId('turn-panel').getByRole('spinbutton', { name: '外部的骰值' }).fill('20');
    await page.getByTestId('mvp-roll-fill').click();
    await expect(member(page, '陳志明').getByTestId('stat-at')).toHaveText('2');
    /* 巷子裡的東西：只按「失敗」→ 不能花幸運；外部的 1D6＝6 → 移動點數 3 */
    await expect(page.getByTestId('turn')).toHaveText('輪到：巷子裡的東西');
    await page.getByTestId('mvp-fail').click();
    await expect(page.getByTestId('failed')).toContainText('這次不能花幸運');
    await page.getByTestId('failed').getByRole('spinbutton', { name: '外部擲的 1D6' }).fill('6');
    await page.getByTestId('lose-fill').click();
    await expect(member(page, '巷子裡的東西').getByTestId('stat-mvp')).toHaveText('3／9');
    /* 黑衣信徒 甲：不移動（躲起來） */
    await expect(page.getByTestId('turn')).toHaveText('輪到：黑衣信徒 甲');
    await page.getByRole('textbox', { name: '這一回合不移動' }).fill('躲起來');
    await page.getByTestId('mvp-skip').click();
    await expect(page.getByTestId('turn')).toHaveText('輪到：黑衣信徒 乙');
    await expect(logLines(page).first()).toHaveText(/黑衣信徒 甲 這一回合不移動：躲起來/);
    await btn(page, /^復原/).click();
    await expect(page.getByTestId('turn')).toHaveText('輪到：黑衣信徒 甲');
    /* 重傷：移動點數減半 */
    await member(page, '林雅婷').getByRole('button', { name: '林雅婷 的選單' }).click();
    await page.getByRole('menuitem', { name: '重傷（移動點數減半）' }).click();
    await expect(member(page, '林雅婷').getByTestId('stat-mvp')).toHaveText('4／8');
    expect(errors).toEqual([]);
  });

  test('準備檔與隊伍名單：存檔、讀入 coc-chase-manager 的檔、壞檔與上限', async ({ page }) => {
    const errors = await open(page);
    await page.getByRole('tab', { name: '準備檔' }).click();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('save-prep').click(),
    ]);
    expect(dl.suggestedFilename()).toMatch(/^CoC追逐準備檔_夜市巷弄的追逐_\d{8}\.json$/);
    const prep = JSON.parse(readFileSync((await dl.path()) as string, 'utf8'));
    expect(prep).toMatchObject({
      app: 'trpg-toolkit/coc-chase',
      kind: 'prep',
      version: 1,
      mode: 'standard',
    });
    expect(prep.spots).toHaveLength(6);
    expect(prep.npcs.map((n: { name: string }) => n.name)).toEqual([
      '黑衣信徒 甲',
      '黑衣信徒 乙',
      '巷子裡的東西',
    ]);
    const [dp] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('save-party').click(),
    ]);
    const party = JSON.parse(readFileSync((await dp.path()) as string, 'utf8'));
    expect(party.members.map((n: { name: string }) => n.name)).toEqual(['林雅婷', '陳志明']);

    const openFile = async (name: string, content: string | Buffer) => {
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.getByTestId('open-file').click(),
      ]);
      await chooser.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(content) });
    };
    /* coc-chase-manager 第 3 版的準備檔（本站寫的測試資料） */
    await openFile(
      'warehouse.json',
      JSON.stringify({
        version: 3,
        locations: [
          {
            name: '倉庫',
            description: '一排排貨架。',
            hazard_after: {
              name: '掉落的箱子',
              skill: '閃避',
              difficulty: 'hard',
              notes: '',
              kind: 'hazard',
              hp: null,
              max_hp: null,
            },
          },
          {
            name: '碼頭',
            description: '',
            hazard_after: {
              name: '鐵門',
              skill: '',
              difficulty: 'regular',
              notes: '',
              kind: 'barrier',
              hp: 8,
              max_hp: 8,
            },
          },
          { name: '船屋', description: '', hazard_after: null },
        ],
        npcs: [
          {
            name: '信徒',
            side: 'pursuer',
            dex: 50,
            mov: 8,
            speed_value: 55,
            hp: 11,
            max_hp: 11,
            build: null,
            max_build: null,
            vehicle: null,
            notes: '小刀',
          },
        ],
      }),
    );
    await expect(page.getByRole('alertdialog')).toContainText('coc-chase-manager 的檔案');
    await page.getByRole('alertdialog').getByRole('button', { name: '讀入' }).click();
    await expect(toastText(page, '讀入了 3 個地點、1 位參與者')).toBeVisible();
    await expect(page.getByTestId('spot')).toHaveCount(3);
    await expect(page.getByTestId('obstacle')).toHaveText([
      '險境：掉落的箱子（困難）',
      '障礙：鐵門（8／8）',
    ]);
    await expect(page.getByTestId('member')).toHaveText([/信徒/]);
    /* 第 1 版：險境另外放 */
    await openFile(
      'v1.json',
      JSON.stringify({
        version: 1,
        locations: [{ name: '路' }, { name: '橋', description: '搖搖晃晃' }],
        hazards: { '0': { name: '泥巴' } },
      }),
    );
    await page.getByRole('alertdialog').getByRole('button', { name: '讀入' }).click();
    await expect(page.getByTestId('spot')).toHaveCount(2);
    await expect(page.getByTestId('obstacle')).toHaveText(['險境：泥巴']);
    /* 隊伍名單：選逃的一方 */
    await openFile(
      'party.json',
      JSON.stringify({
        version: 3,
        investigators: [{ name: '阿明', dex: 60, mov: 8, speed_value: 55 }],
      }),
    );
    await page.getByRole('alertdialog').getByRole('button', { name: '逃的一方' }).click();
    await expect(toastText(page, '加入了 1 位（逃的一方）')).toBeVisible();
    await expect(member(page, '阿明')).toContainText('逃的一方');
    await expect(member(page, '阿明')).toContainText('調查員');
    /* 壞檔、比較新的版本、超過上限：不改任何東西 */
    await openFile('bad.json', '{ nope');
    await expect(toastText(page, '不是 JSON 檔。')).toBeVisible();
    await openFile('newer.json', JSON.stringify({ version: 9, locations: [] }));
    await expect(toastText(page, '這個檔是比較新的版本（9），這一版的面板讀不了。')).toBeVisible();
    await openFile(
      'newer2.json',
      JSON.stringify({
        app: 'trpg-toolkit/coc-chase',
        kind: 'prep',
        version: 2,
        spots: [],
        npcs: [],
      }),
    );
    await expect(toastText(page, '這個檔是比較新的版本（2），這一版的面板讀不了。')).toBeVisible();
    await openFile(
      'side.json',
      JSON.stringify({
        version: 3,
        locations: [],
        npcs: [{ name: 'x', side: 'persuer', dex: 1, mov: 1, speed_value: 1 }],
      }),
    );
    await expect(toastText(page, /參與者的資料不完整/)).toBeVisible();
    await openFile('big.json', Buffer.alloc(1_000_001, 0x20));
    await expect(toastText(page, '檔案超過 1 MB。')).toBeVisible();
    await expect(page.getByTestId('spot')).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test('卡庫：貼上 CCFOLIA 的角色資料、加入追逐；MOV 自動算；複製日誌與指令', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors = await open(page);
    await page.getByRole('tab', { name: '卡庫' }).click();
    await btn(page, '貼上 CCFOLIA 的角色資料…').click();
    const json = {
      kind: 'character',
      data: {
        name: '測試員',
        status: [
          { label: 'HP', value: 10, max: 12 },
          { label: '幸運', value: 45, max: 45 },
        ],
        params: [
          { label: 'STR', value: '60' },
          { label: 'CON', value: '55' },
          { label: 'SIZ', value: '50' },
          { label: 'DEX', value: '70' },
          { label: '攀爬', value: '40' },
        ],
        commands: 'CC<={SAN} 理智檢定\nCC<=35 閃避\nCC<={攀爬} 攀爬\nCC<={STR} STR',
      },
    };
    await page.getByTestId('ccfolia-text').fill(JSON.stringify(json));
    await page.getByTestId('ccfolia-ok').click();
    await expect(toastText(page, '已把 測試員 存進卡庫（技能 2 項）')).toBeVisible();
    const card = page.locator('[data-testid="card"][data-name="測試員"]');
    await expect(card).toContainText('DEX 70・MOV 9・速度檢定 55');
    /* 第二張：技能太多（追逐常用的優先），通知只留最新一則；沒有內容的角色不存 */
    await btn(page, '貼上 CCFOLIA 的角色資料…').click();
    const many = [
      ...Array.from({ length: 30 }, (_, i) => `CC<=${20 + i} 雜項${i + 1}`),
      'CC<=25 跳躍',
    ];
    await page
      .getByTestId('ccfolia-text')
      .fill(
        JSON.stringify({ kind: 'character', data: { name: '長卡', commands: many.join('\n') } }),
      );
    await page.getByTestId('ccfolia-ok').click();
    await expect(toastText(page, '已把 長卡 存進卡庫（技能 24 項）')).toBeVisible();
    await expect(
      toastText(page, '技能共 31 項，讀了 24 項（追逐常用的優先，其餘依技能值高到低）。'),
    ).toBeVisible();
    await expect(toastText(page, '已把 測試員 存進卡庫（技能 2 項）')).toBeHidden();
    /* 試算表公式拼出來的壞 JSON：修補後存進卡庫，通知講修了什麼 */
    await btn(page, '貼上 CCFOLIA 的角色資料…').click();
    await page
      .getByTestId('ccfolia-text')
      .fill(
        '{"kind":"character","data":{"name":"壞格子","status":[{"label":"HP","value":,"max":12}],"commands":"CC<=35 閃避\nCC<=40 攀爬"}}',
      );
    await page.getByTestId('ccfolia-ok').click();
    await expect(toastText(page, '已把 壞格子 存進卡庫（技能 2 項）')).toBeVisible();
    await expect(
      page.getByText('修補後讀入：文字裡直接的換行或 Tab、空的格子').first(),
    ).toBeVisible();
    await btn(page, '貼上 CCFOLIA 的角色資料…').click();
    await page.getByTestId('ccfolia-text').fill('{"kind":"character","data":{}}');
    await page.getByTestId('ccfolia-ok').click();
    await expect(page.getByRole('dialog')).toContainText(
      '讀不到角色：名字、狀態、參數與聊天面板都是空的。',
    );
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('card')).toHaveCount(6);
    await btn(page, '測試員 加入逃的一方').click();
    await expect(member(page, '測試員')).toContainText('閃避 35・攀爬 40');
    await expect(member(page, '測試員').getByTestId('stat-hp')).toHaveText('10／12');

    /* 加入參與者：MOV 由屬性與年齡自動算 */
    await page.getByTestId('add-member').click();
    const dlg = page.getByRole('dialog');
    await dlg.getByTestId('profile-name').fill('老教授');
    await dlg.getByRole('switch', { name: '由屬性與年齡自動算' }).click();
    await dlg.getByRole('spinbutton', { name: 'STR' }).fill('40');
    await dlg.getByRole('spinbutton', { name: 'SIZ' }).fill('70');
    await dlg.getByRole('spinbutton', { name: '年齡' }).fill('63');
    await expect(dlg.getByText('算出來是 4。')).toBeVisible();
    await page.getByTestId('member-save').click();
    await expect(member(page, '老教授')).toContainText('MOV');
    await expect(speedRow(page, '老教授')).toContainText('MOV 4');

    /* 複製指令與日誌 */
    await btn(page, '複製指令 CC<=60 速度檢定').first().click();
    await expect(toastText(page, '已複製指令：CC<=60 速度檢定')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('CC<=60 速度檢定');
    await page.getByRole('tab', { name: '日誌' }).click();
    await btn(page, '複製日誌').click();
    await expect(toastText(page, '已複製日誌')).toBeVisible();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text.split('\n')[0]).toBe('【夜市巷弄的追逐】標準規則');
    expect(text).toContain('準備｜測試員（逃的一方）加入');
    expect(errors).toEqual([]);
  });

  test('視覺回歸：1280 寬', async ({ page }) => {
    const errors = await open(page);
    await expect(page).toHaveScreenshot('coc-chase-1280.png', { fullPage: true });
    expect(errors).toEqual([]);
  });
});

for (const width of [390, 360, 320]) {
  test.describe(`${width} 寬`, () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width, height: 800 } });

    test('沒有橫向捲動，對話框不超出畫面', async ({ page }) => {
      const errors = await open(page);
      await noHorizontalScroll(page);
      await launchAllSuccess(page);
      await noHorizontalScroll(page);
      await page.getByTestId('add-member').click();
      const box = await page.getByRole('dialog').boundingBox();
      expect(box).not.toBeNull();
      expect((box?.x ?? -1) >= 0 && (box?.x ?? 0) + (box?.width ?? 0) <= width).toBe(true);
      await page.keyboard.press('Escape');
      await noHorizontalScroll(page);
      expect(errors).toEqual([]);
    });
  });
}

test.describe('390 寬的視覺基準', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 390, height: 800 } });
  test('視覺回歸：390 寬', async ({ page }) => {
    const errors = await open(page);
    await expect(page).toHaveScreenshot('coc-chase-390.png', { fullPage: true });
    expect(errors).toEqual([]);
  });
});
