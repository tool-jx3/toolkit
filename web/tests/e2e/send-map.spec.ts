/** 地圖送到跑團工具（2026-12-25，ui/SendMap）：每個畫地圖的工具 → 線上跑團桌；也送得到地圖演出產生器、地圖揭露台 */
import { type BrowserContext, expect, type Page, test } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ context }) => {
  errors.length = 0;
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  context.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
/** 按一下，等新分頁 */
async function opened(context: BrowserContext, click: () => Promise<unknown>): Promise<Page> {
  const [p] = await Promise.all([context.waitForEvent('page'), click()]);
  return p;
}
const viaMenu = (page: Page, to: string) => async () => {
  await page.getByTestId('send-map').click();
  await page.getByTestId(`send-${to}`).click();
};
const direct = (page: Page, to: string) => () => page.getByTestId(`send-${to}`).click();

/** 每個工具：怎麼走到送出的按鈕、送出去、桌面應該是幾格（null＝只看有放上去） */
const SENDERS: Record<
  string,
  {
    ready: (page: Page) => Promise<unknown>;
    menu: boolean;
    grid: [number, number] | null;
  }
> = {
  battlemap: {
    ready: (page) => expect(button(page, /^匯出 PNG/)).toBeEnabled(),
    menu: true,
    grid: null,
  },
  'map-grow': {
    ready: async (page) => {
      await page.getByRole('tab', { name: '匯出', exact: true }).click();
      await expect(page.getByTestId('send-map')).toBeEnabled({ timeout: 20_000 });
    },
    menu: true,
    grid: null,
  },
  'mini-room': {
    ready: async (page) => {
      await page.getByRole('tab', { name: '匯出', exact: true }).click();
      await page.getByRole('radio', { name: '俯視地圖', exact: true }).click();
    },
    menu: true,
    grid: null,
  },
  'map-editor': {
    ready: async (page) => {
      const dlg = page.getByTestId('new-map-dialog');
      await expect(page.getByTestId('map-list').getByText('讀取中…')).toHaveCount(0);
      if (!(await dlg.isVisible())) await page.getByRole('button', { name: '新增地圖' }).click();
      await page.getByRole('button', { name: '建立並開啟' }).click();
      await expect(page.getByTestId('map-editor')).toBeVisible();
      await page.waitForFunction(() =>
        Boolean((window as unknown as { __mapEditor?: { session: unknown } }).__mapEditor?.session),
      );
      await page.getByTestId('export-start').click();
      const b = (await page.getByTestId('map-canvas').boundingBox())!;
      await page.mouse.click(b.x + b.width * 0.4, b.y + b.height * 0.4);
      await page.mouse.click(b.x + b.width * 0.6, b.y + b.height * 0.6);
      await expect(page.getByTestId('export-dialog')).toBeVisible();
    },
    menu: true,
    grid: null,
  },
  'tile-map': {
    ready: (page) => page.getByTestId('open-export').click(),
    menu: false,
    grid: null,
  },
  'floor-plan': {
    ready: async (page) => {
      await page.keyboard.press('Control+e');
      await expect(page.getByTestId('export-dialog')).toBeVisible();
    },
    menu: false,
    grid: null,
  },
  'world-map': {
    ready: (page) => page.getByTestId('export-open').click(),
    menu: false,
    grid: null,
  },
};

for (const [id, s] of Object.entries(SENDERS))
  test(`${id} → 線上跑團桌`, async ({ page, context }) => {
    await page.goto(`/tools/${id}/`);
    await s.ready(page);
    const table = await opened(context, (s.menu ? viaMenu : direct)(page, 'online-table'));
    const notice = table.getByText(/^收到地圖「.+」（\d+ × \d+ 格）。/);
    await expect(notice).toBeVisible({ timeout: 20_000 });
    const [, cols, rows] = /（(\d+) × (\d+) 格）/.exec((await notice.textContent())!)!;
    await table.getByTestId('create-room').click();
    await expect(table.getByText(/放上桌了$/).first()).toBeVisible();
    await expect(table.getByTestId('board')).toBeVisible();
    await table.getByRole('tab', { name: '場景' }).click();
    await expect(table.getByRole('spinbutton', { name: '橫的格數' })).toHaveValue(cols!);
    await expect(table.getByRole('spinbutton', { name: '直的格數' })).toHaveValue(rows!);
  });

test('戰鬥地圖：格數照原本的，送出的圖也在「我的圖」', async ({ page, context }) => {
  await page.goto('/tools/battlemap/');
  await expect(button(page, /^匯出 PNG/)).toBeEnabled();
  const note = (await page.getByTestId('map-size-note').textContent())!;
  const table = await opened(context, viaMenu(page, 'online-table'));
  const notice = table.getByText(/^收到地圖「/);
  await expect(notice).toBeVisible({ timeout: 20_000 });
  const [, cols, rows] = /（(\d+) × (\d+) 格）/.exec((await notice.textContent())!)!;
  expect(note.replace(/\s/g, '')).toContain(`${cols}×${rows}`);
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('trpg-toolkit:_shared:pics') ?? '{}').n ?? 0,
      ),
    )
    .toBe(1);
});

test('用過的房間：先問要不要換掉地圖，可以不換', async ({ page, context }) => {
  await page.goto('/tools/online-table/');
  await page.getByTestId('room-name').fill('舊房間');
  await page.getByText('先放一個範例戰鬥').click();
  await page.getByTestId('create-room').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.goto('/tools/battlemap/');
  await expect(button(page, /^匯出 PNG/)).toBeEnabled();
  const table = await opened(context, viaMenu(page, 'online-table'));
  await expect(table.getByText(/^收到地圖「/)).toBeVisible({ timeout: 20_000 });
  await table.getByTestId('my-rooms').getByRole('button', { name: '打開', exact: true }).click();
  const ask = table.getByRole('alertdialog');
  await expect(ask).toContainText('把地圖換成');
  await ask.getByRole('button', { name: '不要換' }).click();
  await expect(table.getByText(/放上桌了$/)).toHaveCount(0);
});

test('戰鬥地圖 → 地圖演出產生器、地圖揭露台', async ({ page, context }) => {
  await page.goto('/tools/battlemap/');
  await expect(button(page, /^匯出 PNG/)).toBeEnabled();
  const fx = await opened(context, viaMenu(page, 'map-fx'));
  const ask = fx.getByRole('alertdialog');
  await expect(ask).toContainText('要讀入戰鬥地圖產生器送來的圖嗎？', { timeout: 20_000 });
  await ask.getByRole('button', { name: '讀入' }).click();
  await expect(fx.getByText(/^已讀入戰鬥地圖產生器送來的「/).first()).toBeVisible();
  const reveal = await opened(context, viaMenu(page, 'reveal-map'));
  await expect(reveal.getByText(/石砌地城|洞穴|墓室/).first()).toBeVisible({ timeout: 20_000 });
});
