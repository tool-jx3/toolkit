/** 線上跑團桌：同一個瀏覽器的兩個分頁（不經過網路）開房、加入、同步；桌面操作、面板、存檔、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { download, openTool, visualTests } from './docToolHelpers';

const ID = 'online-table';
/* 房號由 GM 的網路金鑰決定，不用真的連上；配對伺服器連不到時瀏覽器自己會記一行錯誤，不算網頁的錯 */
const real = (errors: string[]) =>
  errors.filter((e) => !/WebSocket|ERR_|Failed to load resource/.test(e));

async function openRoom(page: Page, o: { sample?: boolean; pass?: string } = {}) {
  const errors = await openTool(page, ID);
  await page.getByTestId('my-name').fill('阿宏');
  await page.getByTestId('room-name').fill('週五的團');
  if (o.sample) await page.getByText('先放一個範例戰鬥').click();
  if (o.pass) {
    await page.getByRole('button', { name: '密碼與連線' }).click();
    await page.getByTestId('room-pass').fill(o.pass);
  }
  await page.getByTestId('create-room').click();
  await expect(page.getByTestId('board')).toBeVisible();
  return errors;
}
async function invite(page: Page): Promise<string> {
  await page.getByTestId('invite').click();
  const field = page.getByTestId('invite-url');
  await expect(field).toHaveValue(/#room=[a-z0-9]+~\w+/);
  const url = await field.inputValue();
  await page.keyboard.press('Escape');
  return url;
}
async function join(
  context: BrowserContext,
  url: string,
  name: string,
  o: { pass?: string; watch?: boolean } = {},
) {
  const page = await context.newPage();
  await page.goto(url);
  await page.getByTestId('my-name').fill(name);
  if (o.pass) await page.getByTestId('door-pass').fill(o.pass);
  if (o.watch) await page.getByRole('radio', { name: '觀眾（只看）' }).click();
  await page.getByTestId('enter').click();
  await expect(page.getByTestId('board')).toBeVisible();
  return page;
}
const say = async (page: Page, text: string) => {
  const field = page.getByLabel('要說的話或擲骰指令');
  await field.fill(text);
  await field.press('Enter');
};
const tab = (page: Page, name: string) =>
  page.getByRole('tablist', { name: '房間的面板' }).getByRole('tab', { name, exact: true }).click();
const piece = (page: Page, name: string) =>
  page.locator(`[data-testid=piece][data-name="${name}"]`);
const spot = async (page: Page, name: string) => {
  const b = (await piece(page, name).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width };
};
async function drag(
  page: Page,
  a: { x: number; y: number },
  b: { x: number; y: number },
  button: 'left' | 'right' = 'left',
) {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down({ button });
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up({ button });
}

test('兩個人：加入、移動棋子、聊天與擲骰、密語、祕密擲骰、遮罩底下看不到', async ({
  page,
  context,
}) => {
  const errors = await openRoom(page, { sample: true });
  const url = await invite(page);
  const ann = await join(context, url, '小樹');
  const bob = await join(context, url, '小石');
  await expect(piece(ann, '艾琳')).toBeVisible();
  await expect(piece(page, '石像巨人')).toBeVisible();
  await expect(piece(ann, '石像巨人')).toHaveCount(0);

  /* 拖兩格，別人的畫面也跟著動，而且對齊格子 */
  const from = await spot(ann, '艾琳');
  await drag(ann, from, { x: from.x + from.w * 2.2, y: from.y + from.w * 0.8 });
  const to = { x: from.x + from.w * 2, y: from.y + from.w };
  for (const p of [ann, page])
    await expect
      .poll(async () => {
        const s = await spot(p, '艾琳');
        return Math.hypot(s.x - to.x, s.y - to.y);
      })
      .toBeLessThan(3);

  await say(ann, '2D6+3');
  await expect(page.getByTestId('dice-result')).toHaveText(/2D6\+3/);
  await expect(bob.getByTestId('dice-result')).toHaveText(
    await page.getByTestId('dice-result').innerText(),
  );

  await ann.getByLabel('說給誰聽').click();
  await ann.getByRole('option', { name: '只給 小石' }).click();
  await say(ann, '等一下偷跑');
  await expect(bob.getByText('等一下偷跑')).toBeVisible();
  await expect(page.getByText('等一下偷跑')).toBeVisible();
  await ann.getByLabel('說給誰聽').click();
  await ann.getByRole('option', { name: '說給大家' }).click();

  await say(ann, 'S1D100');
  await expect(bob.getByText('祕密擲骰（只有本人和 GM 看得到結果）')).toBeVisible();
  await expect(bob.getByTestId('dice-result')).toHaveCount(1);
  await ann.getByRole('button', { name: '公開結果' }).click();
  await expect(bob.getByTestId('dice-result')).toHaveCount(2);

  /* 「大成功！」的切入：說到就在每個人的桌面播 */
  await say(page, '這一刀，大成功！');
  await expect(bob.getByTestId('cutin')).toBeVisible();
  expect(real(errors)).toEqual([]);
});

test('密碼、觀眾、GM 關掉再打開時自動連回、內容都在', async ({ page, context }) => {
  await openRoom(page, { sample: true, pass: 'abc' });
  const url = await invite(page);
  const p = await context.newPage();
  await p.goto(url);
  await p.getByTestId('door-pass').fill('xyz');
  await p.getByTestId('enter').click();
  await expect(p.getByText('密碼不對')).toBeVisible();
  await p.getByRole('radio', { name: '觀眾（只看）' }).click();
  await p.getByTestId('door-pass').fill('abc');
  await p.getByTestId('enter').click();
  await expect(p.getByTestId('board')).toBeVisible();
  await expect(p.getByTestId('add-menu')).toHaveCount(0);
  await expect(p.getByText('觀眾只能看這個分頁')).toBeVisible();
  await p.getByRole('tab', { name: '閒聊' }).click();
  await say(p, '加油');
  await page.getByRole('tab', { name: /閒聊/ }).click();
  await expect(page.getByText('加油')).toBeVisible();

  await page.reload();
  await expect(p.getByText('和 GM 斷線了')).toBeVisible();
  await page.getByTestId('my-rooms').getByRole('button', { name: '打開' }).click();
  await expect(p.getByText('和 GM 斷線了')).toBeHidden({ timeout: 20_000 });
  expect(await invite(page)).toBe(url);
  await page.getByRole('tab', { name: /閒聊/ }).click();
  await expect(page.getByText('加油')).toBeVisible();
});

test('桌面：加棋子、遮罩、範圍、畫線與擦掉、量距離、指一下、立體、右鍵選單、上一步', async ({
  page,
}) => {
  const errors = await openRoom(page);
  await page.getByTestId('add-piece').click();
  await page.getByTestId('piece-name').fill('哥布林');
  await page.getByTestId('save-row').click();
  await expect(piece(page, '哥布林')).toBeVisible();
  await piece(page, '哥布林').click({ button: 'right' });
  await page.getByRole('menuitem', { name: '複製一個' }).click();
  await expect(piece(page, '哥布林 2')).toBeVisible();

  const board = (await page.getByTestId('board').boundingBox())!;
  const at = (x: number, y: number) => ({
    x: board.x + board.width * x,
    y: board.y + board.height * y,
  });
  await page.getByTestId('add-menu').click();
  await page.getByRole('menuitem', { name: /遮罩/ }).click();
  await drag(page, at(0.2, 0.3), at(0.35, 0.45));
  await expect(page.getByTestId('cover')).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('cover')).toHaveCount(0);

  await page.getByTestId('add-menu').click();
  await page.getByRole('menuitem', { name: /範圍/ }).click();
  await page.getByRole('textbox', { name: '名字' }).fill('毒霧');
  await page.getByTestId('save-row').click();
  await expect(page.getByTestId('areas-handle')).toHaveText('毒霧');

  await page.getByTestId('mode-draw').click();
  await drag(page, at(0.2, 0.3), at(0.4, 0.35));
  const line = page.getByTestId('board').locator('polyline');
  await expect(line).toHaveCount(1);
  await page.getByTestId('mode-erase').click();
  await page.mouse.click(at(0.3, 0.325).x, at(0.3, 0.325).y);
  await expect(line).toHaveCount(0);

  await page.getByTestId('mode-measure').click();
  await page.mouse.move(at(0.2, 0.4).x, at(0.2, 0.4).y);
  await page.mouse.down();
  await page.mouse.move(at(0.4, 0.4).x, at(0.4, 0.4).y, { steps: 3 });
  await expect(page.getByTestId('ruler')).toHaveText(/^[\d.]+ 格（[\d.]+ m）$/);
  await page.mouse.up();
  await page.getByTestId('mode-ping').click();
  await page.mouse.click(at(0.7, 0.7).x, at(0.7, 0.7).y);
  await expect(page.getByTestId('ping').getByText('阿宏')).toBeVisible();

  /* 立體：轉過之後，拖到畫面上的哪裡就放在哪裡 */
  await page.getByTestId('mode-move').click();
  await page.getByTestId('solid').click();
  await drag(page, at(0.5, 0.88), at(0.6, 0.86), 'right');
  const a = await spot(page, '哥布林 2');
  await drag(page, a, { x: a.x - 160, y: a.y + 60 });
  await expect
    .poll(async () => {
      const b = await spot(page, '哥布林 2');
      return Math.hypot(b.x - a.x + 160, b.y - a.y - 60);
    })
    .toBeLessThan(45);
  expect(real(errors)).toEqual([]);
});

test('先攻、牌組、筆記、投票、場景、紀錄、房間檔', async ({ page, context }) => {
  await openRoom(page, { sample: true });
  const ann = await join(context, await invite(page), '小樹');
  await tab(page, '先攻');
  await page.getByTestId('turn-start').click();
  await expect(ann.getByTestId('turn-badge')).toContainText('波可');
  await ann.getByTestId('turn-next').first().click();
  await expect(page.getByTestId('turn-badge')).toContainText('艾琳');

  await tab(page, '牌');
  await page.getByTestId('add-deck').click();
  await page.getByTestId('put-deck').click();
  await tab(ann, '牌');
  await ann.getByTestId('draw').click();
  await expect(ann.getByTestId('hand-card')).toHaveCount(1);
  await ann.getByTestId('hand-card').getByRole('button', { name: '出牌' }).click();
  await ann.getByRole('menuitem', { name: '蓋著放到桌上' }).click();
  await expect(page.getByTestId('table-card')).toBeVisible();
  await expect(ann.getByTestId('hand-card')).toHaveCount(0);

  await tab(page, '筆記');
  await page.getByTestId('add-memo').click();
  await page.getByTestId('memo-text').fill('鑰匙在井裡');
  await tab(ann, '筆記');
  await expect(ann.getByText('GM 的備忘')).toHaveCount(0);
  await ann.getByRole('button', { name: /沒有標題/ }).click();
  await expect(ann.getByTestId('memo-text')).toHaveValue('鑰匙在井裡');

  await tab(page, '演出');
  await page.getByTestId('open-vote').click();
  await page.getByTestId('roll-call').click();
  await ann.getByTestId('vote').getByRole('button', { name: /我在/ }).click();
  await expect(page.getByTestId('vote')).toContainText('大家都回應了');

  await tab(page, '場景');
  await page.getByTestId('save-scene').click();
  await page.getByRole('button', { name: '雪地' }).click();
  await expect(page.getByRole('button', { name: '雪地' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '換到這裡' }).click();
  await expect(page.getByRole('button', { name: '石板地' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await say(page, '1D6');
  await expect(page.getByTestId('dice-result')).toBeVisible();
  await tab(page, '房間');
  const log = await download(page, () => page.getByTestId('log-html').click());
  expect(await readFile(await log.path(), 'utf8')).toContain('1D6');
  const zip = await download(page, () => page.getByTestId('save-room').click());
  const path = await zip.path();
  await page.getByTestId('leave').click();
  await page.getByRole('button', { name: '關掉', exact: true }).click();
  await expect(ann.getByText('和 GM 斷線了')).toBeVisible();
  const rooms = page.getByTestId('my-rooms');
  await rooms
    .locator('input[type=file]')
    .setInputFiles({ name: 'room.zip', mimeType: 'application/zip', buffer: await readFile(path) });
  await expect(rooms.getByRole('button', { name: '打開' })).toHaveCount(2);
});

test('貼上 CCFOLIA 角色；用棋子說話、差分、改數值', async ({ page }) => {
  await openRoom(page);
  await page.getByRole('button', { name: '貼上 CCFOLIA 角色' }).click();
  await page.getByLabel('CCFOLIA 的角色').fill(
    JSON.stringify({
      kind: 'character',
      data: {
        name: '調查員',
        initiative: 12,
        status: [{ label: 'HP', value: 11, max: 13 }],
        params: [{ label: '偵查', value: '65' }],
        commands: 'CCB<={偵查} 偵查',
        color: '#aa3366',
      },
    }),
  );
  await page.getByRole('button', { name: '加進來' }).click();
  await expect(piece(page, '調查員')).toBeVisible();
  await page.getByLabel('用調查員說話').click();
  await page.getByRole('button', { name: '調查員的聊天面板' }).click();
  await page
    .getByTestId('palette')
    .getByRole('button', { name: 'CCB<={偵查} 偵查', exact: true })
    .click();
  await expect(page.getByLabel('要說的話或擲骰指令')).toHaveValue('CCB<={偵查} 偵查');
  await say(page, ':HP-3');
  await expect(page.getByLabel('調查員的HP')).toHaveValue('8');
  await expect(page.getByText('HP：11 → 8')).toBeVisible();
});

test.describe('大廳', () => {
  visualTests(ID);
});
test.describe('房間', () => {
  test.use({ reducedMotion: 'reduce' } as object);
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const)
    test(`視覺回歸 房間 ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openRoom(page, { sample: true });
      await page.getByTestId('solid').click();
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over).toBeLessThanOrEqual(0);
      await expect(page.getByTestId('map-image')).toBeVisible();
      await expect(page).toHaveScreenshot(`${ID}-room-${width}.png`);
    });
});
