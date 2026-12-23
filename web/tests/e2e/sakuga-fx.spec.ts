/** 作畫特效：種類、演法、轉場、抽候選、演出、兩色、疊加、匯出、精靈圖、專案檔、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'fx-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const radios = (page: Page, group: string) =>
  page.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio');
const pick = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true });
  await f.fill(String(value));
  await f.blur();
}
/** 停在時間軸的幾分之幾 */
async function stopAt(page: Page, part: number) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const b = (await page.getByRole('slider', { name: '時間軸' }).boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
/** 小一點的畫面，畫得比較快 */
async function small(page: Page, width = 320, height = 180) {
  await tab(page, '畫面');
  await setNumber(page, '寬', width);
  await setNumber(page, '高', height);
}
/** 不透明的比例、出現的顏色 */
const look = (page: Page) =>
  page.getByTestId(ID).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let some = 0;
    let full = 0;
    const colors = new Set<string>();
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3]) some++;
      if (d[i + 3] === 255) {
        full++;
        colors.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
      }
    }
    const n = d.length / 4;
    return { some: some / n, full: full / n, colors: colors.size };
  });
const painted = async (page: Page) => (await look(page)).some;

test('20 種特效都畫得出來；固定的演法、自己組合、換排法', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'sakuga-fx');
  await small(page);
  await tab(page, '特效');
  /* 1 秒：比閃光（0.7 秒）長，換過去時要自己跳回看得到的地方 */
  await stopAt(page, 0.55);
  const kinds = radios(page, '特效');
  await expect(kinds).toHaveCount(20);
  for (let i = 1; i < 20; i++) {
    await changes(page, () => kinds.nth(i).click());
    await expect.poll(() => painted(page)).toBeGreaterThan(0.001);
  }
  await pick(page, '特效', '水花');
  await changes(page, () => pick(page, '固定的演法', '水柱'));
  await changes(page, () => pick(page, '演法的來源', '自己組合'));
  await changes(page, () => pick(page, '從哪裡出來', '左右撞在一起'));
  await changes(page, () => pick(page, '怎麼動', '雙螺旋往上升'));
  await stopAt(page, 0.7);
  await changes(page, () => choose(page, '怎麼結束', '被風吹走'));
  await changes(page, () => button(page, '換一種排法').click());
  expect(errors).toEqual([]);
});

test('場面轉換：說好的那幾格整個蓋住，頭尾是空的', async ({ page }) => {
  const errors = await openTool(page, 'sakuga-fx');
  await small(page);
  await tab(page, '特效');
  await pick(page, '場面轉換', '墨染開');
  await choose(page, '怎麼蓋住', '打著轉');
  await choose(page, '怎麼退開', '一塊一塊');
  const note = page.getByText(/整個畫面都被蓋住/);
  const [, from, to] = (await note.innerText()).match(/第 (\d+)～(\d+) 格/)!.map(Number);
  await page.getByRole('switch', { name: '預覽墊上兩個場景' }).click();
  /* 32 格加最後一格空的 */
  const at = (frame: number) => stopAt(page, (frame - 0.5) / 33);
  for (const f of [from! + 1, to! - 1]) {
    await at(f);
    await expect.poll(async () => (await look(page)).full).toBe(1);
  }
  await at(1);
  await expect.poll(() => painted(page)).toBe(0);
  await page.getByRole('switch', { name: '預覽墊上兩個場景' }).click();
  await expect.poll(async () => (await look(page)).full).toBe(1);
  expect(errors).toEqual([]);
});

test('手繪火焰轉場：每一種都蓋得滿，從哪裡來、怎麼退開會變', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'sakuga-fx');
  await small(page);
  await tab(page, '特效');
  const note = page.getByText(/整個畫面都被蓋住/);
  await pick(page, '手繪火焰轉場', '火焰漩渦');
  await page.getByRole('switch', { name: '預覽墊上兩個場景' }).click();
  /* 40 格加最後一格空的 */
  const at = (frame: number) => stopAt(page, (frame - 0.5) / 41);
  for (const name of ['火焰漩渦', '火浪捲過', '火焰噴射', '爆炎吞沒', '火光疾走', '烈焰奔流']) {
    await pick(page, '手繪火焰轉場', name);
    const [, from, to] = (await note.innerText()).match(/第 (\d+)～(\d+) 格/)!.map(Number);
    await at(Math.round((from! + to!) / 2));
    await expect.poll(async () => (await look(page)).full).toBe(1);
  }
  await at(1);
  await expect.poll(() => painted(page)).toBe(0);
  await at(5);
  await changes(page, () => choose(page, '從哪裡過來', '從右上角'));
  await at(30);
  await changes(page, () => choose(page, '怎麼退開', '撕成細條'));
  expect(errors).toEqual([]);
});

test('抽候選與現成的演出：套用、復原', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'sakuga-fx');
  await small(page);
  await tab(page, '特效');
  await stopAt(page, 0.4);
  const deal = button(page, '抽 8 個');
  const cards = page.locator('section, div').filter({ has: deal }).last();
  await deal.click();
  const first = cards.locator('button:has(canvas)');
  await expect(first).toHaveCount(8);
  await changes(page, () => first.nth(1).click());
  await choose(page, '抽什麼', '別種特效');
  await deal.click();
  await expect(first).toHaveCount(8);
  await changes(page, () => first.nth(2).click());
  await choose(page, '抽什麼', '好幾種疊成一段演出');
  await deal.click();
  await expect(first).toHaveCount(8);
  await first.first().click();
  const layer = page.getByRole('combobox', { name: '正在調整', exact: true });
  await expect(layer).toBeVisible();
  await nextStep(page);
  await button(page, '演出').click();
  await page
    .getByRole('button', { name: /落雷劈開地面/ })
    .first()
    .click();
  await expect(layer).toContainText('4. ');
  await nextStep(page);
  await tab(page, '疊加');
  await expect(page.getByText('圖層（4／6）')).toBeVisible();
  expect(errors).toEqual([]);
});

test('樣子：數值、配色、階數、只用兩色', async ({ page }) => {
  const errors = await openTool(page, 'sakuga-fx');
  await small(page);
  await tab(page, '樣子');
  await stopAt(page, 0.35);
  await changes(page, () => button(page, '毒').click());
  await changes(page, () => page.getByRole('radio', { name: '2 階', exact: true }).click());
  await button(page, '一個一個改顏色').click();
  await changes(page, async () => {
    const hex = page.getByRole('textbox', { name: '中間', exact: true });
    await hex.fill('#00ffff');
    await hex.press('Enter');
  });
  const before = await canvasPrint(page, ID);
  await changes(page, () => setNumber(page, '數量', 100));
  await changes(page, () => setNumber(page, '拉長', 80));
  await changes(page, () => setNumber(page, '方向', 45));
  await button(page, '份量與形狀回到預設').click();
  await expect.poll(() => canvasPrint(page, ID)).toBe(before);
  await page.getByRole('switch', { name: '整張只用兩個顏色' }).click();
  await button(page, '黃底黑').click();
  /* 邊緣會有中間色；整張都塗滿 */
  await expect.poll(async () => (await look(page)).full).toBe(1);
  await page.getByRole('switch', { name: '塗滿底色' }).click();
  await expect.poll(async () => (await look(page)).full).toBeLessThan(0.6);
  await expect.poll(async () => (await look(page)).colors).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('疊加：加、複製、換順序、拿掉；在預覽上拖曳、縮放、旋轉', async ({ page }) => {
  const errors = await openTool(page, 'sakuga-fx');
  await small(page, 640, 360);
  await stopAt(page, 0.3);
  await tab(page, '疊加');
  const rows = page.locator('[data-layer-row]');
  await changes(page, () => button(page, '加一層').click());
  await expect(rows).toHaveCount(2);
  await setNumber(page, '縮放', 60);
  await setNumber(page, '從第幾格開始', 5);
  const handle = page.locator('[data-sticker]').and(button(page, '閃光'));
  const b = (await handle.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - 120, b.y + b.height / 2 - 40, { steps: 4 });
  await page.mouse.up();
  const x = page.getByRole('spinbutton', { name: '左右位置', exact: true });
  const y = page.getByRole('spinbutton', { name: '上下位置', exact: true });
  await expect.poll(async () => Number(await x.inputValue())).toBeLessThan(-20);
  expect(Number(await y.inputValue())).toBeGreaterThan(5);
  const at = Number(await x.inputValue());
  await handle.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(async () => Number(await x.inputValue())).toBeGreaterThan(at);
  /* 四角縮放、上面的控點旋轉；放開才算一步 */
  const drag = async (target: Locator, dx: number, dy: number) => {
    const r = (await target.boundingBox())!;
    const [px, py] = [r.x + r.width / 2, r.y + r.height / 2];
    await page.mouse.move(px, py);
    await page.mouse.down();
    await page.mouse.move(px + dx, py + dy, { steps: 5 });
    await page.mouse.up();
  };
  const size = page.getByRole('spinbutton', { name: '縮放', exact: true });
  await changes(page, () => drag(button(page, '縮放「閃光」（右下）'), 40, 40));
  await expect.poll(async () => Number(await size.inputValue())).toBeGreaterThan(75);
  await changes(page, () => drag(button(page, '旋轉「閃光」'), 90, 60));
  await tab(page, '樣子');
  const turn = page.getByRole('spinbutton', { name: '方向', exact: true });
  await expect.poll(async () => Number(await turn.inputValue())).toBeLessThan(-30);
  await nextStep(page);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => Number(await turn.inputValue())).toBe(0);
  await tab(page, '疊加');
  await button(page, '複製這一層').click();
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText('閃光');
  await button(page, '往前一層：爆炸').click();
  await expect(rows.nth(1)).toContainText('爆炸');
  await button(page, '拿掉：爆炸').click();
  await expect(rows).toHaveCount(2);
  await nextStep(page);
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect(rows).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('每一層分開匯出：一層一個檔案，疊回去和預覽一樣', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'sakuga-fx');
  await small(page, 320, 180);
  await tab(page, '匯出');
  await expect(page.getByRole('radiogroup', { name: '疊加的圖層' })).toHaveCount(0);
  await tab(page, '疊加');
  await button(page, '加一層').click();
  await stopAt(page, 0.2);
  await tab(page, '匯出');
  await pick(page, '疊加的圖層', '每一層分開');
  await page.getByRole('radio', { name: 'PNG', exact: true }).click();
  await page.getByRole('button', { name: /匯出 PNG/ }).click();
  const zip = await download(page, () => button(page, '打包成 ZIP').click());
  const files = unzipSync(await bytesOf(zip));
  expect(Object.keys(files).sort()).toEqual(['作畫特效-1-爆炸.png', '作畫特效-2-閃光.png']);
  const off = await page.getByTestId(ID).evaluate(
    async (e, list) => {
      const c = e as HTMLCanvasElement;
      const ctx = new OffscreenCanvas(c.width, c.height).getContext('2d')!;
      const pixels = () => ctx.getImageData(0, 0, c.width, c.height).data;
      const filled: number[] = [];
      for (const data of list) {
        ctx.drawImage(await createImageBitmap(new Blob([new Uint8Array(data)])), 0, 0);
        filled.push(pixels().filter((v, i) => i % 4 === 3 && v > 0).length);
      }
      const want = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      const got = pixels();
      let worst = 0;
      for (let i = 0; i < want.length; i += 4)
        /* 半透明的像素換算時會差一點，用乘過透明度的值比 */
        for (let k = 0; k < 3; k++)
          worst = Math.max(
            worst,
            Math.abs(want[i + k]! * want[i + 3]! - got[i + k]! * got[i + 3]!) / 255,
          );
      return { worst, filled };
    },
    Object.keys(files)
      .sort()
      .map((f) => [...files[f]!]),
  );
  expect(off.filled[0]).toBeGreaterThan(0);
  expect(off.filled[1]).toBeGreaterThan(off.filled[0]!);
  expect(off.worst).toBeLessThan(6);
  expect(errors).toEqual([]);
});

test('匯出：WebP、連番 PNG、精靈圖；專案檔存了再開', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'sakuga-fx');
  await pick(page, '特效', '閃光');
  await small(page, 160, 90);
  await setNumber(page, '一共幾格', 12);
  await choose(page, '一張圖停幾格', '兩格換一張');
  await choose(page, '時間的快慢', '先忍住再爆發');
  await page.getByRole('switch', { name: '衝擊格' }).click();
  await setNumber(page, '一次放幾個', 2);
  await tab(page, '匯出');
  await expect(page.getByText(/快速閃爍/)).toBeVisible();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await page.getByRole('button', { name: /匯出 WebP/ }).click();
  await expect(link).toHaveAttribute('download', '作畫特效-閃光.webp', { timeout: 60_000 });
  expect((await bytesOf(await download(page, () => link.click()))).includes('ANMF')).toBe(true);
  await page.getByRole('radio', { name: '連番 PNG', exact: true }).click();
  await page.getByRole('button', { name: /匯出 連番 PNG/ }).click();
  await expect(link).toHaveAttribute('download', /\.zip$/, { timeout: 60_000 });
  const files = unzipSync(await bytesOf(await download(page, () => link.click())));
  const names = Object.keys(files)
    .filter((f) => f.endsWith('.png'))
    .sort();
  /* 12 格加最後一格空的 */
  expect(names).toHaveLength(13);
  const visible = await page.evaluate(
    async (data) => {
      const image = await createImageBitmap(new Blob([new Uint8Array(data)]));
      const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, image.width, image.height).data.some((v) => v > 0);
    },
    [...files[names.at(-1)!]!],
  );
  expect(visible).toBe(false);

  await button(page, '精靈圖').click();
  await setNumber(page, '每一格的寬度', 80);
  const zip = await download(page, () => button(page, '下載精靈圖（PNG 與 JSON）').click());
  const sheet = unzipSync(await bytesOf(zip));
  const info = JSON.parse(Buffer.from(sheet['作畫特效-閃光.json']!).toString());
  expect(info).toMatchObject({ frameWidth: 80, frameHeight: 45, frames: 12, fps: 24, loop: false });
  const png = Buffer.from(sheet['作畫特效-閃光.png']!);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([info.columns * 80, info.rows * 45]);

  await nextStep(page);
  await tab(page, '特效');
  const menu = button(page, '專案');
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await readFile(await file.path());
  const flash = page.getByRole('radio', { name: '閃光', exact: true });
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(flash).not.toBeChecked();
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
  await expect(flash).toBeChecked();
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('sakuga-fx', (page) => stopAt(page, 0.3));
});
