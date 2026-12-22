/** 密碼鎖：六種鎖在玩家的 HTML 裡都解得開、進度接得上、答錯的提示與等待、加鎖與換答案、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { download, openTool, visualTests } from './docToolHelpers';

const ID = 'lock-maker';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();

async function setKind(page: Page, name: string) {
  await page.getByTestId('lock-kind').click();
  await page.getByRole('option', { name, exact: true }).click();
}

async function player(page: Page) {
  await tab(page, '匯出');
  await page.getByTestId('lock-html').click();
  const save = page.getByTestId('lock-html-dialog').getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled({ timeout: 20_000 });
  const html = await readFile(await (await download(page, () => save.click())).path(), 'utf8');
  await page.route('**/player.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html');
  await expect(page.locator('.lk')).toHaveAttribute('data-ready', 'yes');
  return html;
}

test('玩家的 HTML：六種鎖一道一道解開，關掉再開接著解', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, ID);
  /* 範例是數字、方向；再加四道 */
  for (const kind of ['文字鎖', '圖形鎖', '轉盤鎖', '圖案鎖']) {
    await page.getByRole('button', { name: '加一道鎖' }).click();
    await setKind(page, kind);
    if (kind === '文字鎖') await page.getByTestId('lock-answer').fill('Little Black\n小黑');
    await page.getByTestId('lock-message').fill(`${kind}的獎勵`);
  }
  const html = await player(page);
  expect(html).not.toContain('小黑');
  expect(html).not.toContain('的獎勵');
  const root = page.locator('.lk');
  const go = () => root.locator('.lk-go').click();
  const at = (n: number) =>
    expect(root).toHaveAttribute('data-lock', String(n), { timeout: 15_000 });

  await at(1);
  await root.locator('.lk-digit').first().focus();
  await page.keyboard.type('1111');
  await go();
  await expect(root.getByRole('status')).toContainText('好像不對');
  await root.locator('.lk-digit').first().focus();
  await page.keyboard.type('0427');
  await page.keyboard.press('Enter');

  await at(2);
  for (const n of ['上', '右', '下', '左'])
    await root.getByRole('button', { name: n, exact: true }).click();
  await go();

  await at(3);
  await expect(root.locator('.lk-past')).toContainText('保險箱打開了');
  await root.getByRole('textbox').fill('ＬＩＴＴＬＥ black!');
  await page.keyboard.press('Enter');
  await at(4);

  /* 重新打開：接著第四道 */
  await page.reload();
  await expect(root).toHaveAttribute('data-ready', 'yes', { timeout: 15_000 });
  await at(4);
  await expect(root.locator('.lk-past')).toContainText('文字鎖的獎勵');
  /* 從另一頭開始拖：6→4→2→1→0 */
  await root.locator('.lk-pattern').scrollIntoViewIfNeeded();
  const box = (await root.locator('.lk-pattern').boundingBox())!;
  const dot = (i: number) => [
    box.x + ((50 + (i % 3) * 100) / 300) * box.width,
    box.y + ((50 + Math.floor(i / 3) * 100) / 300) * box.height,
  ];
  const [x0, y0] = dot(6);
  await page.mouse.move(x0!, y0!);
  await page.mouse.down();
  for (const i of [4, 2, 1, 0]) {
    const [x, y] = dot(i);
    await page.mouse.move(x!, y!, { steps: 6 });
  }
  await page.mouse.up();

  await at(5);
  const dial = root.getByRole('slider');
  await dial.focus();
  const turn = async (key: string, n: number) => {
    for (let i = 0; i < n; i++) await page.keyboard.press(key);
  };
  await turn('ArrowRight', 12);
  await page.keyboard.press('Enter');
  await turn('ArrowLeft', 18);
  await page.keyboard.press('Enter');
  await turn('ArrowRight', 11);
  await go();

  await at(6);
  for (const n of ['章魚', '眼睛', '鑰匙'])
    await root.getByRole('button', { name: n, exact: true }).click();
  await go();
  await expect(root).toHaveAttribute('data-done', '', { timeout: 15_000 });
  await expect(root).toContainText('圖案鎖的獎勵');
  await root.getByRole('button', { name: '重新開始' }).click();
  await at(1);
  expect(errors).toEqual([]);
});

test('答錯：第幾次才有提示、三次要等', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '整體');
  const wait = page.getByRole('textbox', { name: '每答錯 3 次要等' });
  const input = (await wait.count())
    ? wait
    : page.getByRole('spinbutton', { name: '每答錯 3 次要等' });
  await input.fill('5');
  await input.press('Enter');
  const play = page.getByTestId('lock-play');
  await page.waitForTimeout(600);
  const hint = play.locator('.lk-hint');
  await expect(hint).toBeHidden();
  for (let i = 0; i < 3; i++) {
    await expect(play.locator('.lk-go')).toBeEnabled();
    await play.locator('.lk-go').click();
    await expect(play.locator('.lk-card')).toHaveAttribute('data-wrong', String(i + 1));
  }
  await expect(hint).toBeVisible();
  await expect(play.locator('.lk-go')).toBeDisabled();
  await expect(play.getByRole('status')).toContainText('再試');
  await expect(play.locator('.lk-go')).toBeEnabled({ timeout: 9000 });
  expect(errors).toEqual([]);
});

test('沒寫答案不能匯出；換圖案時答案跟著換；答案表', async ({ page }) => {
  const errors = await openTool(page, ID);
  await setKind(page, '文字鎖');
  await expect(page.getByText('「公事包」還沒寫答案。').first()).toBeVisible();
  await tab(page, '匯出');
  await expect(page.getByTestId('lock-html')).toBeDisabled();
  await tab(page, '鎖');
  await setKind(page, '圖案鎖');
  await page.getByRole('button', { name: '第 1 個按鈕：眼睛' }).click();
  await page.getByRole('button', { name: '骷髏', exact: true }).click();
  await expect(page.getByTestId('lock-answer')).toHaveText('章魚、骷髏、鑰匙');
  await tab(page, '匯出');
  await expect(page.getByTestId('lock-gm')).toContainText('答案：章魚、骷髏、鑰匙');
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await expect(page.locator('.lk-digit').first()).toBeVisible();
});
