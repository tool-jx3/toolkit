/** 拼貼場景組：換風格、拖曳、加元素、角色、判定、上傳、每一種匯出；視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const CANVAS = 'collage-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
const board = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: '版面', exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
/** 內建的圖都準備好（畫面不再變） */
async function ready(page: Page) {
  await expect(page.getByText(/張圖在準備/)).toHaveCount(0, { timeout: 30_000 });
  let last = '';
  await expect
    .poll(
      async () => {
        const now = await canvasPrint(page, CANVAS);
        const same = now === last;
        last = now;
        return same;
      },
      { intervals: [400], timeout: 20_000 },
    )
    .toBe(true);
}
async function open(page: Page) {
  const errors = await openTool(page, 'collage-set');
  await ready(page);
  return errors;
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, CANVAS);
  await act();
  await expect.poll(async () => (await canvasPrint(page, CANVAS)) !== before).toBe(true);
}
const zipOf = async (page: Page, id: string) => {
  const got = await download(page, () => page.getByTestId(id).click());
  return { name: got.suggestedFilename(), files: unzipSync(await bytesOf(got)) };
};

test('換風格、換版面；自己寫的標題留著；復原', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '字與圖');
  await changes(page, () => page.getByTestId('collage-word-title').fill('自己的劇本'));
  await tab(page, '風格');
  for (const name of [/^單色和風/, /^螢光剪貼/, /^光碟播放/, /^漂浮/]) {
    await changes(page, () => button(page, name).click());
    await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true');
  }
  for (const name of ['橫長場景', '團務卡', '立繪卡', 'SD 卡', '判定 cut-in', '場景'])
    await changes(page, () => board(page, name));
  await tab(page, '字與圖');
  await expect(page.getByTestId('collage-word-title')).toHaveValue('自己的劇本');
  await tab(page, '風格');
  await nextStep(page);
  await changes(page, () => button(page, /^雨夜/).click());
  await button(page, /^復原/).click();
  await expect(button(page, /^漂浮/)).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('拖曳標題、快速列、清單、加元素、改設定', async ({ page }) => {
  const errors = await open(page);
  const picked = page.getByTestId('collage-selected');
  const c = (await page.getByTestId(CANVAS).boundingBox())!;
  const at = (x: number, y: number) => [c.x + c.width * x, c.y + c.height * y] as const;
  await page.mouse.click(...at(0.5, 0.59));
  await expect(picked).toContainText('大標題');
  await expect(page.getByTestId('collage-inspector')).toBeVisible();
  await changes(page, async () => {
    await page.mouse.move(...at(0.5, 0.59));
    await page.mouse.down();
    await page.mouse.move(...at(0.55, 0.4), { steps: 5 });
    await page.mouse.up();
  });
  await expect(page.getByRole('spinbutton', { name: '中心 X' })).not.toHaveValue('960');
  await changes(page, () => button(page, '刪除').click());
  await expect(picked).toContainText('點畫面上的東西');
  /* 滿版的從清單選 */
  await page.getByTestId('collage-elements').getByText('飄落：雪').click();
  await expect(picked).toContainText('飄落：雪');
  await changes(page, () =>
    button(page, '隱藏：飄落：雪')
      .or(button(page, /飄落：雪/))
      .first()
      .click(),
  );
  await button(page, '加元素').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: '小裝飾', exact: true }).click();
  await changes(page, () => dialog.getByRole('button', { name: '鳥居', exact: true }).click());
  await expect(picked).toContainText('小裝飾：鳥居');
  await changes(page, () => page.getByRole('radio', { name: '底圖', exact: true }).last().click());
  await button(page, /^樣式：鳥居/).click();
  await changes(page, () => dialog.getByRole('button', { name: '雷達', exact: true }).click());
  await expect(picked).toContainText('小裝飾：雷達');
  await button(page, '加元素').click();
  await dialog.getByRole('tab', { name: '立體小物', exact: true }).click();
  await changes(page, () => dialog.getByRole('button', { name: '愛心氣球', exact: true }).click());
  await expect(picked).toContainText('立體小物：愛心氣球');
  expect(errors).toEqual([]);
});

test('換圖、上傳立繪、加角色、判定換字', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '字與圖');
  const first = page.getByRole('group', { name: '主要物品', exact: true });
  await first.getByRole('button', { name: '換圖' }).click();
  await changes(page, () =>
    page.getByRole('dialog').getByRole('button', { name: '聖杯', exact: true }).click(),
  );
  await expect(first).toContainText('聖杯');
  await tab(page, '角色');
  const png = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 500;
    const x = c.getContext('2d')!;
    x.fillStyle = '#c33';
    x.fillRect(60, 40, 180, 460);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await changes(page, () =>
    page
      .locator('input[type=file][accept*="image"]')
      .first()
      .setInputFiles({
        name: '主角.png',
        mimeType: 'image/png',
        buffer: Buffer.from(png, 'base64'),
      }),
  );
  await expect(page.getByText('有立繪')).toHaveCount(1);
  await button(page, '加一位').click();
  await page.getByTestId('collage-name').fill('第五個人');
  await changes(page, () => button(page, '角色框改成 5 個').click());
  await tab(page, '判定');
  await ready(page);
  await changes(page, () => page.getByRole('radio', { name: '大失敗', exact: true }).click());
  await changes(page, () => page.getByTestId('collage-verdict').fill('全滅'));
  await page.getByRole('radio', { name: '播放', exact: true }).click();
  await expect(button(page, /暫停|播放/).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('每個元素分開存：角色框另外拆成一人一張', async ({ page }) => {
  test.slow();
  const errors = await open(page);
  await tab(page, '匯出');
  const { name, files } = await zipOf(page, 'collage-pieces');
  expect(name).toBe('白夜航線-場景-元素.zip');
  const names = Object.keys(files);
  expect(names.length).toBeGreaterThan(20);
  expect(names.filter((n) => n.includes('角色框') && n.includes('/'))).toHaveLength(4);
  for (const f of Object.values(files))
    expect(Buffer.from(f.subarray(1, 4)).toString()).toBe('PNG');
  expect(errors).toEqual([]);
});

test('立繪卡、SD 卡每位一張；六種判定的動圖都在 1 MB 以內', async ({ page }) => {
  test.slow();
  const errors = await open(page);
  await tab(page, '匯出');
  for (const id of ['collage-stands', 'collage-minis'])
    expect(Object.keys((await zipOf(page, id)).files)).toHaveLength(4);
  const { files } = await zipOf(page, 'collage-cutins');
  expect(Object.keys(files)[0]).toBe('1-決定性成功.webp');
  expect(Object.keys(files)).toHaveLength(6);
  for (const f of Object.values(files)) expect(f.length).toBeLessThanOrEqual(1_000_000);
  expect(errors).toEqual([]);
});

test('CCFOLIA 房間：場景、面板、cut-in 用到的圖都在裡面', async ({ page }) => {
  test.slow();
  const errors = await open(page);
  await tab(page, '匯出');
  const { name, files } = await zipOf(page, 'collage-room');
  expect(name).toBe('白夜航線-房間.zip');
  const { entities } = JSON.parse(Buffer.from(files['__data.json']!).toString('utf8'));
  const scenes = Object.values(entities.scenes) as { name: string; foregroundUrl: string }[];
  expect(scenes.map((s) => s.name).slice(0, 2)).toEqual(['場景', '團務卡']);
  expect(scenes).toHaveLength(6);
  expect(entities.room).toMatchObject({ fieldWidth: 80, fieldHeight: 45, fieldObjectFit: 'fill' });
  const effects = Object.values(entities.effects) as { name: string; imageUrl: string }[];
  expect(effects.map((e) => e.name)).toContain('大失敗');
  const items = Object.values(entities.items) as { imageUrl: string; memo: string }[];
  expect(items.some((i) => i.memo.includes('飄落'))).toBe(true);
  for (const url of [
    ...scenes.map((s) => s.foregroundUrl),
    ...effects.map((e) => e.imageUrl),
    ...items.map((i) => i.imageUrl),
    entities.room.backgroundUrl,
  ])
    expect(files[url], url).toBeTruthy();
  expect(errors).toEqual([]);
});

test('橫長的房間：場景 108 × 45 格，團務卡還是 80 格', async ({ page }) => {
  test.slow();
  const errors = await open(page);
  await changes(page, () => board(page, '橫長場景'));
  await tab(page, '匯出');
  await expect(page.getByRole('radio', { name: '橫長（12:5）' })).toBeChecked();
  for (const name of ['會動的前景', '放六種判定的 cut-in'])
    await page.getByRole('switch', { name }).click();
  const { files } = await zipOf(page, 'collage-room');
  const { entities } = JSON.parse(Buffer.from(files['__data.json']!).toString('utf8'));
  expect(entities.room).toMatchObject({ fieldWidth: 108, fieldHeight: 45 });
  const scenes = Object.values(entities.scenes) as { name: string; fieldWidth: number }[];
  expect(scenes.map((s) => s.fieldWidth)).toEqual([108, 80, 80, 80, 80, 80]);
  expect(Object.values(entities.items).length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

visualTests('collage-set', ready);
