/** 第六～八批（18 個）：畫面上做得到的事、玩家的 HTML 真的玩一次、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { fits, turned } from '../../src/tools/lockpick/rules';
import { makePipes, type PipeOptions, turnMask } from '../../src/tools/pipe-puzzle/rules';
import {
  canvasPrint,
  download,
  nextStep,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** 點了之後畫布會變 */
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(() => canvasPrint(page, id)).not.toBe(before);
}
/** 匯出的 HTML 裡的設定 */
const configOf = <T>(html: string): T =>
  JSON.parse(/mount\(root, (\{.*\}), \{\}\);/.exec(html)![1]!) as T;
/** 一張小圖（紅底） */
const photo = async (page: Page) =>
  Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = c.height = 80;
      const g = c.getContext('2d')!;
      g.fillStyle = '#c02020';
      g.fillRect(0, 0, 80, 80);
      g.fillStyle = '#000';
      g.fillRect(20, 20, 40, 40);
      return c.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );

interface LockPlay {
  locks: { rings: number[][]; picks: number[][] }[];
}
/** 解一把鎖：每一步是第幾支、轉幾格 */
function solve(lock: LockPlay['locks'][number]): [number, number][] {
  const go = (ring: number, free: Set<number>, used: number[]): [number, number][] | null => {
    if (!free.size)
      return ring + 1 < lock.rings.length ? go(ring + 1, new Set(lock.rings[ring + 1]), used) : [];
    for (const [i, teeth] of lock.picks.entries()) {
      if (used.includes(i)) continue;
      for (let by = 0; by < 24; by++) {
        if (!fits(teeth, by, free)) continue;
        const rest = new Set(free);
        for (const t of turned(teeth, by)) rest.delete(t);
        const more = go(ring, rest, [...used, i]);
        if (more) return [[i, by], ...more];
      }
    }
    return null;
  };
  return go(0, new Set(lock.rings[0]), [])!;
}
test('開鎖：玩家的 HTML 照著解得開；插錯、收回', async ({ page }) => {
  const errors = await openTool(page, 'lockpick');
  const html = await openPlayerHtml(page, 'lock-html');
  const steps = solve(configOf<LockPlay>(html).locks[0]!);
  const root = page.locator('.pz');
  await button(page, '開始開鎖').click();
  const picks = root.locator('.lk-pick');
  const turn = button(page, '往右轉');
  for (const [k, [i, by]] of steps.entries()) {
    const put = async () => {
      await picks.nth(i).click();
      for (let n = 0; n < by; n++) await turn.click();
      await button(page, '插進去').click();
    };
    await put();
    /* 第一支先收回再插一次 */
    if (!k && steps.length > 1) {
      await expect(picks.nth(i)).toHaveAccessibleName(/已經插進去/);
      await button(page, '收回上一支').click();
      await expect(picks.nth(i)).not.toHaveAccessibleName(/已經插進去/);
      await picks.nth(i).click();
      for (let n = 0; n < 24; n++) {
        await button(page, '插進去').click();
        if (/已經插進去/.test((await picks.nth(i).getAttribute('aria-label')) ?? '')) break;
        await expect(root).toContainText('卡住了');
        await turn.click();
      }
    }
  }
  await expect(root.locator('[data-result="win"]')).toBeVisible();
  expect(errors).toEqual([]);
});
test('開鎖：先問擲骰結果、限時會失敗、可以再試', async ({ page }) => {
  await page.clock.install();
  const errors = await openTool(page, 'lockpick');
  await page.getByRole('switch', { name: '先問擲骰結果' }).click();
  const time = page.getByRole('spinbutton', { name: '限時' });
  await time.fill('30');
  await time.blur();
  await openPlayerHtml(page, 'lock-html');
  const root = page.locator('.pz');
  await button(page, '開始開鎖').click();
  await button(page, '大失敗').click();
  await expect(root).toContainText('剩下');
  await page.clock.runFor(32_000);
  await expect(root.locator('[data-result="lose"]')).toBeVisible();
  await button(page, '再試一次').click();
  await button(page, '開始開鎖').click();
  await button(page, '大成功').click();
  await expect(root.locator('[data-result="win"]')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const [id, name] of [
  ['stereogram', 'stereo'],
  ['overlay-cipher', 'overlay'],
] as const)
  test(`${id}：字、圖案、自己的圖都會重畫`, async ({ page }) => {
    const errors = await openTool(page, id);
    const canvas = `${name}-canvas`;
    await changes(page, canvas, () => page.getByTestId(`${name}-text`).fill('別回頭'));
    await changes(page, canvas, () => radio(page, '圖案'));
    await radio(page, '圖片');
    await changes(page, canvas, async () =>
      page
        .locator('input[type=file]')
        .first()
        .setInputFiles({
          name: '線索.png',
          mimeType: 'image/png',
          buffer: await photo(page),
        }),
    );
    if (id === 'stereogram') {
      await changes(page, canvas, () => radio(page, '解答'));
      await radio(page, '謎圖');
      await changes(page, canvas, () => page.getByRole('switch', { name: /鬥雞眼/ }).click());
      await tab(page, '花紋與大小');
      for (const v of ['雲霧', '等高線', '兩色的點'])
        await changes(page, canvas, () => radio(page, v));
    }
    expect(errors).toEqual([]);
  });
test('疊圖密碼：玩家用鍵盤把紙疊好，出現對齊之後的話', async ({ page }) => {
  const errors = await openTool(page, 'overlay-cipher');
  await tab(page, '藏什麼');
  await radio(page, '三張');
  const html = await openPlayerHtml(page, 'overlay-html');
  const cfg = configOf<{ done: string; sheets: { name: string }[] }>(html);
  expect(cfg.sheets).toHaveLength(3);
  const sheets = page.locator('.ov-sheet');
  await expect(sheets).toHaveCount(3);
  const place = async (i: number) =>
    sheets.nth(i).evaluate((e) => {
      const s = (e as HTMLElement).style;
      return [Number.parseFloat(s.left), Number.parseFloat(s.top)] as const;
    });
  for (const i of [1, 2]) {
    await sheets.nth(i).focus();
    const goal = await place(0);
    for (const [axis, less, more] of [
      [0, 'ArrowLeft', 'ArrowRight'],
      [1, 'ArrowUp', 'ArrowDown'],
    ] as const)
      for (let n = 0; n < 200; n++) {
        const gap = goal[axis] - (await place(i))[axis];
        if (Math.abs(gap) < 0.4) break;
        await page.keyboard.press(`${Math.abs(gap) > 5 ? 'Shift+' : ''}${gap > 0 ? more : less}`);
      }
  }
  await expect(page.locator('.pz')).toContainText(cfg.done);
  await button(page, '打散重來').click();
  await expect(page.locator('.pz')).not.toContainText(cfg.done);
  expect(errors).toEqual([]);
});

test('手電筒線索：擺位置；玩家逐一照過才看到最後的話', async ({ page }) => {
  const errors = await openTool(page, 'light-reveal');
  const spots = page.getByRole('group', { name: '痕跡的位置' }).getByRole('button');
  const box = (await spots.first().boundingBox())!;
  const mid = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.mouse.move(...mid);
  await page.mouse.down();
  await page.mouse.move(mid[0] + 40, mid[1] + 20, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await spots.first().boundingBox())!.x - box.x).toBeGreaterThan(30);
  await changes(page, 'light-canvas', () => page.keyboard.press('Shift+ArrowRight'));
  await tab(page, '燈與場景');
  await changes(page, 'light-canvas', () => radio(page, '蠟燭'));
  const html = await openPlayerHtml(page, 'light-html');
  const cfg = configOf<{
    width: number;
    height: number;
    done: string;
    spots: { x: number; y: number; note: string }[];
  }>(html);
  await button(page, '開燈').click();
  const board = page.getByRole('application');
  await board.scrollIntoViewIfNeeded();
  const area = (await board.boundingBox())!;
  const root = page.locator('.pz');
  for (const s of cfg.spots) {
    await expect(root).not.toContainText(cfg.done);
    await page.mouse.move(
      area.x + (s.x / cfg.width) * area.width,
      area.y + (s.y / cfg.height) * area.height,
    );
    if (s.note) await expect(root).toContainText(s.note);
    else await page.waitForTimeout(900);
  }
  await expect(root).toContainText(cfg.done);
  expect(errors).toEqual([]);
});

interface PhonePlay {
  wrong: string;
  lines: { number: string; kind: string; text: string[]; menu: { key: string; text: string }[] }[];
}
for (const [phone, mode] of [
  ['轉盤電話', 'rotary'],
  ['按鍵電話', 'push'],
  ['公共電話', 'booth'],
] as const)
  test(`電話謎題：${phone}撥得通、空號、忙線、沒人接、傳真、語音選單`, async ({ page }) => {
    await page.clock.install();
    const errors = await openTool(page, 'phone-puzzle');
    await tab(page, '電話與電話簿');
    await radio(page, phone);
    const html = await openPlayerHtml(page, 'phone-html');
    const cfg = configOf<PhonePlay>(html);
    const root = page.locator(`.ph-${mode}`);
    const dial = async (n: string) => {
      const hang = button(page, '掛斷');
      if (await hang.count()) await hang.click();
      await button(page, '拿起話筒').click();
      for (const k of n) {
        const key = button(page, `撥 ${k}`);
        await key.click();
        /* 轉盤要轉回來才能撥下一個；等太久會當成撥完了 */
        for (let i = 0; i < 40 && (await key.isDisabled()); i++) await page.clock.runFor(150);
      }
    };
    await dial('99999999');
    await page.clock.runFor(20_000);
    await expect(root).toContainText(cfg.wrong);
    for (const l of cfg.lines) {
      if (mode === 'rotary' && /[*#]/.test(l.number)) continue;
      await dial(l.number);
      await page.clock.runFor(30_000);
      const words = {
        voice: l.text[0]!,
        busy: '忙線中',
        ring: '沒有人接',
        fax: '傳真機的聲音',
      }[l.kind]!;
      await expect(root).toContainText(words);
      const m = l.kind === 'voice' && l.menu[0];
      if (m) {
        await button(page, `撥 ${m.key}`).click();
        await page.clock.runFor(8000);
        await expect(root).toContainText(m.text);
      }
    }
    expect(errors).toEqual([]);
  });

test('管線機關：玩家照解答轉完就解開；限時', async ({ page }) => {
  await page.clock.install();
  const errors = await openTool(page, 'pipe-puzzle');
  const time = page.getByRole('spinbutton', { name: '限時' });
  await time.fill('60');
  await time.blur();
  const html = await openPlayerHtml(page, 'pipe-html');
  const cfg = configOf<{
    cols: number;
    rows: number;
    start: number[];
    win: string;
    lose: string;
    sinks: number[];
  }>(html);
  /* 解答不在 HTML 裡：用同樣的設定再算一次（預設的那一題） */
  let solved: number[] | null = null;
  for (let fixed = 0; fixed <= 60 && !solved; fixed++)
    for (let seed = 1; seed <= 20 && !solved; seed++) {
      const o: PipeOptions = {
        cols: cfg.cols,
        rows: cfg.rows,
        sinks: cfg.sinks.length,
        fixed,
        seed,
      };
      const p = makePipes(o);
      if (p.start.join() === cfg.start.join()) solved = p.solved;
    }
  expect(solved).not.toBeNull();
  const root = page.locator('.pz');
  await button(page, '開始').click();
  await expect(root).toContainText('剩下');
  await page.clock.runFor(61_000);
  await expect(root).toContainText(cfg.lose);
  await button(page, '再試一次').click();
  if (await button(page, '開始').count()) await button(page, '開始').click();
  for (const [i, m] of cfg.start.entries()) {
    const n = [0, 1, 2, 3].find((k) => turnMask(m, k) === solved![i])!;
    const name = new RegExp(`^第 ${Math.floor(i / cfg.cols) + 1} 排第 ${(i % cfg.cols) + 1} 格`);
    for (let k = 0; k < n; k++) {
      if (await root.getByText(cfg.win).count()) break;
      await root.getByRole('button', { name }).click();
    }
  }
  await page.clock.runFor(3000);
  await expect(root).toContainText(cfg.win);
  expect(errors).toEqual([]);
});

test('塔羅牌：改名字、抽牌、翻牌、放自己的圖', async ({ page }) => {
  const errors = await openTool(page, 'tarot-deck');
  await radio(page, '一張');
  await changes(page, 'tarot-canvas', () => page.getByTestId('tarot-name').fill('守燈人'));
  await changes(page, 'tarot-canvas', async () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles({ name: '卡.png', mimeType: 'image/png', buffer: await photo(page) }),
  );
  for (const v of ['木刻', '彩繪', '夜金'])
    await changes(page, 'tarot-canvas', () => radio(page, v));
  await tab(page, '抽牌');
  await radio(page, '牌陣');
  await changes(page, 'tarot-canvas', () => page.getByTestId('tarot-draw').click());
  for (const v of ['十字', '二選一', '三張'])
    await changes(page, 'tarot-canvas', () => radio(page, v));
  await expect(page.getByRole('textbox', { name: '占卜結果' })).toHaveValue(/（[正逆]位）/);
  await radio(page, '翻牌');
  await expect(page.getByTestId('tarot-flip')).toBeVisible();
  expect(errors).toEqual([]);
});

test('匿名論壇：貼上分樓、三種版面、只顯示到第幾樓', async ({ page }) => {
  const errors = await openTool(page, 'forum-thread');
  await tab(page, '一次貼上');
  await page.getByTestId('forum-paste').fill('甲：一\n二\n\n乙：>>1 三\n甲：四');
  await changes(page, 'forum-canvas', () => button(page, '換成這 3 樓').click());
  await tab(page, '樓層');
  await expect(page.getByRole('list', { name: '樓層' }).getByRole('listitem')).toHaveCount(3);
  await tab(page, '版面');
  await changes(page, 'forum-canvas', () => radio(page, '黑底 BBS'));
  await changes(page, 'forum-canvas', () => radio(page, '現代卡片'));
  const height = () =>
    page.getByTestId('forum-canvas').evaluate((e) => (e as HTMLCanvasElement).height);
  const all = await height();
  const shown = page.getByRole('spinbutton', { name: '只顯示到第幾樓' });
  await shown.fill('1');
  await shown.blur();
  await expect.poll(height).toBeLessThan(all);
  expect(errors).toEqual([]);
});

test('儀器畫面：三種儀器、GIF', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await openTool(page, 'instrument-screen');
  for (const v of ['雷達／聲納', '測謊機／地震儀', '生命徵象'])
    await changes(page, 'screen-canvas', () => radio(page, v));
  const seconds = page.getByRole('spinbutton', { name: '總共幾秒' });
  await seconds.fill('4');
  await seconds.blur();
  await tab(page, '匯出');
  await button(page, '匯出 GIF').click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.gif$/, { timeout: 100_000 });
  expect(errors).toEqual([]);
});

test('藏寶圖：換一座島、移動地標、撕成六片', async ({ page }) => {
  const errors = await openTool(page, 'treasure-map');
  const marks = page.getByRole('group', { name: '地標的位置' }).getByRole('button');
  const x = async () => (await marks.first().boundingBox())!.x;
  const before = await x();
  await marks.first().focus();
  await changes(page, 'map-canvas', () => page.keyboard.press('Shift+ArrowRight'));
  await expect.poll(x).toBeGreaterThan(before);
  await tab(page, '島與紙');
  const moved = await x();
  await changes(page, 'map-canvas', () => page.getByTestId('map-next').click());
  expect(await x()).toBeCloseTo(moved, 0);
  await changes(page, 'map-canvas', () => radio(page, '泡過海水'));
  await radio(page, '6');
  await changes(page, 'map-canvas', () => radio(page, '撕開的樣子'));
  expect(errors).toEqual([]);
});

test('瓶身標籤：五種標籤、改名稱、只有標籤', async ({ page }) => {
  const errors = await openTool(page, 'bottle-label');
  await changes(page, 'label-canvas', () => page.getByTestId('label-name').fill('不要喝'));
  const style = page.getByTestId('label-style');
  for (const v of ['鍊金藥劑', '酒標', '毒藥', '罐頭', '藥局藥水'])
    await changes(page, 'label-canvas', async () => {
      if ((await style.count()) && (await style.getAttribute('role')) === 'combobox') {
        await style.click();
        await page.getByRole('option', { name: v, exact: true }).click();
      } else await radio(page, v);
    });
  await changes(page, 'label-canvas', () => radio(page, '只有標籤'));
  await tab(page, '瓶子與紙');
  await changes(page, 'label-canvas', () =>
    page.getByRole('switch', { name: '杯子的水漬' }).click(),
  );
  expect(errors).toEqual([]);
});

test('列車時刻表：改站名、停駛之後看板與最快的車都跟著變、四種圖', async ({ page }) => {
  const errors = await openTool(page, 'train-timetable');
  await changes(page, 'train-canvas', () => page.getByTestId('train-station').fill('新霧港'));
  await tab(page, '查車');
  const answer = page.getByTestId('train-answer');
  await expect(answer).toContainText(/最快 \d\d:\d\d 到/);
  const first = (await answer.textContent())!;
  const no = /搭 (\d+) 次/.exec(first)![1]!;
  await tab(page, '車');
  const one = page.getByRole('textbox', { name: '車次', exact: true });
  await one.fill(no);
  const cancel = page.getByRole('switch', { name: '停駛' });
  if ((await cancel.getAttribute('aria-checked')) !== 'true') await cancel.click();
  await tab(page, '查車');
  await expect(answer).not.toContainText(`搭 ${no} 次`);
  await page.getByTestId('train-ask').fill('亂寫');
  await expect(answer).toContainText('填好時間');
  for (const v of ['車站時刻表', '全線時刻表', '運行圖', '車站看板'])
    await changes(page, 'train-canvas', () => radio(page, v));
  expect(errors).toEqual([]);
});

test('分級表：加字與圖片、滑鼠拖、方向鍵、拿掉一級', async ({ page }) => {
  const errors = await openTool(page, 'tier-list');
  const board = page.getByTestId('tier-board');
  await page.getByTestId('tier-add').fill('深潛者\n修格斯');
  await button(page, '加這 2 個').click();
  const row = (name: string) => board.getByRole('list', { name, exact: true });
  const item = (name: string) => board.getByRole('button', { name: new RegExp(`^${name}（`) });
  await expect(row('還沒排').getByRole('button', { name: /深潛者/ })).toBeVisible();
  await item('深潛者').scrollIntoViewIfNeeded();
  const from = (await item('深潛者').boundingBox())!;
  const to = (await row('S').boundingBox())!;
  await page.mouse.move(from.x + 10, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 20, { steps: 6 });
  await page.mouse.move(to.x + to.width - 6, to.y + to.height - 10, { steps: 3 });
  await page.mouse.up();
  await expect(item('深潛者')).toHaveAccessibleName('深潛者（S）');
  await nextStep(page);
  await item('深潛者').focus();
  await page.keyboard.press('ArrowDown');
  await expect(item('深潛者')).toHaveAccessibleName('深潛者（A）');
  await expect(item('深潛者')).toBeFocused();
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '鄰居.png', mimeType: 'image/png', buffer: await photo(page) });
  await expect(item('鄰居')).toBeVisible();
  await tab(page, '級別與外觀');
  await page
    .getByRole('list', { name: '級別' })
    .getByRole('listitem')
    .nth(1)
    .getByText('A', { exact: true })
    .click();
  await button(page, '拿掉這級').click();
  await expect(item('深潛者')).toHaveAccessibleName('深潛者（還沒排）');
  expect(errors).toEqual([]);
});

test('階段計時器：玩家視窗同步、沒有備忘；重新整理接著算', async ({ page, context }) => {
  const errors = await openTool(page, 'phase-timer');
  await page.getByTestId('phase-name').fill('換過的階段');
  const [player] = await Promise.all([
    context.waitForEvent('page'),
    page.getByTestId('open-player').click(),
  ]);
  const face = player.getByTestId('timer-face');
  await expect(face).toContainText('換過的階段');
  const memo = page.getByRole('textbox', { name: '主持人的備忘' });
  await memo.fill('兇手是管家');
  await page.getByTestId('timer-go').click();
  await expect(page.getByTestId('timer-face')).toContainText('14:5');
  await expect(face).toContainText('14:5');
  await expect(player.locator('body')).not.toContainText('兇手是管家');
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByTestId('timer-face')).toContainText(/14:[345]\d/);
  await expect(button(page, '暫停')).toBeVisible();
  await page.getByTestId('timer-next').click();
  await expect(face).not.toContainText('換過的階段');
  await expect(page.getByTestId('timer-face')).not.toContainText('14:5');
  expect(errors).toEqual([]);
});

test('命運輪盤：轉一次、抽中就拿掉、GIF、玩家的 HTML', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await openTool(page, 'spin-wheel');
  await page.getByTestId('wheel-list').fill('甲\n乙 *0');
  await page.getByRole('switch', { name: '抽中就拿掉' }).click();
  await page.getByTestId('wheel-spin').click();
  await expect(page.getByTestId('wheel-result')).toHaveText('結果：甲', { timeout: 15_000 });
  await expect(button(page, '全部放回去')).toBeVisible();
  await expect(page.getByTestId('wheel-spin')).toBeDisabled();
  await button(page, '全部放回去').click();
  await expect(page.getByTestId('wheel-spin')).toBeEnabled();
  await tab(page, '做成 GIF');
  await button(page, '匯出 GIF').click();
  await expect(
    page.getByTestId('export-result').getByRole('link', { name: '下載' }),
  ).toHaveAttribute('download', /\.gif$/, { timeout: 100_000 });
  await openPlayerHtml(page, 'wheel-html');
  const root = page.locator('.pz');
  await button(page, '轉！').click();
  await expect(root.locator('.sw-result')).toContainText('結果：甲', { timeout: 15_000 });
  await expect(root.locator('.sw-past li')).toHaveText(['甲']);
  expect(errors).toEqual([]);
});

test('單人神諭：問、開一幕、寫一段、拿掉一則、日誌', async ({ page }) => {
  const errors = await openTool(page, 'solo-oracle');
  const log = page.getByTestId('oracle-log').getByRole('listitem');
  await page.getByTestId('oracle-question').fill('門有上鎖嗎？');
  await page.getByTestId('ask-likely').click();
  await expect(log).toHaveCount(1);
  await expect(log.first()).toContainText('門有上鎖嗎？');
  await expect(log.first()).toContainText(/是/);
  await page.getByTestId('oracle-scene').click();
  await expect(log.nth(1)).toContainText('第 1 幕');
  await expect(page.getByLabel('第 2 幕，你預期會怎樣')).toBeVisible();
  for (const name of ['兩個靈感詞', '一個轉折', '這裡有什麼']) await button(page, name).click();
  await page.getByTestId('oracle-note').fill('我決定先離開。');
  await button(page, '寫進日誌').click();
  await expect(log).toHaveCount(6);
  await log.nth(2).getByRole('button', { name: '拿掉這一則' }).click();
  await expect(log).toHaveCount(5);
  await tab(page, '匯出');
  const text = page.getByRole('textbox', { name: '日誌' });
  await expect(text).toHaveValue(/問：門有上鎖嗎？[\s\S]*我決定先離開。/);
  expect(errors).toEqual([]);
});

test('六角花：走一步、點格子改字、換範例', async ({ page }) => {
  const errors = await openTool(page, 'hex-flower');
  await changes(page, 'hex-canvas', () => page.getByTestId('hex-roll').click());
  await expect(page.getByTestId('hex-result')).toContainText(/第 1 天：.+（\d＋\d＝\d+/);
  await page.getByTestId('hex-roll').click();
  await expect(page.getByTestId('hex-result')).toContainText('第 2 天');
  await page.getByRole('button', { name: /^第 1 格：/ }).click();
  await changes(page, 'hex-canvas', () => page.getByTestId('hex-text').fill('下青蛙'));
  await button(page, '現在就在這一格').click();
  await expect(page.getByRole('button', { name: /^第 1 格：下青蛙（現在的位置）/ })).toBeVisible();
  await changes(page, 'hex-canvas', () => button(page, '城市氣氛').click());
  await tab(page, '匯出');
  await expect(page.getByText('還沒走過。').or(page.getByPlaceholder('還沒走過。'))).toBeVisible();
  expect(errors).toEqual([]);
});

test('隊伍背包：背太重會提醒、離隊的東西回公用袋、平分', async ({ page }) => {
  const errors = await openTool(page, 'party-bag');
  await changes(page, 'bag-canvas', () => page.getByTestId('bag-name').fill('很重的長劍'));
  const weight = page.getByRole('spinbutton', { name: '一個多重' });
  await weight.fill('30');
  await weight.blur();
  await expect(page.getByText(/背太重：老葛多背了/)).toBeVisible();
  await tab(page, '隊員');
  await page.getByRole('list', { name: '隊員' }).getByText('老葛', { exact: true }).click();
  await button(page, '拿掉這位').click();
  await expect(page.getByText(/背太重/)).toHaveCount(0);
  await tab(page, '東西');
  await expect(
    page.getByRole('list', { name: '東西' }).getByRole('listitem').first(),
  ).toContainText('公用袋');
  await tab(page, '錢');
  /* 4,700＋830＋25＝5,555，兩個人一人 2,777，剩 1 */
  const shares = page.getByTestId('bag-split');
  await expect(shares).toContainText('27 金幣 7 銀幣 7 銅幣');
  await expect(shares).toContainText('分不完，留在公費：1 銅幣');
  await button(page, '分掉').click();
  await expect(
    page.getByRole('list', { name: '錢幣' }).getByRole('listitem').first(),
  ).toContainText('0');
  await expect(button(page, '分掉')).toBeDisabled();
  await tab(page, '匯出');
  const file = await download(page, async () => {
    await button(page, '匯出 PNG').click();
    await page.getByTestId('export-result').getByRole('link', { name: '下載' }).click();
  });
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  expect(errors).toEqual([]);
});

for (const id of [
  'lockpick',
  'stereogram',
  'overlay-cipher',
  'light-reveal',
  'phone-puzzle',
  'pipe-puzzle',
  'tarot-deck',
  'forum-thread',
  'treasure-map',
  'bottle-label',
  'train-timetable',
  'tier-list',
  'phase-timer',
  'spin-wheel',
  'solo-oracle',
  'hex-flower',
  'party-bag',
])
  test.describe(id, () => visualTests(id));
/* 會自己播放：先停住、回到開頭 */
test.describe('instrument-screen', () =>
  visualTests('instrument-screen', async (page) => {
    const stop = page.getByRole('button', { name: '暫停' });
    if (await stop.count()) await stop.click();
    await page.getByRole('button', { name: '回到開頭' }).click();
  }));
