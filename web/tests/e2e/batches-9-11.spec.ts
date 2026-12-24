/** 第九～十一批（18 個）：畫面上做得到的事、玩家的 HTML 真的玩一次、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { weighTree } from '../../src/tools/balance-puzzle/rules';
import { answerOf, parseMelody } from '../../src/tools/melody-puzzle/rules';
import { makeSlide } from '../../src/tools/slide-puzzle/rules';
import { makeLights } from '../../src/tools/tile-lights/rules';
import {
  bytesOf,
  canvasPrint,
  download,
  nextStep,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** 點了之後畫布會變 */
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(() => canvasPrint(page, id)).not.toBe(before);
}
/** 改一個數字欄 */
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true });
  await f.fill(String(value));
  await f.blur();
}
/** 換下拉選單 */
async function choose(page: Page, testId: string, option: string) {
  await page.getByTestId(testId).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
/** 一張小圖（紅底） */
const photo = async (page: Page) =>
  Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 120;
      const g = c.getContext('2d')!;
      g.fillStyle = '#c02020';
      g.fillRect(0, 0, 200, 120);
      g.fillStyle = '#000';
      g.fillRect(20, 20, 60, 60);
      return c.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );
const root = (page: Page) => page.locator('.pz');
const won = (page: Page) => root(page).locator('[data-result="win"]');

/* ---------- 第九批：謎題 ---------- */
const SLIDE = { size: 6, level: 'normal', stones: 0, seed: 1 } as const;
/** 照解法用方向鍵滑 */
async function solveSlide(page: Page) {
  const s = makeSlide(SLIDE);
  const pieces = root(page).locator('.sl-piece');
  for (const { block, by } of s.steps) {
    const h = s.blocks[block]!.dir === 'h';
    await pieces.nth(block).focus();
    for (let n = 0; n < Math.abs(by); n++)
      await page.keyboard.press(
        h ? (by > 0 ? 'ArrowRight' : 'ArrowLeft') : by > 0 ? 'ArrowDown' : 'ArrowUp',
      );
  }
}
test('滑塊機關：照解答滑得出去；拖著滑、退一步、步數用完', async ({ page }) => {
  const errors = await openTool(page, 'slide-puzzle');
  const s = makeSlide(SLIDE);
  await expect(page.getByTestId('slide-below')).toHaveText(`最少 ${s.steps.length} 步。`);
  await setNumber(page, '能多走幾步', 1);
  await openPlayerHtml(page, 'slide-html');
  await button(page, '開始').click();
  await expect(root(page)).toContainText(`還能滑 ${s.steps.length + 1} 次`);
  /* 第一步用拖的，再退回去 */
  const first = s.steps[0]!;
  const b = s.blocks[first.block]!;
  const piece = root(page).locator('.sl-piece').nth(first.block);
  const label = await piece.getAttribute('aria-label');
  const box = (await piece.boundingBox())!;
  const cell = (await root(page).locator('.sl-area').boundingBox())!.width / 6;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  const by = first.by * cell;
  await page.mouse.move(b.dir === 'h' ? x + by : x, b.dir === 'v' ? y + by : y, { steps: 5 });
  await page.mouse.up();
  await expect(piece).not.toHaveAttribute('aria-label', label!);
  await button(page, '退一步').click();
  await expect(piece).toHaveAttribute('aria-label', label!);
  await solveSlide(page);
  await expect(won(page)).toBeVisible();
  await button(page, '再試一次').click();
  await button(page, '開始').click();
  /* 兩塊來回滑到步數用完 */
  const moves = s.blocks.flatMap((k, i) => (i ? [{ k, i }] : []));
  for (let n = 0; n < 60; n++) {
    if (await root(page).locator('[data-result]').count()) break;
    for (const { k, i } of moves) {
      const e = root(page).locator('.sl-piece').nth(i);
      if (!(await e.count())) break;
      await e
        .press(
          k.dir === 'h' ? (n % 2 ? 'ArrowLeft' : 'ArrowRight') : n % 2 ? 'ArrowUp' : 'ArrowDown',
          { timeout: 400 },
        )
        .catch(() => undefined);
    }
  }
  await expect(root(page).locator('[data-result="lose"]')).toBeVisible();
  expect(errors).toEqual([]);
});
test('滑塊機關：換一題、樣子、解答都會重畫；手機寬度玩得動', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await openTool(page, 'slide-puzzle');
  await radio(page, '題目');
  await changes(page, 'slide-canvas', () => page.getByTestId('slide-next').click());
  await changes(page, 'slide-canvas', () => radio(page, '解答'));
  await changes(page, 'slide-canvas', () => radio(page, '停車場'));
  await openPlayerHtml(page, 'slide-html');
  await button(page, '開始').click();
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('石板機關：照解答按完就開；重來、限時', async ({ page }) => {
  await page.clock.install();
  const errors = await openTool(page, 'tile-lights');
  await setNumber(page, '限時', 30);
  await openPlayerHtml(page, 'tile-html');
  const s = makeLights({
    cols: 4,
    rows: 4,
    holes: 0,
    link: 'cross',
    level: 'normal',
    lit: true,
    seed: 1,
  });
  const cells = root(page).locator('.tl-cell');
  await button(page, '開始').click();
  await cells.nth(0).click();
  await expect(root(page)).toContainText('按了 1 次');
  await button(page, '重來').click();
  await expect(root(page)).toContainText('按了 0 次');
  for (const i of s.press) await cells.nth(i).click();
  await page.clock.runFor(1000);
  await expect(won(page)).toBeVisible();
  await button(page, '再試一次').click();
  await button(page, '開始').click();
  await expect(root(page)).toContainText('剩下');
  await page.clock.runFor(32_000);
  await expect(root(page).locator('[data-result="lose"]')).toBeVisible();
  expect(errors).toEqual([]);
});
test('石板機關：連動、欄列、缺格都會換題目', async ({ page }) => {
  const errors = await openTool(page, 'tile-lights');
  await radio(page, '題目');
  await changes(page, 'tile-canvas', () => page.getByTestId('tile-next').click());
  await page.getByTestId('tile-link').click();
  const options = page.getByRole('option');
  await expect(options).toHaveCount(4);
  await changes(page, 'tile-canvas', () => options.nth(2).click());
  await changes(page, 'tile-canvas', () => radio(page, '解答'));
  expect(errors).toEqual([]);
});

test('旋律謎題：彈對才看得到線索，原始碼裡沒有；彈錯會說；下載音檔', async ({ page }) => {
  const errors = await openTool(page, 'melody-puzzle');
  await page.getByTestId('melody-score').fill('1 #1 2 5, | 3 - x');
  await expect(page.getByText('看不懂，先略過：x')).toBeVisible();
  await expect(page.getByTestId('melody-below')).toContainText('5 個音');
  await tab(page, '玩家');
  await page.getByRole('textbox', { name: '彈對之後' }).fill('鑰匙在鐘擺後面');
  await tab(page, '匯出');
  const mp3 = await download(page, () => page.getByTestId('melody-audio').click());
  expect((await bytesOf(mp3)).length).toBeGreaterThan(5000);
  const html = await openPlayerHtml(page, 'melody-html');
  expect(html).not.toContain('鑰匙在鐘擺後面');
  expect(html).not.toContain('60-61-62');
  const midi = answerOf(parseMelody('1 #1 2 5, 3'), 'C');
  await button(page, '走近鋼琴').click();
  const keys = root(page).locator('.mp-key');
  const names = await keys.evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')));
  const c4 = names.indexOf('C4 鍵');
  const play = async (list: number[]) => {
    for (const m of list) await keys.nth(c4 + m - 60).press('Enter');
  };
  await play([60, 60, 60, 60, 60]);
  await expect(root(page)).toContainText('好像不太對', { timeout: 15_000 });
  await button(page, '從頭彈').click();
  await play(midi);
  await expect(won(page)).toContainText('鑰匙在鐘擺後面', { timeout: 15_000 });
  expect(errors).toEqual([]);
});
test('旋律謎題：四種譜都畫得出來，沒有音的時候不能下載', async ({ page }) => {
  const errors = await openTool(page, 'melody-puzzle');
  await radio(page, '五線譜');
  for (const v of ['簡譜', '符號譜', '對照表'])
    await changes(page, 'melody-canvas', () => radio(page, v));
  await page.getByTestId('melody-score').fill('0 0');
  await tab(page, '匯出');
  await expect(page.getByTestId('melody-audio')).toBeDisabled();
  await expect(page.getByTestId('melody-html')).toBeDisabled();
  expect(errors).toEqual([]);
});

/** 玩家網頁上的一格 */
const square = (page: Page, i: number) => root(page).locator('.bg-cell').nth(i);
test('棋局道具：玩家走對殘局；走錯會回去', async ({ page }) => {
  const errors = await openTool(page, 'board-game');
  await openPlayerHtml(page, 'board-html');
  await button(page, '坐下來').click();
  await square(page, 52).click();
  await expect(root(page)).toContainText('選了白后');
  await square(page, 36).click();
  await expect(root(page)).toContainText('棋子自己滑回了原位');
  await square(page, 52).click();
  await square(page, 4).click();
  await expect(root(page)).toContainText('對手走了', { timeout: 5000 });
  await square(page, 60).click();
  await square(page, 4).click();
  await expect(won(page)).toBeVisible({ timeout: 5000 });
  expect(errors).toEqual([]);
});
test('棋局道具：擺棋、記號、讀 FEN、錄走法，錄的走法玩得到', async ({ page }) => {
  const errors = await openTool(page, 'board-game');
  await radio(page, '盤面');
  const cell = (i: number) => page.locator(`[data-cell="${i}"]`);
  await button(page, '清空').click();
  await button(page, '白車').click();
  await changes(page, 'board-canvas', () => cell(56).click());
  await expect(cell(56)).toHaveAccessibleName(/白車/);
  await button(page, '圈').click();
  await changes(page, 'board-canvas', () => cell(0).click());
  await page.getByTestId('board-fen').fill('亂寫');
  await button(page, '讀進來').click();
  await expect(page.getByText('讀不懂，這不是西洋棋的盤面').first()).toBeVisible();
  await page.getByTestId('board-fen').fill('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  await button(page, '讀進來').click();
  await expect(cell(4)).toHaveAccessibleName(/黑王/);
  await tab(page, '走法');
  await cell(56).click();
  await cell(0).click();
  await expect(page.getByTestId('board-moves').getByRole('listitem')).toHaveText([/a1→a8/]);
  await openPlayerHtml(page, 'board-html');
  await button(page, '坐下來').click();
  await square(page, 56).click();
  await square(page, 0).click();
  await expect(won(page)).toBeVisible({ timeout: 5000 });
  expect(errors).toEqual([]);
});
test('棋局道具：圍棋、象棋、將棋都換得過去，將棋打入手上的棋子', async ({ page }) => {
  const errors = await openTool(page, 'board-game');
  await radio(page, '盤面');
  for (const kind of ['象棋', '圍棋', '將棋'])
    await changes(page, 'board-canvas', () => radio(page, kind));
  await openPlayerHtml(page, 'board-html');
  await button(page, '坐下來').click();
  await root(page).locator('.bg-hand').click();
  await square(page, 13).click();
  await expect(won(page)).toBeVisible({ timeout: 5000 });
  expect(errors).toEqual([]);
});

for (const [way, name] of [
  ['pick', '挑自己的信'],
  ['code', '只輸入密碼'],
] as const)
  test(`秘匿信封：${name}，密碼不對打不開，原始碼裡沒有內容`, async ({ page }) => {
    const errors = await openTool(page, 'secret-letter');
    await page.getByTestId('letter-text').fill('你是兇手。\n不要讓別人知道。');
    await page.getByTestId('letter-code').fill('Ab 12');
    if (way === 'code') {
      await tab(page, '樣子');
      await radio(page, '只輸入密碼');
    }
    const html = await openPlayerHtml(page, 'letter-html');
    expect(html).not.toContain('你是兇手');
    expect(html).not.toContain('ab12');
    await button(page, '走近桌子').click();
    if (way === 'pick') {
      await expect(root(page).locator('.sl-env')).toHaveCount(3);
      await button(page, '林美惠的信').click();
    } else expect(html).not.toContain('陳志明');
    const code = root(page).getByRole('textbox', { name: '密碼' });
    await code.fill('W3XP');
    if (way === 'pick') {
      await code.press('Enter');
      await expect(root(page)).toContainText('密碼不對', { timeout: 15_000 });
    }
    await code.fill('ＡＢ１２');
    await code.press('Enter');
    await expect(root(page).locator('.sl-page')).toContainText('你是兇手', { timeout: 20_000 });
    await button(page, '收起來').click();
    await expect(root(page)).not.toContainText('你是兇手');
    expect(errors).toEqual([]);
  });
test('秘匿信封：密碼重複會提醒，信封和密碼表都畫得出來', async ({ page }) => {
  const errors = await openTool(page, 'secret-letter');
  await page.getByTestId('letter-code').fill('w3xp');
  await expect(page.getByText(/一樣/).first()).toBeVisible();
  await radio(page, '信封');
  await changes(page, 'letter-canvas', () => page.getByTestId('letter-name').fill('夏目澄'));
  await changes(page, 'letter-canvas', () => radio(page, '密碼表'));
  expect(errors).toEqual([]);
});

test('天平謎題：照主持人的秤法找得到；猜錯會輸', async ({ page }) => {
  const errors = await openTool(page, 'balance-puzzle');
  await openPlayerHtml(page, 'balance-html');
  await button(page, '走到桌前').click();
  const coin = (n: number): Locator =>
    root(page).getByRole('button', { name: new RegExp(`^${n} 號`) });
  let at: ReturnType<typeof weighTree>['next'][number] = weighTree(9, 'heavy');
  while (at && !('coin' in at)) {
    if (await button(page, '全部拿下來').isEnabled()) await button(page, '全部拿下來').click();
    for (const [list, side] of [
      [at.left, '放左盤'],
      [at.right, '放右盤'],
    ] as const)
      for (const n of list) {
        await coin(n).click();
        await button(page, side).click();
      }
    await button(page, '秤秤看').click();
    const text = (await root(page).getByRole('status').textContent())!;
    at = at.next[text.startsWith('左') ? 0 : text.startsWith('右') ? 1 : 2]!;
  }
  await expect(button(page, '秤秤看')).toBeDisabled();
  await coin((at as { coin: number }).coin).click();
  await button(page, '這枚是假的').click();
  await expect(won(page)).toBeVisible();
  await button(page, '再試一次').click();
  await button(page, '走到桌前').click();
  await coin(1).click();
  await button(page, '這枚是假的').click();
  await expect(root(page).locator('[data-result="lose"]')).toBeVisible();
  expect(errors).toEqual([]);
});

/* ---------- 第十批：文件與道具 ---------- */
test('證書與契約：五種樣子都不一樣，換過之後復原得回來', async ({ page }) => {
  const errors = await openTool(page, 'certificate');
  await page.getByTestId('certificate-title').fill('自己寫的標題');
  const seen = new Set([await canvasPrint(page, 'certificate-canvas')]);
  await page.getByTestId('certificate-style').click();
  const n = await page.getByRole('option').count();
  expect(n).toBe(5);
  await page.keyboard.press('Escape');
  for (let i = 1; i < n; i++) {
    await page.getByTestId('certificate-style').click();
    await changes(page, 'certificate-canvas', () => page.getByRole('option').nth(i).click());
    seen.add(await canvasPrint(page, 'certificate-canvas'));
  }
  expect(seen.size).toBe(5);
  for (let i = 1; i < n; i++) await page.getByRole('button', { name: '復原' }).click();
  await expect(page.getByTestId('certificate-title')).toHaveValue('自己寫的標題');
  expect(errors).toEqual([]);
});
test('醫療文件：四種文件、拖著標傷痕、加與刪', async ({ page }) => {
  const errors = await openTool(page, 'medical-file');
  await tab(page, '傷痕');
  const list = page.getByTestId('medical-marks');
  const handle = page.getByRole('button', { name: /^傷痕 1：/ });
  await changes(page, 'medical-canvas', async () => {
    await handle.focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
  });
  await changes(page, 'medical-canvas', () => page.getByRole('button', { name: /加一/ }).click());
  await expect(list).toContainText('5. ');
  await tab(page, '內容');
  for (const kind of ['病歷', '檢驗報告', '藥袋'])
    await changes(page, 'medical-canvas', () => radio(page, kind));
  expect(errors).toEqual([]);
});
test('網頁道具：五種頁面、手機尺寸、深色', async ({ page }) => {
  const errors = await openTool(page, 'browser-page');
  await page.getByTestId('page-kind').click();
  await expect(page.getByRole('option')).toHaveCount(5);
  await page.keyboard.press('Escape');
  for (let i = 1; i < 5; i++) {
    await page.getByTestId('page-kind').click();
    await changes(page, 'page-canvas', () => page.getByRole('option').nth(i).click());
  }
  await tab(page, '瀏覽器');
  await changes(page, 'page-canvas', () => radio(page, '手機'));
  await changes(page, 'page-canvas', () => page.getByRole('switch', { name: '深色' }).click());
  expect(errors).toEqual([]);
});
test('告示牌：六種牌子、圖示、破損', async ({ page }) => {
  const errors = await openTool(page, 'notice-sign');
  const kinds = page.getByRole('radiogroup', { name: '牌子' }).getByRole('radio');
  await expect(kinds).toHaveCount(6);
  for (let i = 1; i < 6; i++) await changes(page, 'sign-canvas', () => kinds.nth(i).click());
  await changes(page, 'sign-canvas', () => page.getByTestId('sign-title').fill('鎮長不在'));
  await tab(page, '樣子');
  await changes(page, 'sign-canvas', () =>
    page.getByRole('textbox', { name: '噴漆的字' }).fill('快逃'),
  );
  expect(errors).toEqual([]);
});
test('日曆道具：點日期做記號、寫字，月曆換成日曆紙，換紙不丟記號', async ({ page }) => {
  const errors = await openTool(page, 'calendar-prop');
  const days = page.getByRole('group', { name: '日期' });
  await tab(page, '記號');
  await changes(page, 'calendar-canvas', async () => {
    await days.getByRole('button', { name: '20 號' }).click();
    await choose(page, 'calendar-mark', '打叉');
  });
  await changes(page, 'calendar-canvas', () => page.getByTestId('calendar-note').fill('別出門'));
  await tab(page, '樣子');
  await changes(page, 'calendar-canvas', () => radio(page, '深色'));
  await tab(page, '日期');
  await changes(page, 'calendar-canvas', () => radio(page, '日曆紙'));
  await radio(page, '月曆');
  await tab(page, '記號');
  await expect(page.getByTestId('calendar-note')).toHaveValue('別出門');
  expect(errors).toEqual([]);
});
test('書封製作：六種書、自己的封面圖、整張展開的 PDF', async ({ page }) => {
  const errors = await openTool(page, 'book-cover');
  await page.getByTestId('book-kind').click();
  await expect(page.getByRole('option')).toHaveCount(6);
  await page.keyboard.press('Escape');
  for (let i = 1; i < 6; i++) {
    await page.getByTestId('book-kind').click();
    await changes(page, 'book-canvas', () => page.getByRole('option').nth(i).click());
  }
  for (const v of ['封面', '書脊', '整張展開'])
    await changes(page, 'book-canvas', () => radio(page, v));
  await page.getByTestId('book-kind').click();
  await page.getByRole('option').nth(1).click();
  await radio(page, '封面');
  await tab(page, '樣子');
  await changes(page, 'book-canvas', async () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles({ name: '封面.png', mimeType: 'image/png', buffer: await photo(page) }),
  );
  await tab(page, '匯出');
  const pdf = await download(page, () => page.getByRole('button', { name: /PDF/ }).click());
  expect((await bytesOf(pdf)).subarray(0, 5).toString()).toBe('%PDF-');
  expect(errors).toEqual([]);
});

/* ---------- 第十一批：現場用的 ---------- */
test('音效板：點、按鍵、Esc 停；改名字與按鍵；加自己的音檔', async ({ page }) => {
  const errors = await openTool(page, 'sound-board');
  const pads = page.getByTestId('sound-pads').getByRole('button');
  const pad = (name: string) => page.getByTestId('sound-pads').getByRole('button', { name });
  await expect(pads).toHaveCount(21);
  await pad('雷聲（7）').click();
  await expect(pad('雷聲（7）')).toHaveAttribute('data-on', '');
  await page.keyboard.press('Escape');
  await expect(pad('雷聲（7）')).not.toHaveAttribute('data-on', '');
  await expect(page.getByTestId('sound-stop')).toBeDisabled();
  await page.keyboard.press('7');
  await expect(pad('雷聲（7）')).toHaveAttribute('data-on', '');
  await page.getByTestId('sound-stop').click();
  /* 在欄位裡打字不會觸發 */
  await page.getByTestId('sound-name').fill('遠雷 7');
  await expect(pad('遠雷 7（7）')).not.toHaveAttribute('data-on', '');
  await page.getByRole('button', { name: '加一格' }).click();
  await expect(pads).toHaveCount(22);
  const wav = Buffer.alloc(44 + 8000);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + 8000, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(8000, 40);
  for (let i = 0; i < 8000; i++) wav[44 + i] = 128 + Math.round(90 * Math.sin(i / 4));
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '鐘塔.wav', mimeType: 'audio/wav', buffer: wav });
  await expect(pad('鐘塔')).toBeVisible();
  await tab(page, '匯出');
  const mp3 = await download(page, () => page.getByTestId('sound-audio').click());
  expect(mp3.suggestedFilename()).toBe('鐘塔.mp3');
  expect((await bytesOf(mp3)).length).toBeGreaterThan(5000);
  await page.reload();
  await expect(pad('鐘塔')).toBeVisible();
  await pad('鐘塔').click();
  await expect(pad('鐘塔')).toHaveAttribute('data-on', '');
  expect(errors).toEqual([]);
});

/** 存成專案檔、重設、開回來（沒有文字欄位的工具用） */
async function roundTrip(page: Page, reset: () => Promise<void>) {
  const menu = page.getByRole('button', { name: '專案', exact: true });
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await readFile(await file.path());
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await reset();
  await menu.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/octet-stream',
    buffer,
  });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
}
/** 天氣與彩光粒子：畫布上有東西的像素占多少 */
const painted = (page: Page) =>
  page.getByTestId('weather-canvas').evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n / (d.length / 4);
  });
test('天氣與彩光粒子：十二種天氣都畫得出來，匯出會動的 WebP；復原、專案檔', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'weather-overlay');
  const kinds = page.getByRole('radiogroup', { name: '天氣' }).getByRole('radio');
  await expect(kinds).toHaveCount(12);
  for (let i = 1; i < 12; i++) {
    await kinds.nth(i).click();
    await expect.poll(() => painted(page)).toBeGreaterThan(0.0003);
  }
  await roundTrip(page, () => expect(kinds.nth(11)).not.toBeChecked());
  await expect(kinds.nth(11)).toBeChecked();
  await nextStep(page);
  await kinds.nth(3).click();
  await page.getByRole('button', { name: '復原' }).click();
  await expect(kinds.nth(11)).toBeChecked();
  /* 小一點再匯出 */
  await tab(page, '畫面');
  await setNumber(page, '寬', 160);
  await setNumber(page, '高', 120);
  await setNumber(page, '一輪幾秒', 2);
  await tab(page, '匯出');
  await page.getByRole('button', { name: /匯出 WebP/ }).click();
  const link = page.getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.webp$/, { timeout: 60_000 });
  const bytes = await bytesOf(await download(page, () => link.click()));
  expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
  expect(bytes.includes('ANMF')).toBe(true);
  expect(errors).toEqual([]);
});

test('天氣與彩光粒子：七種彩光、配色、疊在自己的圖上、透明的 WebM', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'weather-overlay');
  const lights = page.getByRole('radiogroup', { name: '彩光' }).getByRole('radio');
  await expect(lights).toHaveCount(7);
  for (let i = 0; i < 7; i++) {
    await lights.nth(i).click();
    await expect.poll(() => painted(page)).toBeGreaterThan(0.002);
  }
  await lights.nth(0).click();
  await expect(page.getByRole('slider', { name: '色散' })).toBeVisible();
  await expect(page.getByRole('slider', { name: '風' })).toHaveCount(0);
  await button(page, '極光').click();
  await expect(button(page, '極光')).toHaveAttribute('aria-pressed', 'true');
  /* 底：黑的整張都有，自己的圖也是 */
  await tab(page, '畫面');
  await setNumber(page, '一輪幾秒', 2);
  await radio(page, '黑');
  await expect.poll(() => painted(page)).toBe(1);
  await radio(page, '自己的圖');
  await expect.poll(() => painted(page)).toBeLessThan(1);
  await page
    .locator('input[type="file"][accept*="image"]')
    .first()
    .setInputFiles({ name: '景.png', mimeType: 'image/png', buffer: await photo(page) });
  await expect.poll(() => painted(page)).toBe(1);
  await setNumber(page, '寬', 200);
  await setNumber(page, '高', 200);
  await page.getByRole('radiogroup', { name: '底' }).getByRole('radio', { name: '透明' }).click();
  await tab(page, '匯出');
  await radio(page, '影片');
  await radio(page, 'WebM');
  await page.getByRole('button', { name: /匯出 WebM/ }).click();
  const link = page.getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.webm$/, { timeout: 60_000 });
  const bytes = await bytesOf(await download(page, () => link.click()));
  expect(bytes.subarray(0, 4).toString('hex')).toBe('1a45dfa3');
  expect(errors).toEqual([]);
});

test('污漬與破損：十二種、換一個、蓋在自己的圖上拖著放；復原、專案檔', async ({ page }) => {
  const errors = await openTool(page, 'stain-maker');
  const kind = page.getByTestId('stain-kind');
  await kind.click();
  await expect(page.getByRole('option')).toHaveCount(12);
  await page.keyboard.press('Escape');
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) {
    await kind.click();
    await page.getByRole('option').nth(i).click();
    await page.waitForTimeout(60);
    seen.add(await canvasPrint(page, 'stain-canvas'));
  }
  expect(seen.size).toBeGreaterThanOrEqual(11);
  await nextStep(page);
  await changes(page, 'stain-canvas', () => page.getByTestId('stain-next').click());
  await changes(page, 'stain-canvas', () => page.getByRole('button', { name: '復原' }).click());
  const last = (await kind.textContent())!;
  await roundTrip(page, () => expect(kind).not.toHaveText(last));
  await expect(kind).toHaveText(last);
  await radio(page, '蓋在圖上');
  await changes(page, 'stain-canvas', async () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles({ name: '場景.png', mimeType: 'image/png', buffer: await photo(page) }),
  );
  await changes(page, 'stain-canvas', async () => {
    await page.getByRole('group', { name: '污漬的位置' }).getByRole('button').first().focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  });
  expect(errors).toEqual([]);
});

test('那一天的天空：日期、滿月、城市、自訂地點；復原與專案檔', async ({ page }) => {
  const errors = await openTool(page, 'sky-almanac');
  await changes(page, 'sky-canvas', () => page.getByTestId('sky-full').click());
  await expect(page.getByRole('spinbutton', { name: '日', exact: true })).toHaveValue('27');
  await changes(page, 'sky-canvas', () => choose(page, 'sky-place', '台北'));
  await changes(page, 'sky-canvas', () => radio(page, '整個月'));
  await tab(page, '文字');
  await expect(page.getByText(/1928 年 11 月 27 日/).first()).toBeVisible();
  await tab(page, '日期與地點');
  await choose(page, 'sky-place', '自訂');
  const name = page.getByRole('textbox', { name: '地名' });
  await name.fill('印斯茅斯');
  await roundTrip(page, () => expect(name).toHaveCount(0));
  await expect(name).toHaveValue('印斯茅斯');
  await nextStep(page);
  await name.fill('敦威治');
  await name.blur();
  await page.getByRole('button', { name: '復原' }).click();
  await expect(name).toHaveValue('印斯茅斯');
  expect(errors).toEqual([]);
});

test('NPC 速寫：留著的不會被抽掉，留下來、拿回來、複製成 CCFOLIA 角色', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, 'npc-sketch');
  const [name, job, secret] = ['name', 'job', 'secret'].map((f) => page.getByTestId(`npc-${f}`));
  await name!.fill('守門的阿土');
  await button(page, '留著名字').click();
  const before = await secret!.inputValue();
  await expect
    .poll(async () => {
      await page.getByTestId('npc-roll').click();
      return secret!.inputValue();
    })
    .not.toBe(before);
  await expect(name!).toHaveValue('守門的阿土');
  await page.getByTestId('npc-keep').click();
  const text = await job!.inputValue();
  await page.getByTestId('npc-ccfolia').click();
  await expect(page.getByText('複製好了，到 CCFOLIA 房間貼上').first()).toBeVisible();
  const copied = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(copied.kind).toBe('character');
  expect(copied.data.name).toBe('守門的阿土');
  expect(copied.data.memo).toContain(text);
  await tab(page, '留下來的');
  await expect(page.getByTestId('npc-kept')).toContainText('守門的阿土');
  await button(page, '拿掉守門的阿土').click();
  await expect(page.getByTestId('npc-kept')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('範圍與狀態標記：形狀、效果、大小寫在圖上；標記改名、印成 A4', async ({ page }) => {
  const errors = await openTool(page, 'area-marker');
  for (const s of ['扇形', '直線', '方形', '環形'])
    await changes(page, 'area-canvas', () => radio(page, s));
  await changes(page, 'area-canvas', () => choose(page, 'area-theme', '冰霜'));
  await changes(page, 'area-canvas', () => page.getByTestId('area-label').fill('寒冰牢籠'));
  await tab(page, '狀態標記');
  await radio(page, '狀態標記');
  await changes(page, 'area-canvas', () => page.getByTestId('area-mark-name').fill('詛咒'));
  await changes(page, 'area-canvas', () => radio(page, '小旗'));
  await tab(page, '匯出');
  const pdf = await download(page, () => page.getByRole('button', { name: /A4 PDF/ }).click());
  expect((await bytesOf(pdf)).subarray(0, 5).toString()).toBe('%PDF-');
  expect(errors).toEqual([]);
});

for (const id of [
  'slide-puzzle',
  'tile-lights',
  'melody-puzzle',
  'board-game',
  'secret-letter',
  'balance-puzzle',
  'certificate',
  'medical-file',
  'browser-page',
  'notice-sign',
  'calendar-prop',
  'book-cover',
  'sound-board',
  'stain-maker',
  'sky-almanac',
  'npc-sketch',
  'area-marker',
])
  test.describe(`${id} 的畫面`, () => {
    visualTests(id);
  });
test.describe('weather-overlay 的畫面', () => {
  /* 會自己播放：先停住、回到開頭 */
  visualTests('weather-overlay', async (page) => {
    const stop = page.getByRole('button', { name: '暫停' });
    if (await stop.count()) await stop.click();
    await page.getByRole('button', { name: '回到開頭' }).click();
  });
});
