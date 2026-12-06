/**
 * 夕色染空角色卡（建置產物 next/yuyake-sheet/）的端對端測試：
 * - 開頁沒有錯誤、頁尾只有靈感來源、非官方的註明；
 * - 填卡（基本資料、能力值、特技與使用、追加特技與弱點）→ 預覽；
 * - 緣分：連結同桌的角色（兩邊一起改）、內容的提醒、加強（花費夢、可以改花費）、刪除；
 * - 幕間結算、夢的分配、全員幕間結算、開始新的場次、紀錄、復原；
 * - 複製 CCFOLIA 棋子（剪貼簿 JSON）；專案檔（存、全部重來、開、壞檔）；讀入 fvtt-gss 的角色；
 * - 列印（iframe）、匯出 PNG（尺寸）；自動儲存；390 寬沒有橫向捲動；1280／390 視覺基準。
 */
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';
import { waitForFileChooser } from '../helpers/fileChooser';
import { parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('yuyake-sheet') ?? { id: 'yuyake-sheet', status: 'next' })}/`;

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
  await expect(page.getByRole('heading', { level: 1, name: '夕色染空角色卡' })).toBeVisible();
  return errors;
}

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const spin = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const characters = (page: Page) =>
  page.getByRole('list', { name: '角色清單' }).getByRole('listitem');
const sheet = (page: Page) => page.getByTestId('sheet-page');

async function menu(page: Page, item: string) {
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: item }).click();
}

async function loadExample(page: Page) {
  await menu(page, '載入範例');
  await page.getByRole('alertdialog').getByRole('button', { name: '載入' }).click();
  await expect(characters(page)).toHaveCount(2);
}

/** 欄位打完字後離開（數字欄、點數欄離開時才記紀錄） */
async function fillAndLeave(locator: Locator, value: string) {
  await locator.fill(value);
  await locator.press('Tab');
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

  test('開頁：沒有錯誤、頁尾只有靈感來源、非官方的註明、一個新角色', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('footer')).toHaveText('靈感來源：mrkb-fvtt-modules/fvtt-gss');
    await expect(page.getByTestId('about')).toContainText('非官方工具');
    await expect(characters(page)).toHaveCount(1);
    await expect(page.getByRole('button', { name: /^刪除「/ })).toHaveCount(0);
    await expect(sheet(page)).toContainText('夕色染空 角色卡');
    /* 小鎮固定在第一列 */
    await expect(page.getByTestId('sheet-connections').locator('tbody tr').first()).toContainText(
      '小鎮',
    );
    expect(errors).toEqual([]);
  });

  test('填卡：基本資料、能力值、特技（使用扣奇妙）、追加特技與弱點 → 預覽', async ({ page }) => {
    const errors = await open(page);
    await field(page, '名字').fill('栗栗');
    await field(page, '真身').fill('刺蝟');
    await field(page, 'PL 名').fill('小安');
    await field(page, '年齡').fill('8');
    await field(page, '介紹').fill('住在神社後面。');
    await expect(page.getByTestId('sheet-name')).toHaveText('栗栗');
    await expect(sheet(page)).toContainText('刺蝟');
    await expect(sheet(page)).toContainText('住在神社後面。');
    await expect(characters(page).first()).toContainText('真身：刺蝟・PL：小安');

    await tab(page, '能力值與特技');
    await fillAndLeave(spin(page, '變化值'), '2');
    await fillAndLeave(spin(page, '孩童值'), '120');
    await expect(page.getByTestId('sheet-stat-henge')).toHaveText('2');
    await expect(page.getByTestId('sheet-stat-kodomo')).toHaveText('99');

    await btn(page, '新增基本特技').click();
    await field(page, '基本特技 1：名稱').fill('縮成一團');
    await field(page, '基本特技 1：花費').fill('2');
    await field(page, '基本特技 1：效果').fill('縮成刺球。');
    await expect(page.getByTestId('sheet-powers')).toContainText('縮成一團');
    /* 奇妙不夠：不能按 */
    const use = page.getByRole('button', { name: '使用《縮成一團》（奇妙 −2）' });
    await expect(use).toBeDisabled();
    await expect(page.getByText('奇妙不夠（有 0，要 2）')).toBeVisible();
    for (let i = 0; i < 3; i++) await btn(page, '奇妙 +1').click();
    await use.click();
    await expect(spin(page, '奇妙')).toHaveValue('1');
    await expect(page.getByTestId('sheet-res-wonder')).toHaveText('1');

    await btn(page, '新增追加特技與弱點').click();
    await field(page, '追加特技 1：名稱').fill('落葉被窩');
    await field(page, '追加特技 1：花費').fill('變身花費');
    await field(page, '弱點 1：名稱').fill('怕冷');
    await expect(page.getByTestId('sheet-extras')).toContainText('怕冷');
    /* 花費不是數字：沒有「使用」 */
    await expect(page.getByRole('button', { name: /^使用《落葉被窩》/ })).toHaveCount(0);

    await tab(page, '紀錄');
    const log = page.getByTestId('log-list').getByRole('listitem');
    await expect(log).toHaveCount(4);
    await expect(log.first()).toContainText('奇妙 −2 → 1');
    await expect(log.first()).toContainText('使用《縮成一團》');
    expect(errors).toEqual([]);
  });

  test('緣分：連結同桌的角色（兩邊一起改）、提醒、加強（花費夢）、新的連結、刪除', async ({
    page,
  }) => {
    const errors = await open(page);
    await loadExample(page);
    await tab(page, '緣分');
    /* 栗栗→小紅（好感 2）加到 3：提醒換內容 */
    await fillAndLeave(spin(page, '緣分 2：你→對方的深度'), '3');
    await expect(page.getByTestId('bond-issues')).toContainText('「好感」的深度最高 2');
    /* 小紅那邊的「對方→你」跟著變 */
    await characters(page).nth(1).getByRole('button', { name: '選取' }).click();
    await tab(page, '緣分');
    await expect(spin(page, '緣分 2：對方→你的深度')).toHaveValue('3');
    await expect(page.getByTestId('linked-name')).toHaveText('栗栗');
    await characters(page).nth(0).getByRole('button', { name: '選取' }).click();
    await tab(page, '緣分');

    /* 加強對老爺爺的緣分（1→2 要 5 個夢，只有 3 個） */
    await page.getByRole('button', { name: '加強緣分 3' }).click();
    const dialog = page.getByRole('dialog', { name: '加強對「柿子樹下的老爺爺」的緣分' });
    await expect(spin(page, '花費的夢')).toHaveValue('5');
    await expect(dialog.getByText('夢不夠。')).toBeVisible();
    await expect(dialog.getByRole('button', { name: '加強', exact: true })).toBeDisabled();
    /* 第一次邂逅：花費改成 0 */
    await fillAndLeave(spin(page, '花費的夢'), '0');
    await dialog.getByRole('button', { name: '加強', exact: true }).click();
    await expect(dialog).toBeHidden();
    /* 花費 0：通知不寫「（夢 −0）」 */
    await expect(
      page.getByText('已加強對「柿子樹下的老爺爺」的緣分到深度 2', { exact: true }),
    ).toBeVisible();
    await expect(spin(page, '緣分 3：你→對方的深度')).toHaveValue('2');
    await expect(spin(page, '夢')).toHaveValue('3');
    /* 再加強到 3：花費 5，夢不夠；改加強對小紅 3→4（8）也不夠 */
    await btn(page, '夢 +1').click();
    await btn(page, '夢 +1').click();
    await page.getByRole('button', { name: '加強緣分 3' }).click();
    await expect(spin(page, '花費的夢')).toHaveValue('5');
    await page.getByRole('dialog').getByRole('button', { name: '加強', exact: true }).click();
    await expect(spin(page, '緣分 3：你→對方的深度')).toHaveValue('3');
    await expect(spin(page, '夢')).toHaveValue('0');

    /* 第三個角色：新增緣分 → 連結 */
    await btn(page, '新增角色').click();
    await characters(page).nth(2).getByRole('textbox').fill('阿福');
    await characters(page).nth(0).getByRole('button', { name: '選取' }).click();
    await tab(page, '緣分');
    await btn(page, '新增緣分').click();
    await page.getByRole('combobox', { name: '緣分 4：連結同桌的角色' }).click();
    await page.getByRole('option', { name: '阿福' }).click();
    await fillAndLeave(spin(page, '緣分 4：對方→你的深度'), '4');
    await field(page, '緣分 4：對方→你的內容').fill('戀慕');
    await characters(page).nth(2).getByRole('button', { name: '選取' }).click();
    await tab(page, '緣分');
    await expect(page.getByTestId('linked-name')).toHaveText('栗栗');
    await expect(spin(page, '緣分 2：你→對方的深度')).toHaveValue('4');
    await expect(field(page, '緣分 2：你→對方的內容')).toHaveValue('戀慕');
    /* 刪掉阿福這邊的緣分：栗栗那邊留著、沒有連結 */
    await btn(page, '刪除緣分 2').click();
    await page.getByRole('alertdialog').getByRole('button', { name: '刪除緣分 2' }).click();
    await expect(page.getByTestId('connection-row')).toHaveCount(0);
    await characters(page).nth(0).getByRole('button', { name: '選取' }).click();
    await tab(page, '緣分');
    await expect(field(page, '緣分 4：對象')).toHaveValue('阿福');

    await tab(page, '紀錄');
    await expect(page.getByTestId('log-list')).toContainText('加強緣分：柿子樹下的老爺爺 深度 1→2');
    await expect(page.getByTestId('log-list')).toContainText('夢 −5 → 0');
    expect(errors).toEqual([]);
  });

  test('修正第 1 輪：緊密的緣分算哪些、小鎮的名字、Esc 後焦點、較新版本的專案檔、縮放下限', async ({
    page,
  }) => {
    const errors = await open(page);
    await loadExample(page);
    await tab(page, '緣分');
    /* 小鎮的名字欄的無障礙名稱和標籤一致 */
    await field(page, '小鎮的名字').fill('一名町');
    await expect(page.getByTestId('sheet-connections')).toContainText('一名町');
    /* 小鎮、NPC 都是雙方 5 */
    for (const i of [1, 3]) {
      await fillAndLeave(spin(page, `緣分 ${i}：你→對方的深度`), '5');
      await fillAndLeave(spin(page, `緣分 ${i}：對方→你的深度`), '5');
    }
    const preview = page.getByTestId('settle-preview');
    /* 預設「小鎮不算」：只有 NPC 那條 */
    await expect(preview).toHaveText('奇妙 +22、思念 +22（緊密的緣分 1 條（幕間各 +10））');
    await expect(page.getByTestId('sheet-connections').locator('.ys-tight')).toHaveCount(1);
    await page.getByRole('button', { name: /^規則設定/ }).click();
    const scope = page.getByRole('combobox', { name: '緊密的緣分算哪些' });
    await scope.click();
    await page.getByRole('option', { name: /^都算（含小鎮）/ }).click();
    await expect(preview).toHaveText('奇妙 +32、思念 +32（緊密的緣分 2 條（幕間各 +10））');
    await scope.click();
    await page.getByRole('option', { name: /^只算同桌的角色之間/ }).click();
    await expect(preview).toHaveText('奇妙 +12、思念 +12');
    await expect(page.getByTestId('sheet-connections').locator('.ys-tight')).toHaveCount(0);

    /* 加強的對話框按 Esc 關掉：焦點回到「加強」 */
    const up = page.getByRole('button', { name: '加強緣分 2' });
    await up.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(up).toBeFocused();

    /* 較新版本的工具存的專案檔 */
    await btn(page, '專案').click();
    const chooser = await waitForFileChooser(page, () =>
      page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
    );
    await chooser.setFiles({
      name: 'newer.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: 'trpg-toolkit-project',
          tool: 'yuyake-sheet',
          version: 2,
          savedAt: '',
          data: { characters: [] },
        }),
      ),
    });
    /* 共用的專案選單在確認之前就擋下（2026-12 改用共用的說明） */
    await expect(
      page.getByText('這是較新版本的網站存的專案檔，請重新整理頁面或用最新版開啟。').first(),
    ).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(characters(page)).toHaveCount(2);

    /* 縮放的下限 25% */
    const zoomOut = btn(page, '縮小');
    for (let i = 0; i < 10 && (await zoomOut.isEnabled()); i++) await zoomOut.click();
    await expect(page.getByTestId('zoom-value')).toHaveText('25%');
    await expect(zoomOut).toBeDisabled();
    expect(errors).toEqual([]);
  });

  test('幕間結算、夢的分配、全員幕間結算、開始新的場次、復原', async ({ page }) => {
    const errors = await open(page);
    await loadExample(page);
    await expect(page.getByTestId('settle-preview')).toHaveText('奇妙 +5、思念 +5');
    await btn(page, '幕間結算').click();
    await expect(spin(page, '奇妙')).toHaveValue('5');
    await expect(spin(page, '思念')).toHaveValue('5');
    /* 直接改數字：離開時記一筆 */
    await fillAndLeave(spin(page, '回憶'), '2');

    const share = page.getByTestId('dream-share');
    await share.getByRole('button', { name: '給「栗栗」的夢 +1' }).click();
    await share.getByRole('button', { name: '給「栗栗」的夢 +1' }).click();
    await share.getByRole('spinbutton', { name: '給「小紅」的夢' }).fill('3');
    await share.getByRole('button', { name: '給予（5）' }).click();
    await expect(page.getByText('已給予 2 個角色，共 5 個夢').first()).toBeVisible();
    await expect(spin(page, '夢')).toHaveValue('5');
    await expect(share.getByRole('spinbutton', { name: '給「小紅」的夢' })).toHaveValue('0');
    await expect(share).toContainText('小紅現有 9');

    await expect(page.getByTestId('settle-all-preview')).toContainText('小紅：奇妙 +4、思念 +4');
    await btn(page, '全員幕間結算').click();
    await expect(spin(page, '奇妙')).toHaveValue('10');

    await btn(page, '開始新的場次').click();
    await page.getByRole('alertdialog').getByRole('button', { name: '開始新的場次' }).click();
    await expect(spin(page, '奇妙')).toHaveValue('0');
    await expect(spin(page, '夢')).toHaveValue('0');
    await expect(spin(page, '回憶')).toHaveValue('2');

    await tab(page, '紀錄');
    const log = page.getByTestId('log-list').getByRole('listitem');
    await expect(log.nth(0)).toContainText('夢 −5 → 0');
    await expect(log.nth(0)).toContainText('新的場次');
    await page.getByRole('radio', { name: '回憶' }).click();
    await expect(log).toHaveCount(1);
    await expect(log.first()).toContainText('回憶 +2 → 2');
    await expect(log.first()).toContainText('直接修改');

    /* 復原：新的場次退回去 */
    await page.getByRole('button', { name: /^復原/ }).click();
    await expect(spin(page, '奇妙')).toHaveValue('10');
    await page.keyboard.press('Control+Shift+z');
    await expect(spin(page, '奇妙')).toHaveValue('0');
    expect(errors).toEqual([]);
  });

  test('專案檔（存、全部重來、開）與壞檔；讀入 fvtt-gss 的角色', async ({ page }) => {
    const errors = await open(page);
    await loadExample(page);
    await characters(page).nth(1).getByRole('button', { name: '選取' }).click();
    await btn(page, '專案').click();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
    ]);
    expect(dl.suggestedFilename()).toMatch(/^夕色染空_\d{8}\.json$/);
    const path = (await dl.path()) as string;
    const project = JSON.parse(readFileSync(path, 'utf8'));
    expect(project).toMatchObject({
      format: 'trpg-toolkit-project',
      tool: 'yuyake-sheet',
      version: 1,
    });
    expect(project.data.characters.map((c: { name: string }) => c.name)).toEqual(['栗栗', '小紅']);
    expect(project.data.currentId).toBe(project.data.characters[1].id);
    expect(project.data.rules).toEqual({
      costs: [5, 5, 5, 8, 12],
      tightBonus: 10,
      tightScope: 'noTown',
    });

    await btn(page, '專案').click();
    await page.getByRole('menuitem', { name: /全部重來/ }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '全部重來' }).click();
    await expect(characters(page)).toHaveCount(1);
    await expect(field(page, '名字')).toHaveValue('');

    await btn(page, '專案').click();
    const chooser = await waitForFileChooser(page, () =>
      page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
    );
    await chooser.setFiles(path);
    await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
    await expect(characters(page)).toHaveCount(2);
    await expect(field(page, '名字')).toHaveValue('小紅');
    await expect(page.getByRole('button', { name: /^復原/ })).toBeDisabled();

    /* 不是這個工具的資料 */
    await btn(page, '專案').click();
    const chooser2 = await waitForFileChooser(page, () =>
      page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
    );
    await chooser2.setFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: 'trpg-toolkit-project',
          tool: 'yuyake-sheet',
          version: 1,
          savedAt: '',
          data: { foo: 1 },
        }),
      ),
    });
    await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
    await expect(page.getByText('專案檔的內容無法使用。').first()).toBeVisible();
    await expect(characters(page)).toHaveCount(2);

    /* fvtt-gss 的角色（Foundry VTT 的「匯出資料」） */
    await btn(page, '專案').click();
    const chooser3 = await waitForFileChooser(page, () =>
      page.getByRole('menuitem', { name: '讀入 fvtt-gss 的角色…' }).click(),
    );
    await chooser3.setFiles([
      {
        name: 'fvtt-Actor-kogane.json',
        mimeType: 'application/json',
        buffer: Buffer.from(
          JSON.stringify({
            name: 'こがね',
            type: 'character',
            system: {
              trueform: '狐',
              player: 'ミナ',
              biography: '<p>神社の狐</p>',
              resources: { wonder: { value: 1 }, feelings: { value: 1 }, dream: { value: 2 } },
              attributes: {
                henge: { value: 4 },
                animal: { value: 2 },
                adult: { value: 1 },
                child: { value: 3 },
              },
              town: { contents: '愛情', value: 2, by: 2 },
            },
            items: [
              { name: 'ひかりのたま', type: 'power', system: { cost: 4, description: '光る玉' } },
              {
                name: 'たろう',
                type: 'connection',
                system: { to: { contents: '保護', value: 3 }, by: { contents: '憧れ', value: 1 } },
              },
            ],
          }),
        ),
      },
      {
        name: 'other.json',
        mimeType: 'application/json',
        buffer: Buffer.from('{"kind":"character"}'),
      },
    ]);
    await expect(page.getByText('已讀入「こがね」').first()).toBeVisible();
    await expect(page.getByText('「other.json」不是 fvtt-gss').first()).toBeVisible();
    await expect(characters(page)).toHaveCount(3);
    await expect(field(page, '名字')).toHaveValue('こがね');
    await expect(field(page, '介紹')).toHaveValue('神社の狐');
    await expect(page.getByTestId('sheet-stat-henge')).toHaveText('4');
    await expect(page.getByTestId('sheet-connections')).toContainText('たろう');
    expect(errors).toEqual([]);
  });

  test('列印（按鈕與 Ctrl＋P）、匯出 PNG 的尺寸', async ({ page }) => {
    const errors = await open(page);
    await loadExample(page);
    await btn(page, '列印／存成 PDF').click();
    const frame = page.frameLocator('iframe[data-paged-print]');
    await expect(frame.locator('.paged-print-page')).toHaveCount(1);
    await expect(frame.locator('body')).toHaveClass('ys-sheet');
    await expect(frame.locator('.ys-page')).toContainText('栗栗');
    expect(await page.locator('iframe[data-paged-print]').getAttribute('title')).toBe('栗栗');
    const css = await frame.locator('style').first().textContent();
    expect(css).toContain('@page{size:210mm 297mm;margin:0}');
    await field(page, '名字').fill('栗子');
    await field(page, '名字').press('Control+p');
    await expect(frame.locator('.ys-page')).toContainText('栗子');
    await expect(page.locator('iframe[data-paged-print]')).toHaveCount(1);

    const [dl] = await Promise.all([page.waitForEvent('download'), btn(page, '匯出 PNG').click()]);
    expect(dl.suggestedFilename()).toBe('栗子_角色卡.png');
    const big = readIhdr(parseChunks(new Uint8Array(readFileSync((await dl.path()) as string))));
    expect(big.width).toBe(1588);
    expect(big.height).toBeGreaterThanOrEqual(2244);
    await page.getByRole('combobox', { name: 'PNG 的解析度' }).click();
    await page.getByRole('option', { name: '標準（96 dpi）' }).click();
    const [dl2] = await Promise.all([page.waitForEvent('download'), btn(page, '匯出 PNG').click()]);
    const small = readIhdr(parseChunks(new Uint8Array(readFileSync((await dl2.path()) as string))));
    expect(small.width).toBe(794);
    expect(Math.abs(small.height * 2 - big.height)).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });

  test.describe('剪貼簿', () => {
    test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

    test('複製 CCFOLIA 棋子', async ({ page }) => {
      const errors = await open(page);
      await loadExample(page);
      await btn(page, '幕間結算').click();
      await btn(page, '複製 CCFOLIA 棋子').click();
      await expect(page.getByText('已複製到剪貼簿').first()).toBeVisible();
      const json = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
      expect(json.kind).toBe('character');
      expect(Object.keys(json.data)).toEqual([
        'name',
        'initiative',
        'externalUrl',
        'status',
        'params',
        'commands',
        'memo',
      ]);
      expect(json.data.name).toBe('栗栗');
      expect(json.data.status).toEqual([
        { label: '奇妙', value: 5, max: 5 },
        { label: '思念', value: 5, max: 5 },
        { label: '夢', value: 3, max: 3 },
        { label: '回憶', value: 0, max: 0 },
      ]);
      expect(json.data.params[0]).toEqual({ label: '變化值', value: '1' });
      expect(json.data.commands.split('\n')).toContain(':奇妙-4');
      expect(json.data.memo).toBe('真身：刺蝟\n年齡：外表約 8 歲\n性別：女\nPL：小安');
      /* 手動複製用的文字 */
      await btn(page, '顯示 CCFOLIA 的資料').click();
      await expect(page.getByRole('textbox', { name: 'CCFOLIA 角色資料' })).toHaveValue(
        JSON.stringify(json, null, 2),
      );
      expect(errors).toEqual([]);
    });
  });

  test('自動儲存：重新整理後還原', async ({ page }) => {
    const errors = await open(page);
    await field(page, '名字').fill('栗栗');
    await btn(page, '夢 +1').click();
    await expect(page.getByRole('status').filter({ hasText: '已自動儲存' })).toBeVisible();
    await page.reload();
    await expect(field(page, '名字')).toHaveValue('栗栗');
    await expect(spin(page, '夢')).toHaveValue('1');
    expect(errors).toEqual([]);
  });

  test('視覺基準 1280（範例）', async ({ page }) => {
    const errors = await open(page);
    await loadExample(page);
    await expect(page.getByText('已載入範例', { exact: true })).toBeHidden();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page).toHaveScreenshot('yuyake-sheet-1280.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });
});

test.describe('390 寬', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 390, height: 844 } });

  test('清單預設收合、每個分頁都沒有橫向捲動；視覺基準', async ({ page }) => {
    const errors = await open(page);
    await expect(page.getByRole('list', { name: '角色清單' })).toBeHidden();
    await expect(page.getByTestId('collapsed-current')).toHaveText('編輯中：無名的角色');
    await menu(page, '載入範例');
    await page.getByRole('alertdialog').getByRole('button', { name: '載入' }).click();
    await expect(page.getByTestId('collapsed-current')).toHaveText('編輯中：栗栗');
    await page.getByRole('button', { name: /^角色（2）/ }).click();
    await expect(characters(page)).toHaveCount(2);
    await expect(page.getByText('已載入範例', { exact: true })).toBeHidden();
    for (const name of ['能力值與特技', '緣分', '紀錄', '基本資料']) {
      await tab(page, name);
      await noHorizontalScroll(page);
    }
    /* 加強的對話框 */
    await tab(page, '緣分');
    await page.getByRole('button', { name: '加強緣分 1' }).click();
    await noHorizontalScroll(page);
    await page.keyboard.press('Escape');
    await tab(page, '基本資料');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page).toHaveScreenshot('yuyake-sheet-390.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    expect(errors).toEqual([]);
  });

  for (const width of [360, 320])
    test(`${width} 寬：沒有橫向捲動`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const errors = await open(page);
      await menu(page, '載入範例');
      await page.getByRole('alertdialog').getByRole('button', { name: '載入' }).click();
      for (const name of ['能力值與特技', '緣分', '紀錄', '基本資料']) {
        await tab(page, name);
        await noHorizontalScroll(page);
      }
      expect(errors).toEqual([]);
    });
});
