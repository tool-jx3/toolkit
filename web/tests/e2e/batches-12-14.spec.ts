/** 第十二～十四批（18 個）：畫面上做得到的事、玩家的 HTML 真的玩一次、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { makeJugs } from '../../src/tools/jug-puzzle/rules';
import { DIRS, fullRoute, makeMaze } from '../../src/tools/maze-walk/rules';
import { makePotion } from '../../src/tools/potion-puzzle/rules';
import { makeTruth } from '../../src/tools/truth-puzzle/rules';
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
/** 點了之後畫布會變 */
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(async () => (await canvasPrint(page, id)) !== before, id).toBe(true);
}
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true });
  await f.fill(String(value));
  await f.blur();
}
async function choose(page: Page, testId: string, option: string) {
  await page.getByTestId(testId).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
/** 放一張小圖（紅底） */
async function putPhoto(page: Page) {
  const data = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 120;
    const g = c.getContext('2d')!;
    g.fillStyle = '#c02020';
    g.fillRect(0, 0, 200, 120);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '照片.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    });
}
async function isPdf(page: Page, testId: string) {
  await tab(page, '匯出');
  const pdf = await download(page, () => page.getByTestId(testId).click());
  expect((await bytesOf(pdf)).subarray(0, 5).toString()).toBe('%PDF-');
}
const root = (page: Page) => page.locator('.pz');
const won = (page: Page) => root(page).locator('[data-result="win"]');
const lost = (page: Page) => root(page).locator('[data-result="lose"]');

/* ---------- 第十二批：謎題 ---------- */
test('誰在說謊：HTML 裡沒有答案；答錯、答錯太多次、答對', async ({ page }) => {
  const errors = await openTool(page, 'truth-puzzle');
  await radio(page, '題目');
  await changes(page, 'truth-canvas', () => page.getByTestId('truth-next').click());
  await setNumber(page, '題號', 1);
  await changes(page, 'truth-canvas', () => radio(page, '解答'));
  const html = await openPlayerHtml(page, 'truth-html');
  expect(html).not.toContain('慢慢放下手裡的茶杯');
  const t = makeTruth({ mode: 'culprit', level: 'easy', people: 5, lies: 2, seed: 1 });
  const cards = root(page).locator('.tp-card');
  const go = button(page, '就是這樣');
  await button(page, '聽他們說').click();
  await expect(cards).toHaveCount(5);
  await expect(go).toBeDisabled();
  const wrong = (t.answer.who + 1) % 5;
  for (let n = 0; n < 2; n++) {
    await cards.nth(wrong).click();
    await go.click();
    await expect(root(page)).toContainText(`還能答錯 ${1 - n} 次`);
  }
  await go.click();
  await expect(lost(page)).toBeVisible();
  await button(page, '再試一次').click();
  await button(page, '聽他們說').click();
  await cards.nth(t.answer.who).click();
  await go.click();
  await expect(won(page)).toContainText('慢慢放下手裡的茶杯');
  expect(errors).toEqual([]);
});

test('挖洞密信：少了字會說、換成亂字、PDF；用方向鍵把紙板對準', async ({ page }) => {
  const errors = await openTool(page, 'hole-letter');
  await radio(page, '疊起來');
  await page.getByTestId('hole-secret').fill('不要相信鯨魚');
  await expect(page.getByText(/鯨/).nth(1)).toBeVisible();
  await changes(page, 'hole-canvas', () => radio(page, '一整片亂字'));
  await changes(page, 'hole-canvas', () => page.getByTestId('hole-next').click());
  await isPdf(page, 'hole-pdf');
  await openPlayerHtml(page, 'hole-html');
  await button(page, '攤開信紙').click();
  const mask = button(page, '紙板');
  await button(page, '轉半圈').click();
  await mask.focus();
  for (let i = 0; i < 21; i++) await page.keyboard.press('ArrowLeft');
  for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowUp');
  await expect(root(page)).toContainText('洞裡的字連成了一句話');
  await button(page, '把紙板拿開').click();
  await expect(root(page)).not.toContainText('洞裡的字連成了一句話');
  expect(errors).toEqual([]);
});

test('調藥推理：調錯寫出對了幾樣，照配方調對；次數用完', async ({ page }) => {
  const errors = await openTool(page, 'potion-puzzle');
  await radio(page, '紀錄');
  await changes(page, 'potion-canvas', () => page.getByTestId('potion-next').click());
  await setNumber(page, '題號', 1);
  await setNumber(page, '可以調幾次', 2);
  await openPlayerHtml(page, 'potion-html');
  const { recipe } = makePotion({ kinds: 6, slots: 4, repeat: false, seed: 1 });
  const items = root(page).locator('.pp-item');
  const brew = async (list: readonly number[]) => {
    for (const i of list) await items.nth(i).click();
    await button(page, '攪拌').click();
  };
  const swapped = [recipe[1]!, recipe[0]!, recipe[2]!, recipe[3]!];
  await button(page, '捲起袖子').click();
  await brew(swapped);
  await expect(root(page)).toContainText('2 樣完全對');
  await expect(root(page)).toContainText('2 樣順序不對');
  await expect(items.first()).toBeEnabled();
  await brew(swapped);
  await expect(lost(page)).toBeVisible();
  await button(page, '再試一次').click();
  await button(page, '捲起袖子').click();
  await brew(recipe);
  await expect(won(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('電梯面板：順序的提醒；每一層的樣子；照順序按到隱藏的樓層', async ({ page }) => {
  await page.clock.install();
  const errors = await openTool(page, 'elevator-panel');
  await page.getByTestId('elevator-order').fill('3, 99');
  await expect(page.getByText(/99/).last()).toBeVisible();
  await page.getByTestId('elevator-order').fill('3, 2, B1');
  await radio(page, '樓層介紹');
  await changes(page, 'elevator-canvas', () => radio(page, '面板'));
  const html = await openPlayerHtml(page, 'elevator-html');
  expect(html).not.toContain('所有的東西都是反的');
  await button(page, '走進電梯').click();
  const press = async (name: string) => {
    await button(page, `${name} 樓`).click();
    await page.clock.runFor(6000);
  };
  await press('8');
  await expect(root(page)).toContainText('響到第三聲');
  for (const f of ['3', '2']) {
    await press(f);
    await expect(root(page)).toContainText(`現在在 ${f} 樓`);
  }
  await button(page, 'B1 樓').click();
  await expect(async () => {
    await page.clock.runFor(1000);
    await expect(root(page)).toContainText('所有的東西都是反的', { timeout: 200 });
  }).toPass();
  await button(page, '走出電梯').click();
  await expect(won(page)).toBeVisible();
  expect(errors).toEqual([]);
});

const MAZE = { cols: 6, rows: 6, loops: 25, notes: 3, keys: 1, seed: 1 };
test('第一人稱迷宮：沒鑰匙打不開門；照路線走到出口；手機寬度', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await openTool(page, 'maze-walk');
  await radio(page, '主持人的地圖');
  await changes(page, 'maze-canvas', () => radio(page, '空白地圖'));
  await changes(page, 'maze-canvas', () => page.getByTestId('maze-next').click());
  await setNumber(page, '題號', 1);
  await openPlayerHtml(page, 'maze-html');
  await button(page, '走進去').click();
  await expect(page.getByRole('img', { name: '地圖' })).toBeVisible();
  const m = makeMaze(MAZE);
  let face = m.face;
  const move = async (from: number, to: number) => {
    const dir = DIRS.findIndex(([x, y]) => from + x + y * m.w === to);
    while (face !== dir) {
      const right = (dir - face + 4) % 4 < 3;
      face = (face + (right ? 1 : 3)) % 4;
      await page.keyboard.press(right ? 'ArrowRight' : 'ArrowLeft');
      await expect(root(page)).toHaveAttribute('data-face', String(face));
    }
    await page.keyboard.press('ArrowUp');
  };
  const walk = async (path: readonly number[]) => {
    for (const [i, to] of path.slice(1).entries()) {
      await move(path[i]!, to);
      await expect(root(page)).toHaveAttribute('data-at', String(to));
    }
  };
  const path = fullRoute(m);
  /* 先直接走到門前：門鎖著 */
  const straight = fullRoute({ ...m, keys: [] });
  if (!straight.includes(m.keys[0]!)) {
    await walk(straight);
    await move(m.gate, m.exit);
    await expect(root(page)).toContainText('門鎖著');
    await walk([...straight].reverse());
  }
  await walk(path);
  await move(m.gate, m.exit);
  await expect(won(page)).toContainText('黎明前的樹林');
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
test('第一人稱迷宮：不給地圖、限時', async ({ page }) => {
  await page.clock.install();
  const errors = await openTool(page, 'maze-walk');
  await page.getByRole('radio', { name: /不給|沒有/ }).click();
  await setNumber(page, '限時', 30);
  await openPlayerHtml(page, 'maze-html');
  await button(page, '走進去').click();
  await expect(page.getByRole('img', { name: '地圖' })).toHaveCount(0);
  await button(page, '左轉').click();
  await page.clock.runFor(31_000);
  await expect(lost(page)).toContainText('火把滅了');
  expect(errors).toEqual([]);
});

test('倒水謎題：倒不出來會說；照解法倒對；次數用完', async ({ page }) => {
  const errors = await openTool(page, 'jug-puzzle');
  await radio(page, '題目');
  await changes(page, 'jug-canvas', () => page.getByTestId('jug-next').click());
  await setNumber(page, '題號', 1);
  const j = makeJugs({ kind: 'closed', count: 3, level: 'normal', seed: 1 });
  await setNumber(page, '能多倒幾次', 1);
  await openPlayerHtml(page, 'jug-html');
  const jugs = root(page).locator('.jp-jug');
  const tip = async (a: number, b: number) => {
    await jugs.nth(a).click();
    await jugs.nth(b).click();
  };
  await button(page, '捲起袖子').click();
  await tip(j.steps[0]!.a, j.steps[0]!.b);
  await button(page, '退一步').click();
  for (const s of j.steps) await tip(s.a, s.b);
  await expect(won(page)).toBeVisible();
  await button(page, '再試一次').click();
  await button(page, '捲起袖子').click();
  /* 來回倒到次數用完 */
  const { a, b } = j.steps[0]!;
  for (let n = 0; n < j.steps.length + 1; n++) await (n % 2 ? tip(b, a) : tip(a, b));
  await expect(lost(page)).toBeVisible();
  expect(errors).toEqual([]);
});
test('倒水謎題：開場圖跟著樣子換，可以不放', async ({ page }) => {
  const errors = await openTool(page, 'jug-puzzle');
  const art = page.locator('.pz-scene .pz-art');
  await expect(art).toHaveCount(1);
  const first = await art.innerHTML();
  await radio(page, '藥瓶');
  await expect.poll(async () => (await art.innerHTML()) !== first).toBe(true);
  await tab(page, '文字');
  await expect(page.getByTestId('opening')).toContainText('煉金工作室');
  await page.getByTestId('opening').click();
  await page.getByRole('option', { name: '不放圖', exact: true }).click();
  await expect(page.locator('.pz-cover')).toBeVisible();
  await expect(art).toHaveCount(0);
  expect(errors).toEqual([]);
});
test('倒水謎題：自己寫的大小倒不出來時有提醒', async ({ page }) => {
  const errors = await openTool(page, 'jug-puzzle');
  await radio(page, '自己寫');
  await page.getByTestId('jug-sizes').fill('8, 4, 2');
  await setNumber(page, '要量出', 3);
  await expect(page.getByText(/倒不出|量不出/).first()).toBeVisible();
  expect(errors).toEqual([]);
});

/* ---------- 第十三批：道具 ---------- */
for (const [id, short, kind, option, field, text] of [
  ['ledger-prop', 'ledger', 'ledger-kind', '旅館登記簿', 'ledger-rows', '王小明｜302｜12/24'],
  ['rule-notice', 'notice', 'notice-look', '學校公告', 'notice-rules', '不要回頭\n\n快走'],
  ['menu-prop', 'menu', 'menu-look', '咖啡店黑板', 'menu-items', '# 主菜\n燉肉｜12'],
  ['mail-prop', 'mail', 'mail-kind', '電報', 'mail-message', '速歸'],
  ['name-card', 'card', 'card-look', '日式直排', 'card-people', '王小明｜經理'],
] as const)
  test(`${id}：換一種會換整份範例，改字會重畫`, async ({ page }) => {
    const errors = await openTool(page, id);
    const input = page.getByTestId(field);
    const before = await input.inputValue();
    await changes(page, `${short}-canvas`, async () => {
      await page.getByTestId(kind).click();
      const list = page.getByRole('option');
      const same = list.filter({ hasText: option });
      await ((await same.count()) ? same.first() : list.nth(3)).click();
    });
    await expect(input).not.toHaveValue(before);
    await changes(page, `${short}-canvas`, () => input.fill(text));
    expect(errors).toEqual([]);
  });

test('規則怪談：塗黑的字不在 SVG 裡', async ({ page }) => {
  const errors = await openTool(page, 'rule-notice');
  await changes(page, 'notice-canvas', () =>
    page.getByTestId('notice-rules').fill('如果看到[[第三個人]]，不要說話\n+((快走))\n-可以開燈'),
  );
  await tab(page, '匯出');
  await radio(page, 'SVG');
  await button(page, '匯出 SVG').click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.svg$/);
  const svg = (await bytesOf(await download(page, () => link.click()))).toString('utf8');
  expect(svg).toContain('不要說話');
  expect(svg).not.toContain('第三個人');
  expect(errors).toEqual([]);
});

test('明信片與電報：自己的照片、郵戳的地點', async ({ page }) => {
  const errors = await openTool(page, 'mail-prop');
  await radio(page, '寫字的那面');
  await tab(page, '郵票');
  await changes(page, 'mail-canvas', () => page.getByTestId('mail-place').fill('月亮郵局'));
  await radio(page, '風景');
  await tab(page, '樣子');
  await changes(page, 'mail-canvas', () => putPhoto(page));
  expect(errors).toEqual([]);
});

test('名片：換一個人、背面、A4 的 PDF', async ({ page }) => {
  const errors = await openTool(page, 'name-card');
  await changes(page, 'card-canvas', () =>
    page.getByTestId('card-people').fill('王小明｜經理\n李小華｜店長'),
  );
  await changes(page, 'card-canvas', async () => {
    await page.getByTestId('card-who').click();
    await page.getByRole('option', { name: /李小華/ }).click();
  });
  await changes(page, 'card-canvas', () => radio(page, '背面'));
  await isPdf(page, 'card-pdf');
  expect(errors).toEqual([]);
});

test('撲克牌：看不懂的牌會說、重新發牌、牌型、整副牌的 PDF', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = await openTool(page, 'playing-cards');
  await page.getByTestId('cards-hand').fill('♠A 紅心10 龍');
  await expect(page.getByText('看不懂：龍')).toBeVisible();
  await page.getByTestId('cards-hand').fill('SA SK SQ SJ S10');
  await expect(page.getByTestId('cards-below')).toContainText('皇家同花順');
  await radio(page, '發牌');
  await changes(page, 'cards-canvas', () => page.getByTestId('cards-next').click());
  await isPdf(page, 'cards-pdf');
  expect(errors).toEqual([]);
});

/* ---------- 第十四批：畫面與現場 ---------- */
test('剪影背景：換一張、拖太陽、換時間；復原、專案檔', async ({ page }) => {
  const errors = await openTool(page, 'scene-backdrop');
  await changes(page, 'backdrop-canvas', () => page.getByTestId('backdrop-next').click());
  await changes(page, 'backdrop-canvas', async () => {
    const sun = page.getByRole('group', { name: '太陽或月亮的位置' }).getByRole('button');
    const b = (await sun.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 - 90, b.y + b.height / 2 + 20, { steps: 5 });
    await page.mouse.up();
  });
  const seed = page.getByRole('spinbutton', { name: '第幾張' });
  await seed.fill('77');
  await seed.blur();
  const menu = button(page, '專案');
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await readFile(await file.path());
  await page.getByRole('button', { name: '復原' }).click();
  await expect(seed).not.toHaveValue('77');
  await page.getByRole('button', { name: '重做' }).click();
  await expect(seed).toHaveValue('77');
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(seed).not.toHaveValue('77');
  await menu.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles({ name: file.suggestedFilename(), mimeType: 'application/json', buffer });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(seed).toHaveValue('77');
  expect(errors).toEqual([]);
});

test('足跡：拖點、加點、加一條、換腳印；自己的地圖；透明的 PNG；復原', async ({ page }) => {
  const errors = await openTool(page, 'footprint-trail');
  const id = 'trail-canvas';
  const dots = page.getByRole('group', { name: '路線的點' }).getByRole('button');
  const n = await dots.count();
  await changes(page, id, async () => {
    const b = (await dots.last().boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x - 60, b.y - 40, { steps: 5 });
    await page.mouse.up();
  });
  await page.getByRole('button', { name: /加一個點/ }).click();
  await expect(dots).toHaveCount(n + 1);
  await page.getByRole('button', { name: '復原' }).click();
  await expect(dots).toHaveCount(n);
  await changes(page, id, async () => {
    await page.getByTestId('trail-print').click();
    await expect(page.getByRole('option')).toHaveCount(17);
    await page.getByRole('option').nth(12).click();
  });
  await changes(page, id, () => page.getByRole('button', { name: /加一條/ }).click());
  await tab(page, '地面');
  await changes(page, id, () => putPhoto(page));
  await page.getByRole('switch', { name: '連地面一起匯出' }).setChecked(false);
  await tab(page, '匯出');
  await button(page, '匯出 PNG').click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.png$/, { timeout: 20_000 });
  const png = await bytesOf(await download(page, () => link.click()));
  const clear = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let k = 0;
    for (let i = 3; i < d.length; i += 4) if (!d[i]) k++;
    return k / (d.length / 4);
  }, png.toString('base64'));
  expect(clear).toBeGreaterThan(0.5);
  expect(clear).toBeLessThan(1);
  expect(errors).toEqual([]);
});

/** 停住、回到開頭 */
async function hold(page: Page) {
  const stop = page.getByRole('button', { name: '暫停' });
  if (await stop.count()) await stop.click();
  await page.getByRole('button', { name: '回到開頭' }).click();
}
test('遊戲標題畫面：會動；四種畫面、自己的圖；匯出動圖', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'title-screen');
  const id = 'title-canvas';
  await changes(page, id, () => page.waitForTimeout(400));
  await hold(page);
  await page.waitForTimeout(200);
  for (const name of ['讀取進度', '結局', '遊戲結束', '標題選單'])
    await changes(page, id, () => radio(page, name));
  await changes(page, id, () => page.getByTestId('title-list').fill('開始\n離開'));
  await tab(page, '畫面');
  await changes(page, id, () => putPhoto(page));
  /* 淡入：開頭是黑的 */
  await changes(page, id, () => page.getByRole('switch', { name: '從黑畫面淡入' }).click());
  await setNumber(page, '一輪幾秒', 2);
  await tab(page, '匯出');
  await radio(page, 'GIF');
  await page.getByRole('button', { name: /匯出 GIF/ }).click();
  const link = page.getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.gif$/, { timeout: 90_000 });
  const bytes = await bytesOf(await download(page, () => link.click()));
  expect(bytes.subarray(0, 4).toString()).toBe('GIF8');
  /* 圖形控制區塊：一格一個 */
  let frames = 0;
  for (let i = 0; i < bytes.length - 3; i++)
    if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 4) frames++;
  expect(frames).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});

test('道具與怪物卡：加一張、換種類、圖片、貼上一整批、PDF', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = await openTool(page, 'item-card');
  const id = 'item-canvas';
  const list = page.getByTestId('item-list');
  await expect(list).toContainText('夜鳴短劍');
  await changes(page, id, () => choose(page, 'item-kind', '線索'));
  await changes(page, id, () => page.getByTestId('item-stats').fill('射程｜30 公尺'));
  await changes(page, id, () => putPhoto(page));
  await changes(page, id, () => button(page, '加一張').click());
  await expect(page.getByText('6 張卡片')).toBeVisible();
  await tab(page, '整疊');
  await page.getByTestId('item-paste').fill('鐵盾\t防具\tAC｜+2\t很重\t\n繩子\t雜物');
  await page.getByRole('button', { name: /^加 2 張/ }).click();
  await tab(page, '卡片');
  await expect(page.getByText('8 張卡片')).toBeVisible();
  await expect(list).toContainText('鐵盾');
  await isPdf(page, 'item-pdf');
  expect(errors).toEqual([]);
});

test('卜卦與擲筊：擲一次、指定結果、六十四卦、符文、意思不寫在圖上', async ({ page }) => {
  const errors = await openTool(page, 'divination');
  const id = 'fate-canvas';
  const below = page.getByTestId('fate-below');
  await changes(page, id, () => page.getByTestId('fate-next').click());
  await page.getByRole('combobox', { name: '最後一次' }).click();
  await page.getByRole('option', { name: '笑筊' }).click();
  await expect(below).toContainText('笑筊');
  await changes(page, id, () => radio(page, '易經'));
  await changes(page, id, () => page.getByTestId('fate-next').click());
  await page.getByRole('combobox', { name: '哪一卦' }).click();
  await page.getByRole('option', { name: /地天泰/ }).click();
  await expect(below).toContainText('沒有變爻');
  await page.getByRole('combobox', { name: '初九' }).click();
  await page.getByRole('option', { name: '陽，會變' }).click();
  await expect(below).toContainText('變爻：初九');
  await tab(page, '匯出');
  await expect(page.getByRole('textbox', { name: '結果的文字' })).toHaveValue(
    /第 11 卦　地天泰[\s\S]*第 46 卦　地風升/,
  );
  await tab(page, '問事');
  await changes(page, id, () => radio(page, '盧恩符文'));
  await radio(page, '1 顆');
  await page.getByRole('combobox', { name: '回答' }).click();
  await page.getByRole('option', { name: '費胡，倒著' }).click();
  await expect(below).toHaveText('費胡（倒著）');
  await changes(page, id, () => page.getByRole('switch', { name: '把意思寫在圖上' }).click());
  expect(errors).toEqual([]);
});

/** 今天固定在 2026-12-23，日期才不會變 */
const TODAY = new Date('2026-12-23T12:00:00+08:00');
test('約團時段：傳連結 → 玩家勾 → 貼回來 → 看哪天人最齊', async ({ page, context }) => {
  test.setTimeout(60_000);
  await page.clock.setFixedTime(TODAY);
  const errors = await openTool(page, 'time-poll');
  await button(page, '12 月 24 日').click();
  await button(page, '加一個時段').click();
  await box(page, '第 3 個時段').fill('早上');
  await page.getByTestId('poll-link').click();
  const url = await page
    .getByTestId('poll-link-dialog')
    .getByRole('textbox', { name: '連結' })
    .inputValue();
  await page.keyboard.press('Escape');

  const player = await context.newPage();
  await player.goto(url);
  const cells = player.getByTestId('poll-grid').locator('td button');
  await expect(cells).toHaveCount(30);
  /* 按住拖過三天的下午 */
  const at = async (i: number) => {
    const b = (await cells.nth(i).boundingBox())!;
    return [b.x + b.width / 2, b.y + b.height / 2] as const;
  };
  await player.mouse.move(...(await at(0)));
  await player.mouse.down();
  await player.mouse.move(...(await at(3)), { steps: 4 });
  await player.mouse.move(...(await at(6)), { steps: 4 });
  await player.mouse.up();
  for (const i of [0, 3, 6]) await expect(cells.nth(i)).toHaveAccessibleName(/：可以$/);
  await player.getByRole('radio', { name: /也許/ }).click();
  await player.getByRole('button', { name: '12/27（日）整天塗成也許' }).click();
  /* 重新整理，填到一半的還在 */
  await player.getByRole('textbox', { name: '你的名字' }).fill('阿哲');
  await player.reload();
  await expect(player.getByRole('textbox', { name: '你的名字' })).toHaveValue('阿哲');
  await expect(cells.nth(9)).toHaveAccessibleName(/：也許$/);
  const reply = player.getByRole('textbox', { name: '要貼回去的文字' });
  const first = await reply.inputValue();
  expect(first).toContain('12/24（四）下午');

  await tab(page, '收回覆');
  const paste = page.getByTestId('poll-paste');
  const take = page.getByTestId('poll-take');
  await paste.fill('大家好');
  await take.click();
  await expect(page.getByText(/沒有找到回覆的代碼/)).toBeVisible();
  await changes(page, 'poll-canvas', async () => {
    await paste.fill(`阿哲 今天 20:14\n${first}`);
    await take.click();
  });
  await expect(page.getByText('加了 阿哲。')).toBeVisible();
  await expect(page.getByTestId('poll-below')).toContainText('最齊的是 12/24（四） 下午');
  /* 同一個人改了再貼一次：更新，不會多一個人 */
  await player.getByRole('radio', { name: /不行/ }).click();
  await player.getByRole('button', { name: '12/24（四）整天塗成不行' }).click();
  await paste.fill(await reply.inputValue());
  await take.click();
  await expect(page.getByText('更新了 阿哲。')).toBeVisible();
  await expect(page.getByText('1 個人')).toBeVisible();
  await expect(page.getByTestId('poll-below')).toContainText('最齊的是 12/25（五） 下午');
  /* 少了他不開團：他不行的時段劃掉 */
  await changes(page, 'poll-canvas', () =>
    page.getByRole('switch', { name: '少了這個人不開團' }).click(),
  );
  expect(errors).toEqual([]);
});
test('約團時段：連結不完整會說；手機寬度的填寫頁不會橫向捲動', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(TODAY);
  const errors = await openTool(page, 'time-poll');
  await page.getByTestId('poll-link').click();
  const url = await page
    .getByTestId('poll-link-dialog')
    .getByRole('textbox', { name: '連結' })
    .inputValue();
  await page.goto('about:blank');
  await page.goto(url.slice(0, -12));
  await expect(page.getByTestId('poll-below')).toContainText('讀不出來');
  await page.goto('about:blank');
  await page.goto(url);
  await expect(page.getByTestId('poll-form')).toBeVisible();
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

for (const id of [
  'truth-puzzle',
  'hole-letter',
  'potion-puzzle',
  'elevator-panel',
  'maze-walk',
  'jug-puzzle',
  'ledger-prop',
  'rule-notice',
  'menu-prop',
  'mail-prop',
  'name-card',
  'playing-cards',
  'scene-backdrop',
  'footprint-trail',
  'item-card',
  'divination',
])
  test.describe(`${id} 的畫面`, () => {
    visualTests(id);
  });
test.describe('title-screen 的畫面', () => {
  visualTests('title-screen', hold);
});
test.describe('time-poll 的畫面', () => {
  test.beforeEach(({ page }) => page.clock.setFixedTime(TODAY));
  visualTests('time-poll', async (page) => {
    await tab(page, '收回覆');
    await page.getByTestId('poll-sample').click();
  });
});
