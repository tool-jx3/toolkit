/** 第三批（推理邏輯題、線索板、拆彈、收音機、通靈板、鑑識比對）：畫面上做得到的事與玩家的 HTML */
import { expect, type Page, test } from '@playwright/test';
import { canvasPrint, download, openPlayerHtml, openTool, visualTests } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
/** 點了之後畫布會變 */
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(() => canvasPrint(page, id)).not.toBe(before);
}

test('推理邏輯題：換一題、看解答', async ({ page }) => {
  const errors = await openTool(page, 'logic-grid');
  await tab(page, '出題');
  await expect(page.getByTestId('logic-count')).toContainText('條線索');
  await changes(page, 'logic-canvas', () => page.getByTestId('logic-again').click());
  await changes(page, 'logic-canvas', () => radio(page, '解答'));
  expect(errors).toEqual([]);
});

test('線索板：拖卡片、用鍵盤移、拉一條線', async ({ page }) => {
  const errors = await openTool(page, 'clue-board');
  const cards = page.getByRole('group', { name: '板子上的卡片' }).getByRole('button');
  const first = cards.first();
  const box = (await first.boundingBox())!;
  await changes(page, 'clue-canvas', async () => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height * 0.7 + 25, { steps: 4 });
    await page.mouse.up();
  });
  const moved = (await first.boundingBox())!;
  expect(moved.x - box.x).toBeGreaterThan(25);
  await first.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(async () => (await first.boundingBox())!.x).toBeGreaterThan(moved.x);
  await tab(page, '連線');
  const links = page.getByRole('list', { name: '連線' }).getByRole('listitem');
  const n = await links.count();
  await tab(page, '卡片');
  await page.getByRole('button', { name: '從這張拉線' }).click();
  await cards.last().click();
  await tab(page, '連線');
  await expect(links).toHaveCount(n + 1);
  expect(errors).toEqual([]);
});

/** 匯出的 HTML 裡的機關設定（測試用它知道答案） */
interface Play {
  time: number;
  modules: (
    | { kind: 'wires'; cut: number }
    | { kind: 'symbols'; keys: { name: string }[]; order: number[] }
    | { kind: 'letters'; wheels: string[]; word: string }
    | { kind: 'switches'; start: boolean[]; up: boolean[] }
  )[];
}
const configOf = (html: string): Play =>
  JSON.parse(/mount\(root, (\{.*\}), \{\}\);/.exec(html)![1]!) as Play;

test('拆彈：照答案拆得掉；剪錯到上限就爆炸，可以重來', async ({ page }) => {
  const errors = await openTool(page, 'bomb-puzzle');
  const html = await openPlayerHtml(page, 'bomb-html');
  const cfg = configOf(html);
  const root = page.locator('.bm');
  const cards = root.locator('.bm-card');
  const press = (name: string) => root.getByRole('button', { name, exact: true }).click();
  await press('開始拆彈');
  /* 一直剪錯：失誤到上限 */
  const wires = cfg.modules.findIndex((m) => m.kind === 'wires');
  const lines = cards.nth(wires).locator('.bm-wire');
  const cut = (cfg.modules[wires] as { cut: number }).cut;
  for (let i = 0, wrong = 0; wrong < 3; i++) {
    if (i === cut) continue;
    await lines.nth(i).click();
    wrong++;
  }
  await press('再試一次');
  if (await root.getByRole('button', { name: '開始拆彈' }).count()) await press('開始拆彈');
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
  await expect(root.locator('.bm-won')).toBeVisible();
  expect(errors).toEqual([]);
});

test('收音機：鍵盤轉到電台，字慢慢變清楚；記下頻率再轉回去', async ({ page }) => {
  const errors = await openTool(page, 'radio-puzzle');
  const html = await openPlayerHtml(page, 'radio-html');
  const cfg = JSON.parse(/mount\(root, (\{.*\}), \{\}\);/.exec(html)![1]!) as {
    stations: { freq: number; caption: string; name: string }[];
    band: { step: number };
  };
  const root = page.locator('.rd');
  await expect(root).toContainText('收音機是關著的');
  await root.getByRole('button', { name: '打開電源' }).click();
  const knob = root.getByRole('slider', { name: '選台旋鈕' });
  await knob.focus();
  const goal = cfg.stations.find((s) => s.caption)!;
  const now = async () => Number(await knob.getAttribute('aria-valuenow'));
  for (let i = 0; i < 400; i++) {
    const d = goal.freq - (await now());
    if (Math.abs(d) < cfg.band.step / 2) break;
    await page.keyboard.press(d > 0 ? 'ArrowRight' : 'ArrowLeft');
  }
  await expect(root).toContainText(goal.caption.split('\n')[0]!);
  await root.getByRole('button', { name: '記下這個頻率' }).click();
  await page.keyboard.press('Tab');
  await knob.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
  await root.getByRole('button', { name: /^轉到/ }).click();
  await expect.poll(now).toBeCloseTo(goal.freq, 3);
  expect(errors).toEqual([]);
});

test('通靈板：換訊息、板子上沒有的字會提醒、存成 GIF', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'spirit-board');
  await page.getByTestId('spirit-message').fill('NO 貓');
  await expect(page.getByText(/板子上沒有.*貓/)).toBeVisible();
  await page.getByTestId('spirit-message').fill('NO');
  await expect(page.getByText(/板子上沒有/)).toHaveCount(0);
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'GIF', exact: true }).click();
  await page.getByRole('button', { name: '匯出 GIF', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.gif$/, { timeout: 60_000 });
  expect((await download(page, () => link.click())).suggestedFilename()).toMatch(/\.gif$/);
  expect(errors).toEqual([]);
});

test('鑑識比對：三種樣本、換一組、解答', async ({ page }) => {
  const errors = await openTool(page, 'forensic-match');
  await changes(page, 'forensic-canvas', () => page.getByTestId('forensic-again').click());
  await changes(page, 'forensic-canvas', () => radio(page, 'DNA 條帶'));
  await changes(page, 'forensic-canvas', () => radio(page, '彈頭紋路'));
  await changes(page, 'forensic-canvas', () => radio(page, '解答'));
  expect(errors).toEqual([]);
});

for (const id of [
  'logic-grid',
  'clue-board',
  'bomb-puzzle',
  'radio-puzzle',
  'spirit-board',
  'forensic-match',
])
  test.describe(id, () => visualTests(id));
