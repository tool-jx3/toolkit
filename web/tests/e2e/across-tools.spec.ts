/** 工具之間互相用（2026-12-25 第五批）：整組卡送列印、檢查年代、謎題放進故事、魔法少女的設定、頭像與全身立繪 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { download, openTool } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const btn = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const tab = (page: Page, name: string | RegExp) => page.getByRole('tab', { name }).click();
const saved = (page: Page, id: string) =>
  page.evaluate(
    (k) => JSON.parse(localStorage.getItem(`trpg-toolkit:${k}`) ?? 'null')?.state?.data ?? null,
    id,
  );

/* ---------- 整組卡 → 卡牌與小冊子列印 ---------- */
for (const tool of ['skill-card', 'handout-maker', 'id-ticket'])
  test(`整組送到卡牌列印：${tool}`, async ({ page }) => {
    const errors = await openTool(page, tool);
    const send = page.getByTestId('send-cards').filter({ visible: true }).first();
    const tabs = page.getByRole('tab').filter({ visible: true });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (let i = 0; i < (await tabs.count()) && !(await send.count()); i++) {
      await tabs.nth(i).click();
      await page.waitForTimeout(200);
    }
    const next = page.context().waitForEvent('page');
    await send.click();
    const to = await next;
    await expect.poll(() => new URL(to.url()).pathname).toContain('card-print');
    await expect
      .poll(async () => JSON.stringify(await saved(to, 'card-print')), { timeout: 40_000 })
      .toMatch(/"count":1/);
    expect(errors).toEqual([]);
  });

/* ---------- 檢查年代 ---------- */
test('檢查年代：劇本主持台、劇本排版工具', async ({ page }) => {
  let errors = await openTool(page, 'scenario-editor');
  await page.evaluate(() => {
    const k = 'trpg-toolkit:era-check';
    localStorage.setItem(k, JSON.stringify({ state: { data: { place: 'jp', year: 1925 } } }));
  });
  await tab(page, '文件');
  await btn(page, '檢查年代').click();
  const box = page.getByRole('dialog', { name: '檢查年代' });
  await expect(box.getByRole('status').first()).toBeVisible();
  await expect(box.getByRole('combobox')).toContainText('日本');
  expect(errors).toEqual([]);
  errors = await openTool(page, 'scenario-desk');
  await page.getByRole('button', { name: '搜尋', exact: true }).first().click();
  await tab(page, '檢查年代');
  await expect(page.getByRole('dialog').getByRole('status').first()).toBeVisible();
  expect(errors).toEqual([]);
});

/* ---------- 謎題放進故事 ---------- */
interface Bomb {
  modules: (
    | { kind: 'wires'; cut: number }
    | { kind: 'symbols'; order: number[] }
    | { kind: 'letters'; wheels: string[]; word: string }
    | { kind: 'switches'; start: boolean[]; up: boolean[] }
  )[];
}
/** 做一題拆彈、下載，回傳答案；下載過的會在「我的謎題」 */
async function makeBomb(page: Page): Promise<Bomb> {
  await openTool(page, 'bomb-puzzle');
  await tab(page, '匯出');
  await page.getByTestId('bomb-html').click();
  const save = page.getByTestId('bomb-html-dialog').getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled();
  const html = await readFile(await (await download(page, () => save.click())).path(), 'utf8');
  /* 收進「我的謎題」 */
  await expect
    .poll(() => page.evaluate(() => Object.values({ ...localStorage }).join()))
    .toContain('"puzzle":1');
  return JSON.parse(/mount\(root, (\{.*\}), \{\}\);/.exec(html)![1]!) as Bomb;
}
async function pickMine(page: Page) {
  await btn(page, '我的謎題').click();
  await page
    .getByRole('dialog', { name: '我的謎題' })
    .getByRole('button', { name: /拆彈/ })
    .first()
    .click();
  await expect(page.getByTestId('puzzle-field')).toBeVisible();
}
async function solve(page: Page, cfg: Bomb) {
  const bomb = page.frameLocator('.pz-frame').locator('.bm');
  await bomb.getByRole('button', { name: '開始拆彈', exact: true }).click();
  const cards = bomb.locator('.bm-card');
  for (const [i, m] of cfg.modules.entries()) {
    const card = cards.nth(i);
    if (m.kind === 'wires') await card.locator('.bm-wire').nth(m.cut).click();
    else if (m.kind === 'symbols')
      for (const k of m.order) await card.locator('.bm-key').nth(k).click();
    else if (m.kind === 'letters') {
      for (const [k, c] of [...m.word].entries())
        for (let n = 0; n < m.wheels[k]!.indexOf(c); n++)
          await card.getByRole('button', { name: `第 ${k + 1} 個轉輪：下一個字母` }).click();
      await card.getByRole('button', { name: '確認' }).click();
    } else {
      for (const [k, v] of m.up.entries())
        if (v !== m.start[k]) await card.locator('.bm-switch').nth(k).click();
      await card.getByRole('button', { name: '確認' }).click();
    }
  }
}
/** 下載玩家的網頁、打開來 */
async function openPlayer(page: Page) {
  await tab(page, '匯出');
  await page
    .getByRole('button', { name: /玩家的 HTML|HTML/ })
    .first()
    .click();
  const save = page.getByRole('dialog').getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled({ timeout: 20_000 });
  const html = await readFile(await (await download(page, () => save.click())).path(), 'utf8');
  await page.route('**/player.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html');
}

test('遊戲書：謎題解開才出現選項，重新整理還是解開的', async ({ page }) => {
  test.setTimeout(90_000);
  const cfg = await makeBomb(page);
  const errors = await openTool(page, 'gamebook');
  await tab(page, '段落');
  await pickMine(page);
  await expect(page.getByRole('switch', { name: '謎題沒解開也能選' }).first()).toBeVisible();
  await openPlayer(page);
  await btn(page, '開始').click();
  await expect(page.locator('.gb-page')).toContainText('解開上面的謎題，才能往下走。');
  await expect(btn(page, /敲站務室的門/)).toHaveCount(0);
  await solve(page, cfg);
  await expect(page.locator('.gb-solved')).toHaveText('解開了。');
  await expect(btn(page, /敲站務室的門/)).toBeVisible();
  await page.reload();
  await btn(page, '從上次的地方繼續').click();
  await expect(btn(page, /敲站務室的門/)).toBeVisible();
  await expect(page.locator('.pz-frame')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('ink 分支劇情：# 謎題 解開才出現選項，# 先選 的一直都在', async ({ page }) => {
  test.setTimeout(90_000);
  const cfg = await makeBomb(page);
  const errors = await openTool(page, 'ink-story');
  await page
    .locator('textarea')
    .first()
    .fill(
      '桌上放著一顆炸彈。 # 謎題: 炸彈\n+ [走出去] 你活著走出來了。 # 結局: 平安\n+ [逃跑 # 先選] 你跑了。 # 結局: 逃跑\n- -> END\n',
    );
  await tab(page, '樣子');
  await page.getByRole('button', { name: '炸彈', exact: true }).click();
  await pickMine(page);
  /* 試玩：放好之後右邊馬上擋住 */
  await expect(btn(page, '逃跑')).toBeVisible();
  await expect(btn(page, '走出去')).toHaveCount(0);
  await openPlayer(page);
  await btn(page, '開始').click();
  await expect(btn(page, '逃跑')).toBeVisible();
  await expect(btn(page, '走出去')).toHaveCount(0);
  await solve(page, cfg);
  await btn(page, '走出去').click();
  await expect(page.locator('.is-end')).toContainText('平安');
  expect(errors).toEqual([]);
});

/* ---------- 魔法少女 ---------- */
test('魔法少女：一位的顏色、象徵、名字帶進寶石、道具、服裝、變身', async ({ page }) => {
  await openTool(page, 'magical-girl');
  await page.evaluate(() =>
    localStorage.setItem(
      'trpg-toolkit:magical-girl',
      JSON.stringify({
        state: {
          data: {
            team: [
              {
                name: '星野莉莉',
                title: '薄暮的魔法少女',
                call: '月亮啊',
                main: '#123456',
                sub: '#abcdef',
                hairColor: '#224466',
                charm: 'moon',
                hair: 'bob',
                dress: 'auto',
                weapon: 'staff',
              },
            ],
          },
        },
        version: 1,
      }),
    ),
  );
  for (const [tool, want] of [
    ['magic-gem', { color: '#123456', sub: '#abcdef', charm: 'moon', name: '星野莉莉的寶石' }],
    ['magic-wand', { main: '#123456', gem: '#123456', owner: '星野莉莉', phrase: '月亮啊' }],
    ['magic-outfit', { main: '#123456', hairColor: '#224466', name: '星野莉莉' }],
    ['henshin', { main: '#123456', shout: '月亮啊', title: '薄暮的魔法少女' }],
  ] as const) {
    const errors = await openTool(page, tool);
    await btn(page, '帶入魔法少女').click();
    await page
      .getByTestId('my-magic')
      .getByRole('button', { name: /星野莉莉/ })
      .first()
      .click();
    await expect.poll(() => saved(page, tool)).toMatchObject(want);
    expect(errors).toEqual([]);
  }
});

/* ---------- 頭像 ↔ 全身立繪 ---------- */
test('扁平風頭像、全身立繪互相拿臉', async ({ page }) => {
  let errors = await openTool(page, 'flat-avatar');
  await page.getByTestId('avatar-roll').click();
  await expect.poll(() => saved(page, 'flat-avatar')).not.toBeNull();
  const head = (await saved(page, 'flat-avatar')).now;
  expect(errors).toEqual([]);
  errors = await openTool(page, 'full-figure');
  const body = (await saved(page, 'full-figure'))?.now;
  await btn(page, '用扁平風頭像的臉').click();
  await page.getByTestId('shared-heads').getByRole('button').first().click();
  await expect
    .poll(async () => (await saved(page, 'full-figure')).now)
    .toMatchObject({
      look: { bangs: head.look.bangs, eyeL: head.look.eyeL, hat: head.look.hat },
      colors: { hair: head.colors.hair, skin: head.colors.skin },
      ...(body ? { wear: { top: body.wear.top } } : {}),
    });
  expect(errors).toEqual([]);
  await page.getByTestId('figure-roll').click();
  await page.waitForTimeout(800);
  const figure = (await saved(page, 'full-figure')).now;
  errors = await openTool(page, 'flat-avatar');
  await btn(page, '用全身立繪的臉').click();
  await page.getByTestId('shared-heads').getByRole('button').first().click();
  await expect
    .poll(async () => (await saved(page, 'flat-avatar')).now)
    .toMatchObject({ look: { bangs: figure.look.bangs }, colors: { hair: figure.colors.hair } });
  expect(errors).toEqual([]);
});
