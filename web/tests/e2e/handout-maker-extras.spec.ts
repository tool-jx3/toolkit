/**
 * 線索道具產生器：KIIN 證據資料剩下的七個小功能（2026-12-07 補充，規格 F76～F80、D34／D43／D45 修訂）：
 * - 證據小物四邊的控點：只改寬或只改高、對邊不動、一次一步復原；
 * - 散開時拖曳碎片（滑鼠與方向鍵）、存檔往返、散開的 PNG 照拖過的位置、碎片 ZIP 不變、排回原位；
 * - 預覽的手形、空白鍵拖曳平移、0 看全部；文字欄裡的空白鍵與 0 照常輸入；快捷鍵說明；
 * - 資料摘要；證據包的內容勾選（存在預覽設定）；1.5 倍（單張、清單全部、碎片、QR 碼的檢查）；
 * - 報紙的號數・版面與剪影（橫書、直書；拿掉之後和以前逐像素相同）；窄畫面沒有橫向捲動。
 */
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { checkQrPixels } from '../../src/core/qr/check';
import { buildQrEmbed, type QrEmbed } from '../../src/core/qr/embed';
import { getTool, outputDir } from '../../src/registry';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('handout-maker') ?? { id: 'handout-maker', status: 'next' })}/`;

test.use({ viewport: { width: 1280, height: 900 } });

interface Mark {
  id: string;
  kind: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
}

interface Handout {
  id: string;
  theme: string;
  title: string;
  width: number;
  height: number;
  marks?: Mark[];
  news?: Record<string, string>;
  tear?: { mode: string; moved?: { index: number; dx: number; dy: number }[] };
}

/* ---------- 共用 ---------- */

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(canvas(page)).toBeVisible();
  return errors;
}

const canvas = (page: Page) => page.getByTestId('handout-canvas');
const tab = (page: Page, name: '內容' | '外觀' | '圖片' | '證據') =>
  page.getByRole('tab', { name });
const toast = (page: Page, text: string | RegExp) =>
  page.getByRole('region', { name: /^通知/ }).getByText(text);
const exportPanel = (page: Page) => page.getByRole('region', { name: '匯出' });

function hook<T>(page: Page, name: string, ...args: unknown[]): Promise<T> {
  return page.evaluate(
    ([n, a]) =>
      (
        window as unknown as { __handoutMaker: Record<string, (...x: unknown[]) => unknown> }
      ).__handoutMaker[n as string](...(a as unknown[])) as T,
    [name, args] as const,
  );
}
const active = (page: Page) => hook<Handout>(page, 'active');
const view = (page: Page) =>
  hook<{
    hand: boolean;
    pan: { x: number; y: number };
    zoom: number | 'fit';
    piece: number | null;
  }>(page, 'view');

async function choose(page: Page, trigger: Locator, label: string) {
  await trigger.click();
  await page
    .getByRole('option', { name: new RegExp(`^${label.replace(/[()（）]/g, '.')}`) })
    .click();
}

async function example(page: Page, name: string) {
  await tab(page, '內容').click();
  await page.getByTestId('examples-open').click();
  await page
    .getByTestId('examples')
    .getByRole('button', { name: new RegExp(`^${name}`) })
    .click();
  await page.getByRole('button', { name: '加成新的一張' }).click();
  await expect(toast(page, `已套用「${name}」的範例`)).toBeVisible();
}

const hash = (page: Page) =>
  canvas(page).evaluate((c) => (c as HTMLCanvasElement).toDataURL('image/png'));

/** 畫面不再變之後的樣子 */
async function settled(page: Page): Promise<string> {
  let prev = '';
  let cur = await hash(page);
  for (let i = 0; i < 20 && cur !== prev; i++) {
    prev = cur;
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 120))));
    cur = await hash(page);
  }
  return cur;
}

const pngSize = (bytes: Uint8Array) => {
  const ihdr = readIhdr(parseChunks(bytes));
  return [ihdr.width, ihdr.height];
};

function readPng(bytes: Uint8Array) {
  const chunks = parseChunks(bytes);
  const ihdr = readIhdr(chunks);
  const idat = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data);
  const all = new Uint8Array(idat.reduce((n, d) => n + d.length, 0));
  let o = 0;
  for (const d of idat) {
    all.set(d, o);
    o += d.length;
  }
  const px = decodePixels(all, ihdr.width, ihdr.height, ihdr.colorType);
  return { width: ihdr.width, height: ihdr.height, px };
}

/** 1.5 倍的 PNG 裡 QR 碼那一塊照每一格的顏色讀回來（位置與邊長各自四捨五入到輸出的像素） */
function readQr15(
  png: ReturnType<typeof readPng>,
  qr: QrEmbed,
  box: { x: number; y: number; size: number },
) {
  const px = Math.round(box.size * 1.5);
  const [x0, y0] = [Math.round(box.x * 1.5), Math.round(box.y * 1.5)];
  const built = buildQrEmbed(qr, px, null);
  if (!built.ok) throw new Error(built.error);
  const pixels = new Uint8ClampedArray(px * px * 4);
  for (let y = 0; y < px; y++)
    for (let x = 0; x < px; x++) {
      const k = ((y0 + y) * png.width + x0 + x) * 4;
      pixels.set(png.px.subarray(k, k + 4), (y * px + x) * 4);
    }
  return checkQrPixels({
    pixels,
    width: px,
    height: px,
    grid: built.scene.grid,
    expected: built.code,
  });
}

async function setTarget(page: Page, aria: string) {
  await exportPanel(page).getByRole('radio', { name: aria }).click();
}

async function setScale(page: Page, percent: number) {
  await exportPanel(page).getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option', { name: new RegExp(`^${percent}%`) }).click();
}

async function exportFile(page: Page) {
  await exportPanel(page).getByRole('button', { name: /^匯出/ }).click();
  const result = page.getByTestId('export-result');
  await expect(result).toBeVisible({ timeout: 60_000 });
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    result.getByRole('link', { name: '下載' }).click(),
  ]);
  return {
    name: dl.suggestedFilename(),
    bytes: new Uint8Array(readFileSync((await dl.path()) as string)),
  };
}

async function drag(page: Page, target: Locator, dx: number, dy: number) {
  await target.scrollIntoViewIfNeeded();
  const b = await target.boundingBox();
  if (!b) throw new Error('看不到要拖的東西');
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 3 });
  await page.mouse.move(x + dx, y + dy, { steps: 3 });
  await page.mouse.up();
}

async function noHorizontalScroll(page: Page, what: string) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, `${what}：不應出現橫向捲動`).toBeLessThanOrEqual(cw);
}

/* ---------- 1. 四邊的控點 ---------- */

test('證據小物四邊的控點：只改寬或只改高、對邊不動、一次一步復原（F44、D34 修訂）', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '證據').click();
  await page.locator('[data-add="redact"]').click();
  const before = (await active(page)).marks?.[0] as Mark;
  expect([before.w, before.h, before.rot]).toEqual([140, 22, 0]);
  /* 四角＋四邊；四角照舊維持比例 */
  await expect(page.locator('[data-sticker-corner]')).toHaveCount(4);
  await expect(page.locator('[data-sticker-edge]')).toHaveCount(4);
  /* 預覽的顯示倍率（螢幕 px ÷ 畫面 px） */
  const box = await canvas(page).boundingBox();
  if (!box) throw new Error('no canvas');
  const scale = box.width / 384;
  /* 右邊（細長的塗黑條：放在外側）往右拖 50：寬剛好多 50 螢幕 px（按下時不跳）、高不變、左邊不動 */
  await expect(page.locator('[data-sticker-edge="e"]')).toHaveAttribute('data-outside', 'true');
  await drag(page, page.locator('[data-sticker-edge="e"]'), 50, 30);
  let m = (await active(page)).marks?.[0] as Mark;
  expect(m.w).toBeCloseTo(before.w + 50 / scale, 0);
  expect(m.h).toBe(before.h);
  expect(m.cx - m.w / 2).toBeCloseTo(before.cx - before.w / 2, 0);
  expect(m.cy).toBe(before.cy);
  /* 下邊往下：高變大、寬不變、上邊不動 */
  const mid = m;
  await drag(page, page.locator('[data-sticker-edge="s"]'), 10, 40);
  m = (await active(page)).marks?.[0] as Mark;
  expect(m.h).toBeCloseTo(mid.h + 40 / scale, 0);
  expect(m.w).toBe(mid.w);
  expect(m.cy - m.h / 2).toBeCloseTo(mid.cy - mid.h / 2, 0);
  /* 一次拖曳一步復原 */
  await page.keyboard.press('Control+z');
  expect((await active(page)).marks?.[0]).toMatchObject({ w: mid.w, h: mid.h });
  /* 屬性欄的寬、高（鍵盤）：↑ 加 1、Shift＋↑ 加 10，只改那一邊 */
  const w = page.getByTestId('mark-props').getByRole('spinbutton', { name: '寬' });
  await w.focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Shift+ArrowUp');
  m = (await active(page)).marks?.[0] as Mark;
  expect([m.w, m.h]).toEqual([Math.round((mid.w + 11) * 10) / 10, mid.h]);
  expect(errors).toEqual([]);
});

test('小物拖到預覽的邊緣：浮動工具列（複製、刪除）夾在舞台裡面、按鈕點得到；不在邊緣時位置不變（共用 LayoutCanvas，2026-12-09）', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '證據').click();
  await page.locator('[data-add="redact"]').click();
  const bar = page.getByTestId('sticker-toolbar');
  const stage = page.getByTestId('layout-canvas');
  const mark = page.locator('[data-sticker]').first();
  await expect(bar).toBeVisible();
  /* 不在邊緣：照以前以中心置中（transform 的寫法沒變） */
  expect(await bar.evaluate((el) => el.style.transform)).toMatch(
    /^translate\([\d.]+px, [\d.]+px\) scale\([\d.]+\) translateX\(-50%\)$/,
  );
  /* 工具列與舞台四邊的距離（負的＝被切掉） */
  const gaps = async () => {
    const b = (await bar.boundingBox()) as { x: number; y: number; width: number; height: number };
    const c = (await stage.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    return [b.x - c.x, c.x + c.width - b.x - b.width, b.y - c.y, c.y + c.height - b.y - b.height];
  };
  for (const [where, dx, dy] of [
    ['左邊', -2000, 0],
    ['右邊', 4000, 0],
    ['左下', -4000, 3000],
  ] as const) {
    await drag(page, mark, dx, dy);
    await expect(bar).toBeVisible();
    await expect
      .poll(async () => Math.min(...(await gaps())), { message: `${where}：工具列在舞台裡面` })
      .toBeGreaterThanOrEqual(-0.5);
  }
  /* 夾回來之後按鈕照樣點得到：複製多一個 */
  const before = (await active(page)).marks?.length ?? 0;
  await bar.getByRole('button', { name: '複製' }).click();
  await expect.poll(async () => (await active(page)).marks?.length ?? 0).toBe(before + 1);
  expect(errors).toEqual([]);
});

test('細長的小物轉到各種角度：四角、四邊、旋轉的控點都在最上面（點得到），四角與四邊拖得動（D49 驗證後修正）', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '證據').click();
  await page.locator('[data-add="redact"]').click();
  await expect(page.getByTestId('sticker-toolbar')).toBeVisible();
  const rot = page.getByTestId('mark-props').getByRole('spinbutton', { name: '角度' });
  const handles = page.locator('[data-sticker-corner], [data-sticker-edge]');
  for (const angle of [0, 30, 60, 90, -90, 150, 180]) {
    await rot.fill(String(angle));
    await rot.press('Enter');
    expect((await active(page)).marks?.[0].rot).toBe(angle);
    await expect(page.getByTestId('sticker-toolbar')).toBeVisible();
    /* 每一個控點（含旋轉）的中心點拿到的都是控點本身（沒有被工具列或別的東西蓋住） */
    const all = page.locator('[data-sticker-corner], [data-sticker-edge], [data-sticker-rotate]');
    const n = await all.count();
    expect(n).toBe(9);
    for (let i = 0; i < n; i++) {
      const top = await all.nth(i).evaluate((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        /* 旋轉控點裡面是圖示（svg），點到它照樣是那顆按鈕 */
        return !!hit && (hit === el || el.contains(hit));
      });
      expect(
        top,
        `${angle}°：${await all.nth(i).getAttribute('aria-label')} 的中心點應該是控點本身`,
      ).toBe(true);
    }
    /* 四角與四邊都拖得動：往外拖（中心 → 控點的方向）就變大；一次一步，復原回到原樣 */
    const m0 = (await active(page)).marks?.[0] as Mark;
    const frame = await page.getByTestId('sticker-frame').boundingBox();
    if (!frame) throw new Error('no frame');
    const [fx, fy] = [frame.x + frame.width / 2, frame.y + frame.height / 2];
    for (let i = 0; i < (await handles.count()); i++) {
      const hb = await handles.nth(i).boundingBox();
      if (!hb) throw new Error('no handle');
      const [hx, hy] = [hb.x + hb.width / 2, hb.y + hb.height / 2];
      const d = Math.hypot(hx - fx, hy - fy) || 1;
      await page.mouse.move(hx, hy);
      await page.mouse.down();
      await page.mouse.move(hx + ((hx - fx) / d) * 20, hy + ((hy - fy) / d) * 20, { steps: 3 });
      await page.mouse.up();
      const m1 = (await active(page)).marks?.[0] as Mark;
      const what = `${angle}°：${await handles.nth(i).getAttribute('aria-label')}`;
      expect(m1.w * m1.h, `${what} 拖了沒有變大`).toBeGreaterThan(m0.w * m0.h + 50);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.keyboard.press('Control+z');
      expect((await active(page)).marks?.[0], `${what} 復原`).toMatchObject({
        w: m0.w,
        h: m0.h,
        cx: m0.cx,
        cy: m0.cy,
      });
    }
  }
  expect(errors).toEqual([]);
});

/* ---------- 2. 散開時拖曳碎片 ---------- */

test('散開時拖曳碎片：滑鼠與方向鍵、存檔往返、散開的 PNG 照位置、碎片 ZIP 不變、排回原位（F76、D43 修訂）', {
  tag: '@serial',
}, async ({ page }) => {
  const errors = await open(page);
  await example(page, '新聞與 UV');
  await tab(page, '證據').click();
  await choose(page, page.getByTestId('tear-select'), '左右兩片');
  /* 拖之前的碎片 ZIP 與散開的 PNG */
  await setTarget(page, '把這一張的碎片存成 ZIP（VTT 用）');
  const zip0 = unzipSync((await exportFile(page)).bytes);
  await page.getByRole('radio', { name: '散開確認' }).click();
  await expect(page.getByTestId('pieces-reset')).toBeDisabled();
  const view0 = await canvas(page).getAttribute('data-view');
  await setTarget(page, '只匯出目前這一張');
  const one0 = await exportFile(page);
  expect(one0.name).toBe('山城旅社住客失蹤 房內只留濕腳印_散開.png');
  const pieces = page.getByTestId('pieces-layer').locator('[data-piece]');
  await expect(pieces).toHaveCount(2);
  /* 把右邊那一片往右下拖：存成 tear.moved、整張加大（右邊、下面） */
  const right = pieces.nth(1);
  const p0 = await right.getAttribute('data-place');
  await drag(page, right, 60, 40);
  let h = await active(page);
  expect(h.tear?.moved).toHaveLength(1);
  const moved = h.tear?.moved?.[0] as { index: number; dx: number; dy: number };
  expect(moved.index).toBe(1);
  expect(moved.dx).toBeGreaterThan(40);
  expect(moved.dy).toBeGreaterThan(20);
  expect(await right.getAttribute('data-place')).not.toBe(p0);
  const view1 = await canvas(page).getAttribute('data-view');
  const [w0, h0] = (view0 as string).split('x').map(Number);
  const [w1, h1] = (view1 as string).split('x').map(Number);
  expect(w1).toBeGreaterThan(w0);
  expect(h1).toBeGreaterThan(h0);
  /* 方向鍵：拖曳之後焦點在那一片上；每按一次一步復原 */
  await expect(right).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Shift+ArrowUp');
  h = await active(page);
  expect(h.tear?.moved?.[0]).toEqual({ index: 1, dx: moved.dx - 1, dy: moved.dy - 10 });
  await page.keyboard.press('Control+z');
  expect((await active(page)).tear?.moved?.[0]).toEqual({
    index: 1,
    dx: moved.dx - 1,
    dy: moved.dy,
  });
  /* 散開的 PNG 照拖過的位置（大小＝預覽的範圍 × 2）；和拖之前不同 */
  const view2 = (await canvas(page).getAttribute('data-view')) as string;
  const [w2, h2] = view2.split('x').map(Number);
  const one1 = await exportFile(page);
  expect(pngSize(one1.bytes)).toEqual([w2 * 2, h2 * 2]);
  expect(Buffer.from(one1.bytes).equals(Buffer.from(one0.bytes))).toBe(false);
  /* 碎片 ZIP 不受影響（逐位元組相同的每一片與位置清單） */
  await setTarget(page, '把這一張的碎片存成 ZIP（VTT 用）');
  const zip1 = unzipSync((await exportFile(page)).bytes);
  expect(Object.keys(zip1).sort()).toEqual(Object.keys(zip0).sort());
  for (const k of Object.keys(zip0))
    expect(Buffer.from(zip1[k]).equals(Buffer.from(zip0[k])), k).toBe(true);
  /* 存檔往返：專案檔帶著 moved，開回來照樣 */
  await page.getByRole('button', { name: '專案' }).click();
  const [pd] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  ]);
  const projectPath = (await pd.path()) as string;
  const pj = JSON.parse(
    strFromU8(unzipSync(new Uint8Array(readFileSync(projectPath)))['project.json']),
  );
  const saved = pj.data.items.find((x: Handout) => x.id === h.id);
  expect(saved.tear.moved).toEqual([{ index: 1, dx: moved.dx - 1, dy: moved.dy }]);
  /* 排回原位：拿掉 moved、整張回到原本的大小、散開的 PNG 和拖之前逐位元組相同 */
  await page.getByTestId('pieces-reset').click();
  expect((await active(page)).tear?.moved).toBeUndefined();
  await expect(canvas(page)).toHaveAttribute('data-view', view0 as string);
  await setTarget(page, '只匯出目前這一張');
  expect(Buffer.from((await exportFile(page)).bytes).equals(Buffer.from(one0.bytes))).toBe(true);
  /* 開回專案檔：拖過的位置回來 */
  await page.getByRole('button', { name: '專案' }).click();
  await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
  ]);
  await chooser.setFiles(projectPath);
  await expect(toast(page, '已開啟專案檔')).toBeVisible();
  await page.getByRole('list', { name: '線索道具清單' }).getByRole('listitem').nth(1).click();
  expect((await active(page)).id).toBe(h.id);
  await expect(canvas(page)).toHaveAttribute('data-view', view2);
  /* 換撕法：拖過的位置拿掉 */
  await choose(page, page.getByTestId('tear-select'), '上下兩片');
  expect((await active(page)).tear?.moved).toBeUndefined();
  expect(errors).toEqual([]);
});

/* ---------- 3. 預覽的平移 ---------- */

test('預覽的手形、空白鍵拖曳平移、0 看全部；文字欄裡的空白鍵與 0 照常輸入；快捷鍵說明（F77）', async ({
  page,
}) => {
  const errors = await open(page);
  const stage = page.getByRole('region', { name: '線索道具的預覽' });
  const zoomBtn = stage.locator('xpath=..').getByRole('button', { name: /^目前縮放/ });
  /* 放大一點（才看得出平移） */
  await page.getByRole('button', { name: '放大', exact: true }).click();
  expect((await view(page)).zoom).not.toBe('fit');
  await expect(zoomBtn).toBeVisible();
  /* 手形：拖曳＝平移，不會動到證據小物 */
  await tab(page, '證據').click();
  await page.locator('[data-add="stamp"]').click();
  const mark0 = (await active(page)).marks?.[0] as Mark;
  await page.getByTestId('hand-tool').click();
  expect((await view(page)).hand).toBe(true);
  await drag(page, page.locator('[data-sticker]').first(), 80, 50);
  let v = await view(page);
  expect(v.pan.x).toBeGreaterThan(60);
  expect(v.pan.y).toBeGreaterThan(30);
  expect((await active(page)).marks?.[0]).toMatchObject({ cx: mark0.cx, cy: mark0.cy });
  await page.getByTestId('hand-tool').click();
  expect((await view(page)).hand).toBe(false);
  /* 0：看全部（符合畫面、平移歸零） */
  await page.locator('body').click({ position: { x: 640, y: 5 } });
  await page.keyboard.press('0');
  v = await view(page);
  expect(v.zoom).toBe('fit');
  expect(v.pan).toEqual({ x: 0, y: 0 });
  /* 按住空白鍵拖曳（游標在預覽上）：平移；放開空白鍵後拖曳小物照常 */
  const sb = await stage.boundingBox();
  if (!sb) throw new Error('no stage');
  await page.mouse.move(sb.x + 30, sb.y + 30);
  await page.keyboard.down(' ');
  await page.mouse.down();
  await page.mouse.move(sb.x + 90, sb.y + 70, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up(' ');
  v = await view(page);
  expect(v.pan).toEqual({ x: 60, y: 40 });
  expect((await active(page)).marks?.[0]).toMatchObject({ cx: mark0.cx, cy: mark0.cy });
  /* 符合畫面的按鈕也讓平移歸零 */
  await page.getByRole('button', { name: '符合畫面' }).click();
  expect((await view(page)).pan).toEqual({ x: 0, y: 0 });
  /* 文字欄裡的空白鍵與 0 照常輸入（游標在預覽上也一樣） */
  await tab(page, '內容').click();
  const title = page.locator('[data-field="title"]');
  await title.click();
  await title.press('End');
  await page.mouse.move(sb.x + 40, sb.y + 40);
  await page.keyboard.type(' 0 0');
  expect((await active(page)).title).toBe('線索一：停在三點十七分的懷錶 0 0');
  v = await view(page);
  expect(v.pan).toEqual({ x: 0, y: 0 });
  /* 快捷鍵說明 */
  await page.locator('body').click({ position: { x: 640, y: 5 } });
  await page.keyboard.press('?');
  const help = page.getByRole('dialog');
  await expect(help.getByText('看全部（符合畫面）')).toBeVisible();
  await expect(help.getByText('按住：拖曳平移預覽（游標在預覽上時）')).toBeVisible();
  await expect(help.getByText('散開的碎片（選取時）')).toBeVisible();
  expect(errors).toEqual([]);
});

/* ---------- 4、5. 資料摘要、證據包的勾選 ---------- */

test('資料摘要；證據包的內容勾選存在預覽設定、照勾選打包（F78、F79）', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '證據').click();
  const sum = page.getByTestId('evidence-summary');
  await expect(sum.locator('[data-sum="theme"]')).toContainText('基本');
  await expect(sum.locator('[data-sum="censor"]')).toContainText('1 段');
  await expect(page.getByTestId('summary-decoded')).toHaveText('解讀後：本文的塗黑 1 段顯示原文。');
  await example(page, '新聞與 UV');
  await tab(page, '證據').click();
  await expect(sum.locator('[data-sum="marks"]')).toContainText('5 個');
  await expect(sum.locator('[data-sum="bars"]')).toContainText('1 條');
  await expect(sum.locator('[data-sum="uv"]')).toContainText('2 個');
  await expect(sum.locator('[data-sum="tear"]')).toContainText('不撕');
  await choose(page, page.getByTestId('tear-select'), '十字四片');
  await expect(sum.locator('[data-sum="tear"]')).toContainText('4 片');
  await expect(page.getByTestId('summary-decoded')).toHaveText(
    '解讀後：本文的塗黑 1 段顯示原文、拿掉塗黑條 1 條。',
  );
  /* 證據包：預設全勾（＝以前）；預覽設定沒有 pack */
  const prefs0 = await page.evaluate(() =>
    localStorage.getItem('trpg-toolkit:handout-maker:preview'),
  );
  expect(prefs0).not.toContain('pack');
  await setTarget(page, '把這一張存成證據包（ZIP）');
  const parts = page.getByTestId('pack-parts');
  for (const name of ['UV・魯米諾版', 'GM 用文字', '碎片（發現時）與位置清單'])
    await expect(parts.getByRole('checkbox', { name })).toBeChecked();
  let names = Object.keys(unzipSync((await exportFile(page)).bytes));
  expect(names).toContain('GM 用文字.txt');
  expect(names.some((n) => n.endsWith('_UV.png'))).toBe(true);
  expect(names.filter((n) => n.startsWith('碎片/'))).toHaveLength(5);
  /* 拿掉 UV 與碎片：只剩發現時、解讀後、GM 用文字 */
  await parts.getByRole('checkbox', { name: 'UV・魯米諾版' }).click();
  await parts.getByRole('checkbox', { name: '碎片（發現時）與位置清單' }).click();
  names = Object.keys(unzipSync((await exportFile(page)).bytes)).sort();
  expect(names).toEqual(
    [
      'GM 用文字.txt',
      '山城旅社住客失蹤 房內只留濕腳印_發現時.png',
      '山城旅社住客失蹤 房內只留濕腳印_解讀後.png',
    ].sort(),
  );
  /* 存在預覽設定，重新整理後照舊 */
  expect(await hook(page, 'prefs')).toMatchObject({
    pack: { uv: false, gm: true, pieces: false },
  });
  await page.reload();
  await expect(canvas(page)).toBeVisible();
  await expect(parts.getByRole('checkbox', { name: 'GM 用文字' })).toBeChecked();
  await expect(parts.getByRole('checkbox', { name: 'UV・魯米諾版' })).not.toBeChecked();
  /* 沒有 UV 的東西、沒有撕碎的那一張：兩個勾選停用 */
  await example(page, '基本');
  await expect(parts.getByRole('checkbox', { name: /^UV・魯米諾版/ })).toBeDisabled();
  await expect(parts.getByRole('checkbox', { name: /^碎片/ })).toBeDisabled();
  /* 窄畫面：摘要與勾選都不擠出橫向捲動 */
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await tab(page, '證據').click();
    await expect(sum).toBeVisible();
    await noHorizontalScroll(page, `${width} 寬`);
  }
  expect(errors).toEqual([]);
});

/* ---------- 6. 1.5 倍 ---------- */

test('1.5 倍：單張、複製圖片、清單全部、碎片 ZIP、說明文字、QR 碼的一格大小（F26、F28、F37、F67、D45 修訂）', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page);
  await setScale(page, 150);
  expect((await hook<{ scale: number }>(page, 'prefs')).scale).toBe(1.5);
  await tab(page, '外觀').click();
  await expect(page.getByTestId('size-output')).toHaveText('匯出 1.5 倍：576 × 792 px');
  /* 這一張 */
  await setTarget(page, '只匯出目前這一張');
  const one = await exportFile(page);
  expect(one.name).toBe('線索一：停在三點十七分的懷錶.png');
  expect(pngSize(one.bytes)).toEqual([576, 792]);
  /* 寬是奇數：四捨五入 */
  await page.getByRole('spinbutton', { name: '寬' }).fill('385');
  await page.getByRole('spinbutton', { name: '寬' }).press('Enter');
  await expect(page.getByTestId('size-output')).toHaveText('匯出 1.5 倍：578 × 792 px');
  expect(pngSize((await exportFile(page)).bytes)).toEqual([578, 792]);
  /* 複製圖片也照 1.5 倍 */
  await page.getByTestId('copy-image').click();
  await expect(toast(page, '已複製圖片')).toBeVisible();
  const copied = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const bmp = await createImageBitmap(await item.getType('image/png'));
    return [bmp.width, bmp.height];
  });
  expect(copied).toEqual([578, 792]);
  /* 碎片 ZIP：位置清單寫 1.5 倍、整張的大小同上 */
  await tab(page, '證據').click();
  await choose(page, page.getByTestId('tear-select'), '上下兩片');
  await setTarget(page, '把這一張的碎片存成 ZIP（VTT 用）');
  const zip = unzipSync((await exportFile(page)).bytes);
  expect(JSON.parse(strFromU8(zip['碎片位置.json']))).toMatchObject({
    width: 578,
    height: 792,
    scale: 1.5,
  });
  /* 清單裡全部 */
  await setTarget(page, '匯出清單裡的每一張');
  await exportPanel(page).getByRole('button', { name: /^匯出/ }).click();
  const batch = page.getByTestId('export-batch');
  await expect(batch).toContainText('共 1 個檔案', { timeout: 60_000 });
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    batch.getByRole('button', { name: '打包成 ZIP' }).click(),
  ]);
  const all = unzipSync(new Uint8Array(readFileSync((await dl.path()) as string)));
  expect(Object.values(all).map((b) => pngSize(b))).toEqual([[578, 792]]);
  /* QR 碼：寬 385（位置是半個像素）也一格對一格，匯出的 PNG 照每一格讀得出來 */
  await tab(page, '證據').click();
  await choose(page, page.getByTestId('tear-select'), '不撕');
  await tab(page, '圖片').click();
  await page.getByRole('switch', { name: '加 QR 碼' }).click();
  const check = page.getByTestId('qr-embed-check');
  await expect(check).toHaveAttribute('data-state', 'ok');
  await setTarget(page, '只匯出目前這一張');
  const h = (await active(page)) as Handout & { qr: QrEmbed };
  const png = readPng((await exportFile(page)).bytes);
  const r = readQr15(png, h.qr, { x: 385 - 20 - 112, y: 528 - 20 - 112, size: 112 });
  expect(r.decoded.ok && r.decoded.text).toBe('https://example.com/');
  /* 一格的大小照 1.5 倍算（大小 60：1.5 倍一格 3 px 提醒；2 倍 4 px 不提醒） */
  const size = page.getByRole('spinbutton', { name: 'QR 碼的大小' });
  await size.fill('60');
  await size.press('Enter');
  await expect(check).toHaveAttribute('data-state', 'small');
  await expect(page.getByTestId('qr-embed-small')).toContainText('一格只有約 3 px');
  await setScale(page, 200);
  await expect(check).toHaveAttribute('data-state', 'ok');
  expect(errors).toEqual([]);
});

/* ---------- 7. 報紙的號數・版面與剪影 ---------- */

test('報紙的號數・版面與剪影：橫書與直書都畫，拿掉之後和以前逐像素相同（F80）', async ({
  page,
}) => {
  const errors = await open(page);
  await example(page, '報紙');
  await tab(page, '內容').click();
  const base = await settled(page);
  /* 號數・版面：畫在日期列（預覽改變）；清空之後和以前相同 */
  const issue = page.locator('[data-field="news-issue"]');
  await issue.fill('第 12345 號　第 3 版');
  await expect.poll(() => hash(page)).not.toBe(base);
  expect((await active(page)).news?.issue).toBe('第 12345 號　第 3 版');
  await issue.fill('');
  await expect.poll(() => settled(page)).toBe(base);
  /* 剪影：沒有附圖時畫；人形與現場不同；關掉之後和以前相同 */
  const fig = page.getByRole('switch', { name: '沒有附圖時畫剪影' });
  await fig.click();
  await expect.poll(() => hash(page)).not.toBe(base);
  const person = await settled(page);
  await page.getByRole('radio', { name: '現場' }).click();
  await expect.poll(() => hash(page)).not.toBe(person);
  expect((await active(page)).news?.figure).toBe('scene');
  await fig.click();
  await expect.poll(() => settled(page)).toBe(base);
  /* 清空、關掉之後存檔裡也回到沒動過的樣子（沒有 news 欄位） */
  expect((await active(page)).news).toBeUndefined();
  /* 直書（新聞與 UV）：號數與剪影都畫；照片說明跟著剪影出現 */
  await example(page, '新聞與 UV');
  await tab(page, '內容').click();
  const vbase = await settled(page);
  await issue.fill('第 4812 號　社會版');
  await expect.poll(() => hash(page)).not.toBe(vbase);
  const withIssue = await settled(page);
  await fig.click();
  await expect.poll(() => hash(page)).not.toBe(withIssue);
  /* GM 用文字多一行號數 */
  await tab(page, '證據').click();
  await setTarget(page, '把這一張存成證據包（ZIP）');
  const gm = strFromU8(unzipSync((await exportFile(page)).bytes)['GM 用文字.txt']);
  expect(gm).toContain('號數・版面：第 4812 號　社會版');
  /* 窄畫面：報紙的欄位沒有橫向捲動 */
  await tab(page, '內容').click();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await noHorizontalScroll(page, `${width} 寬`);
  }
  expect(errors).toEqual([]);
});
