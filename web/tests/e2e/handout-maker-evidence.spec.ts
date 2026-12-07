/**
 * 線索道具產生器的證據資料（2026-12-07，規格 1.8～1.16；功能參考 KIIN「探索ハンドアウト・証拠資料制作スタジオ」）：
 * - 三種狀態（UV 下整張暗、隱形墨水與擦掉的血跡發光；解讀後塗黑解除）、左右比較的分割線；
 * - 證據小物：加、拖曳、方向鍵、旋轉（Shift 每 15°）、屬性欄、複製、刪除、復原；解讀後拿掉塗黑條；
 * - 紙張老化：只用在紙類、種子；古文書・手記（欄位、直書）、報紙直書；
 * - 簡訊的演出：手機畫面的欄位、逐則編輯、損壞與收回、外框、畫面主題；
 * - 撕碎：碎片 ZIP 拼回去和整張逐像素相同、散開；現場桌面；證據包與 GM 用文字；
 * - 窄畫面（390／360／320）沒有橫向捲動；自動儲存與專案檔帶著新欄位。
 */
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { getTool, outputDir } from '../../src/registry';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('handout-maker') ?? { id: 'handout-maker', status: 'next' })}/`;

test.use({ viewport: { width: 1280, height: 900 } });

type Rgba = [number, number, number, number];

interface Mark {
  id: string;
  kind: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
  text: string;
  wiped?: boolean;
  keep?: boolean;
}

interface Handout {
  id: string;
  theme: string;
  title: string;
  body: string;
  width: number;
  height: number;
  bgColor: string;
  textColor: string;
  marks?: Mark[];
  keepCensor?: boolean;
  aging?: Record<string, number | string>;
  vertical?: boolean;
  doc?: Record<string, string | boolean>;
  news?: Record<string, string>;
  chat?: {
    time: string;
    frame: boolean;
    screen: string;
    list: boolean;
    messages: { id: string; side: string; text: string; corrupt: boolean; recalled: boolean }[];
  };
  tear?: Record<string, number | string | boolean>;
  desk?: Record<string, number | string | boolean>;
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

async function active(page: Page): Promise<Handout> {
  return page.evaluate(() =>
    (window as unknown as { __handoutMaker: { active: () => Handout } }).__handoutMaker.active(),
  );
}

async function choose(page: Page, trigger: Locator, label: string) {
  await trigger.click();
  await page
    .getByRole('option', { name: new RegExp(`^${label.replace(/[()（）]/g, '.')}`) })
    .click();
}

async function setTheme(page: Page, label: string, id: string) {
  await tab(page, '內容').click();
  await choose(page, page.getByTestId('theme-select'), label);
  await expect(canvas(page)).toHaveAttribute('data-theme', id);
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

const viewRadio = (page: Page, aria: string) =>
  page.getByTestId('view-bar').getByRole('radio', { name: aria });
const UV = '黑光照下（UV・魯米諾）的樣子';
const FOUND = '發現時的樣子';
const DECODED = '解讀後的樣子（塗黑解除、亂碼還原）';

/** 預覽（2 倍）一個範圍（畫面 px）裡符合條件的像素比例 */
async function share(
  page: Page,
  rect: [number, number, number, number],
  test: 'cyan' | 'luminol' | 'dark' | 'ink',
): Promise<number> {
  return canvas(page).evaluate(
    (el, [rect, kind]) => {
      const c = el as HTMLCanvasElement;
      const [x0, y0, x1, y1] = (rect as number[]).map((v) => Math.round(v * 2));
      const d = c.getContext('2d')?.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      if (!d) return 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
        const ok =
          kind === 'cyan'
            ? r < 150 && g > 180 && b > 180
            : kind === 'luminol'
              ? b > 180 && g > 170 && b - r > 30
              : kind === 'dark'
                ? r + g + b < 140
                : r < 60 && g < 60 && b < 60;
        if (ok && d[i + 3] > 200) n++;
      }
      return n / (d.length / 4);
    },
    [rect, test] as const,
  );
}

/** 預覽一個範圍（畫面 px）的平均亮度（0～255） */
async function mean(page: Page, rect: [number, number, number, number]): Promise<number> {
  return canvas(page).evaluate((el, rect) => {
    const c = el as HTMLCanvasElement;
    const [x0, y0, x1, y1] = rect.map((v) => Math.round(v * 2));
    const d = c.getContext('2d')?.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    if (!d) return 0;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) / 3;
    return s / (d.length / 4);
  }, rect);
}

const hash = (page: Page) =>
  canvas(page).evaluate((c) => (c as HTMLCanvasElement).toDataURL('image/png'));

/** 字型載好、畫面不再變之後的樣子 */
async function settled(page: Page): Promise<string> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  let prev = '';
  let cur = await hash(page);
  for (let i = 0; i < 20 && cur !== prev; i++) {
    prev = cur;
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 120))));
    cur = await hash(page);
  }
  return cur;
}

function readPng(bytes: Uint8Array) {
  const chunks = parseChunks(bytes);
  const ihdr = readIhdr(chunks);
  const idat = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data);
  const all = new Uint8Array(idat.reduce((s, d) => s + d.length, 0));
  let o = 0;
  for (const d of idat) {
    all.set(d, o);
    o += d.length;
  }
  const px = decodePixels(all, ihdr.width, ihdr.height, ihdr.colorType);
  return {
    width: ihdr.width,
    height: ihdr.height,
    px,
    at: (x: number, y: number): Rgba => {
      const k = (y * ihdr.width + x) * 4;
      return [px[k], px[k + 1], px[k + 2], px[k + 3]];
    },
  };
}

async function setTarget(page: Page, aria: string) {
  await exportPanel(page).getByRole('radio', { name: aria }).click();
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

async function noHorizontalScroll(page: Page, what: string) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, `${what}：不應出現橫向捲動`).toBeLessThanOrEqual(cw);
}

/* ---------- 三種狀態 ---------- */

test('三種狀態：UV 下整張暗、隱形墨水與擦掉的血跡發光；解讀後塗黑解除；左右比較（F39～F42）', async ({
  page,
}) => {
  const errors = await open(page);
  await example(page, '新聞與 UV');
  const h = await active(page);
  expect(h.vertical).toBe(true);
  const ink = h.marks?.find((m) => m.kind === 'uvink') as Mark;
  const blood = h.marks?.find((m) => m.kind === 'blood') as Mark;
  const box = (m: Mark): [number, number, number, number] => [
    m.cx - m.w / 2,
    m.cy - m.h / 2,
    m.cx + m.w / 2,
    m.cy + m.h / 2,
  ];
  /* 塗黑條（轉 90°、解讀後拿掉）：中間那一段 */
  const bar = h.marks?.find((m) => m.kind === 'redact') as Mark;
  expect(bar.keep).toBeUndefined();
  const barCore: [number, number, number, number] = [
    bar.cx - 4,
    bar.cy - bar.w / 2 + 6,
    bar.cx + 4,
    bar.cy + bar.w / 2 - 6,
  ];
  /* 發現時：塗黑條是黑的；隱形墨水、擦掉的血跡看不到 */
  expect(await mean(page, barCore)).toBeLessThan(60);
  expect(await share(page, box(ink), 'cyan')).toBe(0);
  expect(await share(page, box(blood), 'luminol')).toBe(0);
  const found = await hash(page);
  await viewRadio(page, UV).click();
  await expect(canvas(page)).toHaveAttribute('data-state', 'uv');
  expect(await share(page, box(ink), 'cyan')).toBeGreaterThan(0.03);
  expect(await share(page, box(blood), 'luminol')).toBeGreaterThan(0.1);
  expect(await mean(page, [40, 40, 560, 180])).toBeLessThan(90);
  /* 解讀後：和發現時不同（塗黑的原文出現、塗黑條拿掉）、看不到隱形墨水 */
  await viewRadio(page, DECODED).click();
  await expect(canvas(page)).toHaveAttribute('data-state', 'decoded');
  expect(await hash(page)).not.toBe(found);
  expect(await mean(page, barCore)).toBeGreaterThan(120);
  expect(await share(page, box(ink), 'cyan')).toBe(0);
  const decoded = await hash(page);
  /* 保留本文的塗黑：本文的塗黑回來，塗黑條照樣拿掉（各自設定） */
  await tab(page, '證據').click();
  await page.getByRole('switch', { name: '解讀後保留本文的塗黑' }).click();
  expect((await active(page)).keepCensor).toBe(true);
  await expect.poll(() => hash(page)).not.toBe(decoded);
  expect(await hash(page)).not.toBe(found);
  expect(await mean(page, barCore)).toBeGreaterThan(120);
  /* 左右比較：左邊發現時、右邊 UV；分割線可以用鍵盤 */
  await viewRadio(page, FOUND).click();
  await page.getByRole('switch', { name: '左右比較' }).click();
  const cmp = page.getByTestId('compare-canvas');
  await expect(cmp).toHaveAttribute('data-state', 'uv');
  await expect(canvas(page)).toHaveAttribute('data-state', 'found');
  const divider = page.getByRole('slider', { name: '比較的分割線' });
  await expect(divider).toHaveAttribute('aria-valuenow', '50');
  await divider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(divider).toHaveAttribute('aria-valuenow', '55');
  await page.keyboard.press('Home');
  await expect(divider).toHaveAttribute('aria-valuenow', '0');
  await expect(cmp).toHaveAttribute('style', /inset\(0px 0px 0px 0%\)|inset\(0 0 0 0\.00%\)/);
  await page
    .getByTestId('view-bar')
    .getByRole('radio', { name: '右邊：解讀後的樣子（塗黑解除、亂碼還原）' })
    .click();
  await expect(cmp).toHaveAttribute('data-state', 'decoded');
  /* 拖曳分割線 */
  const sb = await canvas(page).boundingBox();
  if (!sb) throw new Error('no canvas');
  const db = await divider.boundingBox();
  if (!db) throw new Error('no divider');
  await page.mouse.move(db.x + db.width / 2, sb.y + sb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width * 0.25, sb.y + sb.height / 2, { steps: 4 });
  await page.mouse.up();
  const v = Number(await divider.getAttribute('aria-valuenow'));
  expect(v).toBeGreaterThan(20);
  expect(v).toBeLessThan(30);
  /* 比較只在預覽：匯出這一張的檔名照「狀態」 */
  await page.getByRole('switch', { name: '左右比較' }).click();
  await viewRadio(page, UV).click();
  const out = await exportFile(page);
  expect(out.name).toMatch(/_UV\.png$/);
  expect(errors).toEqual([]);
});

/* ---------- 證據小物 ---------- */

test('證據小物：加、拖曳、方向鍵、旋轉、屬性欄、複製、刪除、復原；塗黑條解讀後拿掉（F43～F47）', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '證據').click();
  const adds = page.getByTestId('mark-adds');
  await adds.getByRole('button', { name: '塗黑條' }).click();
  await expect(toast(page, '已加上「塗黑條」')).toBeVisible();
  let h = await active(page);
  expect(h.marks).toHaveLength(1);
  const m0 = h.marks?.[0] as Mark;
  expect(m0).toMatchObject({ kind: 'redact', cx: 192, cy: 264, w: 140, h: 22 });
  /* 預覽上：塗黑條的地方是深色 */
  const rect: [number, number, number, number] = [140, 258, 244, 270];
  expect(await share(page, rect, 'ink')).toBeGreaterThan(0.9);
  /* 拖曳移動（一步復原） */
  const sticker = page.locator(`[data-sticker="${m0.id}"]`);
  const b = await sticker.boundingBox();
  if (!b) throw new Error('no sticker');
  const sb = await canvas(page).boundingBox();
  const k = (sb?.width ?? 384) / 384;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 40 * k, b.y + b.height / 2 + 20 * k, { steps: 5 });
  await page.mouse.up();
  h = await active(page);
  expect(h.marks?.[0].cx).toBeCloseTo(232, 0);
  expect(h.marks?.[0].cy).toBeCloseTo(284, 0);
  /* 方向鍵（焦點不在表單上） */
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  h = await active(page);
  expect([Math.round(h.marks?.[0].cx ?? 0), Math.round(h.marks?.[0].cy ?? 0)]).toEqual([233, 294]);
  /* 復原：方向鍵兩步、拖曳一步 */
  for (let i = 0; i < 3; i++) await page.keyboard.press('Control+z');
  h = await active(page);
  expect([h.marks?.[0].cx, h.marks?.[0].cy]).toEqual([192, 264]);
  /* 旋轉控點（Shift 每 15°） */
  await page.locator(`[data-sticker="${m0.id}"]`).click();
  const rot = page.getByRole('button', { name: /旋轉/ });
  const rb = await rot.boundingBox();
  if (!rb) throw new Error('no rotate handle');
  await page.keyboard.down('Shift');
  await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2);
  await page.mouse.down();
  await page.mouse.move(rb.x + rb.width / 2 + 60 * k, rb.y + rb.height / 2 + 40 * k, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  h = await active(page);
  expect(Math.abs(h.marks?.[0].rot ?? 0)).toBeGreaterThan(0);
  expect((h.marks?.[0].rot ?? 0) % 15).toBe(0);
  /* 屬性欄：寬高分開改、角度 */
  const props = page.getByTestId('mark-props');
  await expect(props).toHaveAttribute('data-kind', 'redact');
  const w = props.getByRole('spinbutton', { name: '寬' });
  await w.fill('200');
  await w.press('Enter');
  const hh = props.getByRole('spinbutton', { name: '高' });
  await hh.fill('30');
  await hh.press('Enter');
  h = await active(page);
  expect([h.marks?.[0].w, h.marks?.[0].h]).toEqual([200, 30]);
  /* 解讀後拿掉（預設）；打開「解讀後照舊塗黑」就留著 */
  await props.getByRole('spinbutton', { name: '角度' }).fill('0');
  await props.getByRole('spinbutton', { name: '角度' }).press('Enter');
  await expect.poll(async () => (await active(page)).marks?.[0].rot).toBe(0);
  await viewRadio(page, DECODED).click();
  const wide: [number, number, number, number] = [100, 256, 284, 272];
  await expect.poll(() => share(page, wide, 'ink')).toBeLessThan(0.05);
  await props.getByRole('switch', { name: '解讀後照舊塗黑' }).click();
  await expect.poll(() => share(page, wide, 'ink')).toBeGreaterThan(0.8);
  await viewRadio(page, FOUND).click();
  /* 文字印章：文字欄；複製（工具列）往右下 12 px */
  await adds.getByRole('button', { name: '文字印章' }).click();
  await expect(props).toHaveAttribute('data-kind', 'stamp');
  await props.getByRole('textbox', { name: '文字' }).fill('機密');
  await props.getByRole('textbox', { name: '文字' }).blur();
  h = await active(page);
  const stamp = h.marks?.[1] as Mark;
  expect(stamp.text).toBe('機密');
  await page.getByRole('button', { name: '複製', exact: true }).first().click();
  h = await active(page);
  expect(h.marks).toHaveLength(3);
  expect([h.marks?.[2].cx, h.marks?.[2].cy, h.marks?.[2].text]).toEqual([
    stamp.cx + 12,
    stamp.cy + 12,
    '機密',
  ]);
  /* 擦掉的血跡：發現時看不到（操作層也不能點），從清單選取時出現框 */
  await adds.getByRole('button', { name: '擦掉的血跡' }).click();
  h = await active(page);
  const wiped = h.marks?.[3] as Mark;
  expect(wiped).toMatchObject({ kind: 'blood', wiped: true });
  await page.getByRole('button', { name: '取消選取' }).click();
  await expect(page.locator(`[data-sticker="${wiped.id}"]`)).toHaveCount(0);
  await viewRadio(page, UV).click();
  await expect(page.locator(`[data-sticker="${wiped.id}"]`)).toHaveCount(1);
  await viewRadio(page, FOUND).click();
  /* Delete 刪除；清單的疊放順序 */
  await page.getByRole('button', { name: '選取「擦掉的血跡」' }).click();
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('Delete');
  await expect(toast(page, '已刪除「擦掉的血跡」')).toBeVisible();
  expect((await active(page)).marks).toHaveLength(3);
  await page.getByRole('button', { name: '往下疊（文字印章）' }).last().click();
  h = await active(page);
  expect(h.marks?.map((m) => m.kind)).toEqual(['redact', 'stamp', 'stamp']);
  expect(h.marks?.[1].id).not.toBe(stamp.id);
  expect(errors).toEqual([]);
});

/* ---------- 紙張老化 ---------- */

test('紙張老化：焦邊、摺痕、種子；數位畫面的主題停用、不畫（F48～F51）', async ({ page }) => {
  const errors = await open(page);
  const before = await hash(page);
  await tab(page, '證據').click();
  const burn = page.getByRole('slider', { name: '焦邊' });
  await burn.focus();
  await page.keyboard.press('End');
  let h = await active(page);
  expect(h.aging).toMatchObject({ burn: 100, stains: 0, fold: 'none', seed: 1 });
  /* 邊緣變暗（左邊緣附近的平均亮度） */
  const edge: [number, number, number, number] = [2, 100, 10, 400];
  expect(await mean(page, edge)).toBeLessThan(200);
  await page.getByRole('radio', { name: '十字折' }).click();
  const once = await hash(page);
  await page.getByRole('button', { name: '換一個' }).first().click();
  h = await active(page);
  expect(h.aging?.seed).not.toBe(1);
  expect(await hash(page)).not.toBe(once);
  /* 數位畫面：停用、不畫（和沒有老化的同一個主題相同） */
  await setTheme(page, '終端機', 'terminal');
  const aged = await settled(page);
  await tab(page, '證據').click();
  await expect(page.getByTestId('aging-note')).toContainText('數位畫面的主題');
  await expect(page.getByRole('slider', { name: '焦邊' })).toBeDisabled();
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  h = await active(page);
  expect(h.theme).toBe('basic');
  expect(await hash(page)).toBe(before);
  await setTheme(page, '終端機', 'terminal');
  expect(await settled(page)).toBe(aged);
  expect(errors).toEqual([]);
});

/* ---------- 古文書・手記、報紙直書 ---------- */

test('古文書・手記：欄位、直書、格線、朱字；報紙直書的小標與照片說明（F52～F56）', async ({
  page,
}) => {
  const errors = await open(page);
  await setTheme(page, '古文書・手記', 'manuscript');
  for (const n of ['編號標籤', '日期', '署名'])
    await expect(page.getByRole('textbox', { name: n })).toBeVisible();
  await page.getByRole('textbox', { name: '署名' }).fill('守燈人　沈青');
  await page.getByRole('textbox', { name: '署名' }).blur();
  let h = await active(page);
  expect(h.doc).toMatchObject({ signature: '守燈人　沈青', rule: 'none', rubric: true });
  const horiz = await hash(page);
  await page.getByRole('switch', { name: '直書' }).click();
  expect((await active(page)).vertical).toBe(true);
  const vert = await hash(page);
  expect(vert).not.toBe(horiz);
  await page.getByRole('radio', { name: '方格' }).click();
  expect(await hash(page)).not.toBe(vert);
  await page.getByRole('switch', { name: '朱字（首字裝飾、落款的朱印）' }).click();
  h = await active(page);
  expect(h.doc).toMatchObject({ rule: 'grid', rubric: false });
  /* 放不下時提醒 */
  const body = page.locator('[data-field="body"]');
  await body.fill('長'.repeat(2000));
  await body.blur();
  await expect(page.getByTestId('overflow-notice')).toBeVisible();
  /* 報紙：直書打開時才有小標、照片說明（直書是每一張的設定，換主題時照舊） */
  await setTheme(page, '報紙', 'newspaper');
  const vswitch = page.getByRole('switch', { name: '直書' });
  await expect(vswitch).toBeChecked();
  await vswitch.click();
  await expect(page.getByRole('textbox', { name: '小標' })).toBeHidden();
  await vswitch.click();
  await page.getByRole('textbox', { name: '小標' }).fill('房門反鎖');
  await page.getByRole('textbox', { name: '照片說明' }).fill('二樓的房間');
  await page.getByRole('textbox', { name: '照片說明' }).blur();
  h = await active(page);
  expect(h.news).toEqual({ subhead: '房門反鎖', caption: '二樓的房間' });
  expect(errors).toEqual([]);
});

/* ---------- 簡訊 ---------- */

test('簡訊的演出：狀態列、逐則編輯、損壞與收回、外框、畫面主題（F58～F62）', async ({ page }) => {
  const errors = await open(page);
  await setTheme(page, '簡訊', 'sms');
  const legacy = await hash(page);
  expect((await active(page)).chat).toBeUndefined();
  await page.getByRole('textbox', { name: '時間' }).fill('02:14');
  await page.getByRole('textbox', { name: '時間' }).blur();
  let h = await active(page);
  expect(h.chat?.time).toBe('02:14');
  expect(await hash(page)).not.toBe(legacy);
  /* 逐則編輯：本文轉成訊息 */
  await page.getByRole('switch', { name: '逐則編輯' }).click();
  await expect(page.getByTestId('body-list-note')).toBeVisible();
  const list = page.getByTestId('message-list');
  const items = list.locator('[data-message]');
  const count = await items.count();
  expect(count).toBeGreaterThan(2);
  h = await active(page);
  expect(h.chat?.messages.map((m) => m.side)).toContain('self');
  /* 第 1 則改成損壞：發現時亂碼、解讀後原文 */
  await items.first().getByRole('switch', { name: '損壞' }).click();
  const foundCorrupt = await hash(page);
  await viewRadio(page, DECODED).click();
  const decoded = await hash(page);
  expect(decoded).not.toBe(foundCorrupt);
  await viewRadio(page, FOUND).click();
  /* 收回 */
  await items.nth(1).getByRole('switch', { name: '收回' }).click();
  h = await active(page);
  expect(h.chat?.messages.slice(0, 2).map((m) => [m.corrupt, m.recalled])).toEqual([
    [true, false],
    [false, true],
  ]);
  /* 系統訊息、加一則、上移、刪除 */
  await list.getByTestId('message-add').click();
  const last = items.last();
  await last.getByRole('radio', { name: new RegExp(`第 ${count + 1} 則：系統`) }).click();
  await last.locator('[data-field="message-text"]').fill('未接來電（3）');
  await last.locator('[data-field="message-text"]').blur();
  await last.getByRole('button', { name: `第 ${count + 1} 則往上移` }).click();
  h = await active(page);
  expect(h.chat?.messages[count - 1]).toMatchObject({ side: 'system', text: '未接來電（3）' });
  await page.getByRole('button', { name: `刪除第 ${count} 則` }).click();
  expect((await active(page)).chat?.messages).toHaveLength(count);
  /* 外框關掉：左上角不透明（沒有圓角） */
  const corner = () =>
    canvas(page).evaluate((c) =>
      Array.from((c as HTMLCanvasElement).getContext('2d')?.getImageData(1, 1, 1, 1).data ?? []),
    );
  expect((await corner())[3]).toBe(0);
  await page.getByRole('switch', { name: '手機外框' }).click();
  expect((await corner())[3]).toBe(255);
  /* 畫面主題：顏色還是預設時一起換 */
  await page.getByRole('radio', { name: '暗', exact: true }).click();
  h = await active(page);
  expect([h.chat?.screen, h.bgColor, h.textColor]).toEqual(['dark', '#111216', '#e8e8ec']);
  expect(errors).toEqual([]);
});

/* ---------- 撕碎、桌面、證據包 ---------- */

test('撕碎：碎片 ZIP 拼回去和整張逐像素相同；散開；現場桌面；證據包與 GM 用文字（F63～F73）', {
  tag: '@serial',
}, async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page);
  await example(page, '古文書・手記');
  await tab(page, '證據').click();
  /* 碎片 ZIP 在撕碎之前停用 */
  await expect(
    exportPanel(page).getByRole('radio', { name: '把這一張的碎片存成 ZIP（VTT 用）' }),
  ).toBeDisabled();
  await choose(page, page.getByTestId('tear-select'), '十字四片');
  let h = await active(page);
  expect(h.tear).toMatchObject({ mode: 'cross4', rough: 50, gap: 28, tilt: true, seed: 1 });
  /* 整張（2 倍、發現時） */
  const full = readPng((await exportFile(page)).bytes);
  expect([full.width, full.height]).toEqual([864, 1152]);
  /* 碎片 ZIP */
  await setTarget(page, '把這一張的碎片存成 ZIP（VTT 用）');
  const zip = await exportFile(page);
  expect(zip.name).toMatch(/_碎片\.zip$/);
  const entries = unzipSync(zip.bytes);
  const info = JSON.parse(strFromU8(entries['碎片位置.json']));
  expect(info).toMatchObject({ width: 864, height: 1152, scale: 2, state: 'found' });
  expect(info.pieces.map((p: { file: string }) => p.file)).toEqual([
    '碎片01.png',
    '碎片02.png',
    '碎片03.png',
    '碎片04.png',
  ]);
  const back = new Uint8Array(full.px.length);
  const owner = new Int8Array(full.width * full.height).fill(-1);
  let overlap = 0;
  for (const [i, p] of info.pieces.entries()) {
    const png = readPng(entries[p.file]);
    expect([png.width, png.height]).toEqual([p.width, p.height]);
    expect(png.width).toBeLessThan(full.width);
    for (let y = 0; y < png.height; y++)
      for (let x = 0; x < png.width; x++) {
        const s = (y * png.width + x) * 4;
        if (!png.px[s + 3]) continue;
        const q = (p.y + y) * full.width + p.x + x;
        if (owner[q] >= 0) overlap++;
        owner[q] = i;
        back.set(png.px.subarray(s, s + 4), q * 4);
      }
  }
  expect(overlap).toBe(0);
  let diff = 0;
  for (let i = 0; i < back.length; i += 4)
    if (
      full.px[i + 3] !== back[i + 3] ||
      (full.px[i + 3] &&
        (full.px[i] !== back[i] ||
          full.px[i + 1] !== back[i + 1] ||
          full.px[i + 2] !== back[i + 2]))
    )
      diff++;
  expect(diff, '拼回去和整張不同的像素').toBe(0);
  /* 散開：整張變大、不能編輯證據小物 */
  await page.getByRole('radio', { name: '散開確認' }).click();
  await expect(canvas(page)).not.toHaveAttribute('data-view', '432x576');
  await expect(page.locator('[data-sticker]')).toHaveCount(0);
  await expect(page.getByText('散開確認時不能編輯證據小物')).toBeVisible();
  await page.getByRole('radio', { name: '合起來編輯' }).click();
  await expect(canvas(page)).toHaveAttribute('data-view', '432x576');
  /* 現場桌面：四周留邊（長邊的 16%＝92 px）；碎片 ZIP 照樣透明、不帶桌面 */
  await page.getByRole('radio', { name: '偵探桌' }).click();
  await expect(canvas(page)).toHaveAttribute('data-view', '616x760');
  await setTarget(page, '只匯出目前這一張');
  const desk = readPng((await exportFile(page)).bytes);
  expect([desk.width, desk.height]).toEqual([1232, 1520]);
  expect(desk.at(4, 4)[3]).toBe(255);
  await setTarget(page, '把這一張的碎片存成 ZIP（VTT 用）');
  const zip2 = unzipSync((await exportFile(page)).bytes);
  expect(Buffer.from(zip2['碎片01.png']).equals(Buffer.from(entries['碎片01.png']))).toBe(true);
  /* 證據包：發現時、解讀後、UV（有隱形墨水）、碎片、GM 用文字 */
  await setTarget(page, '把這一張存成證據包（ZIP）');
  const pack = await exportFile(page);
  expect(pack.name).toBe('燈塔看守日誌・殘頁_證據包.zip');
  const pe = unzipSync(pack.bytes);
  expect(Object.keys(pe).sort()).toEqual(
    [
      'GM 用文字.txt',
      '燈塔看守日誌・殘頁_UV.png',
      '燈塔看守日誌・殘頁_發現時.png',
      '燈塔看守日誌・殘頁_解讀後.png',
      '碎片/碎片01.png',
      '碎片/碎片02.png',
      '碎片/碎片03.png',
      '碎片/碎片04.png',
      '碎片/碎片位置.json',
    ].sort(),
  );
  expect(readPng(pe['燈塔看守日誌・殘頁_發現時.png']).width).toBe(1232);
  const gm = strFromU8(pe['GM 用文字.txt']);
  expect(gm).toContain('1. 「鑰匙已交給碼頭的老周」');
  expect(gm).toContain('隱形墨水：「燈下第三塊磚」');
  expect(gm).toContain('UV 印章・魔法陣：「眼」');
  expect(gm).toContain('撕法：十字四片');
  /* 複製 GM 用文字 */
  await page.getByTestId('copy-gm').click();
  await expect(toast(page, '已複製 GM 用文字')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(gm);
  h = await active(page);
  expect(h.desk).toMatchObject({ kind: 'wood', props: true });
  expect(errors).toEqual([]);
});

/* ---------- 範例、窄畫面、儲存 ---------- */

test('範例 15 張（含 3 張示範）；窄畫面沒有橫向捲動；自動儲存與專案檔帶著新欄位（F29、F30、F55、F75）', async ({
  page,
}) => {
  const errors = await open(page);
  await page.getByTestId('examples-open').click();
  await expect(page.getByTestId('examples').getByRole('button')).toHaveCount(15);
  await page.keyboard.press('Escape');
  await example(page, '手機訊息損壞與還原');
  let h = await active(page);
  expect(h.chat?.list).toBe(true);
  expect(h.chat?.messages.some((m) => m.corrupt)).toBe(true);
  await example(page, '手記直書');
  await tab(page, '證據').click();
  await page
    .getByRole('button', { name: /^選取「/ })
    .first()
    .click();
  const before = await active(page);
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const t of ['內容', '外觀', '圖片', '證據'] as const) {
      await tab(page, t).click();
      await noHorizontalScroll(page, `${width} ${t}`);
    }
  }
  /* 簡訊的逐則編輯也不橫向捲動 */
  await page.getByRole('list', { name: '線索道具清單' }).getByText('小雯（姊姊）').click();
  await tab(page, '內容').click();
  await noHorizontalScroll(page, '320 簡訊');
  /* 重新整理之後還在 */
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  await expect(canvas(page)).toBeVisible();
  const all = await page.evaluate(
    () =>
      (
        window as unknown as { __handoutMaker: { doc: () => { items: Handout[] } } }
      ).__handoutMaker.doc().items,
  );
  h = all.find((x) => x.id === before.id) as Handout;
  expect(h).toEqual(before);
  /* 專案檔往返 */
  await page.getByRole('button', { name: '專案' }).click();
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  ]);
  const project = JSON.parse(
    strFromU8(unzipSync(new Uint8Array(readFileSync((await dl.path()) as string)))['project.json']),
  );
  const saved = project.data.items.find((x: Handout) => x.id === before.id);
  expect(saved).toEqual(before);
  expect(errors).toEqual([]);
});

/* ---------- 修正輪（2026-12-07）：拖曳時重用底層、大的匯出的進度與取消 ---------- */

const hook = <T>(page: Page, name: string) =>
  page.evaluate(
    (n) =>
      (window as unknown as { __handoutMaker: Record<string, () => unknown> }).__handoutMaker[n](),
    name,
  ) as Promise<T>;

/** 下一個畫面之後 */
const frames = (page: Page) =>
  page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))),
  );

test('拖曳證據小物：預覽重用小物底下那一層，拖曳中與放開後都和整張重畫逐像素相同；快捷鍵說明列出按鍵（F44、F51）', async ({
  page,
}) => {
  const errors = await open(page);
  await example(page, '古文書・手記');
  await tab(page, '證據').click();
  await page.getByTestId('mark-adds').getByRole('button', { name: '文字印章' }).click();
  await settled(page);
  const before = await hook<number>(page, 'underReuses');
  const added = (await active(page)).marks?.at(-1) as Mark;
  const sticker = page.locator(`[data-sticker="${added.id}"]`);
  const drag = async () => {
    const b = await sticker.boundingBox();
    if (!b) throw new Error('no sticker');
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) {
      await page.mouse.move(b.x + b.width / 2 - i * 9, b.y + b.height / 2 - i * 7);
      await frames(page);
    }
    /* 還按著：拖曳中的預覽 */
    await expect.poll(() => hash(page)).toBe(await hook<string>(page, 'fresh'));
    await page.mouse.up();
    await frames(page);
    await expect.poll(() => hash(page)).toBe(await hook<string>(page, 'fresh'));
  };
  await drag();
  expect(await hook<number>(page, 'underReuses')).toBeGreaterThan(before + 3);
  expect((await active(page)).marks?.at(-1)?.cx).toBeLessThan(added.cx - 40);
  /* UV・魯米諾：整張暗下來、發光的東西在小物之上，也和整張重畫相同 */
  await viewRadio(page, UV).click();
  await expect(canvas(page)).toHaveAttribute('data-state', 'uv');
  await drag();
  /* 改小物以外的東西（老化）之後不能用舊的底層 */
  await page.getByRole('slider', { name: '焦邊' }).focus();
  await page.keyboard.press('ArrowRight');
  await frames(page);
  await expect.poll(() => hash(page)).toBe(await hook<string>(page, 'fresh'));
  /* 快捷鍵說明也列出小物與分隔線的按鍵 */
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('Shift+Slash');
  const help = page.getByRole('dialog', { name: '快捷鍵' });
  await expect(help).toContainText('證據小物（選取時）');
  await expect(help).toContainText('按住：旋轉時每 15°');
  await expect(help).toContainText('左右比較的分隔線');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

async function setScale(page: Page, percent: 100 | 200 | 300) {
  await exportPanel(page).getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option', { name: new RegExp(`^${percent}%`) }).click();
}

/** 匯出時進度列出現過的文字（依序、不重複） */
async function watchProgress(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __labels: string[]; __watch?: MutationObserver };
    w.__labels = [];
    w.__watch?.disconnect();
    const grab = () => {
      const bar = document.querySelector('[role="progressbar"]');
      const id = bar?.getAttribute('aria-labelledby');
      const t = id ? document.getElementById(id)?.textContent : null;
      if (t && w.__labels.at(-1) !== t) w.__labels.push(t);
    };
    w.__watch = new MutationObserver(grab);
    w.__watch.observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  return () => page.evaluate(() => (window as unknown as { __labels: string[] }).__labels.slice());
}

test('大的匯出：碎片 ZIP 與證據包顯示進度（第幾片）、可以取消；輸出很大時先提醒（F67、F72）', {
  tag: '@serial',
}, async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await open(page);
  await example(page, '古文書・手記');
  await tab(page, '外觀').click();
  for (const name of ['寬', '高']) {
    const input = page.getByRole('spinbutton', { name });
    await input.fill('2400');
    await input.press('Enter');
  }
  expect([(await active(page)).width, (await active(page)).height]).toEqual([2400, 2400]);
  await tab(page, '證據').click();
  await choose(page, page.getByTestId('tear-select'), '十字四片');
  await setTarget(page, '把這一張的碎片存成 ZIP（VTT 用）');
  /* 2 倍：4,800 × 4,800 px，超過約 4,096 × 4,096 時提醒 */
  await expect(page.getByTestId('big-export')).toContainText('4,800 × 4,800 px');
  await setScale(page, 100);
  await expect(page.getByTestId('big-export')).toHaveCount(0);
  /* 1 倍整個跑完：進度依序是準備、畫整張、切開、一片一片存、打包 */
  const labels = await watchProgress(page);
  const zip = await exportFile(page);
  expect(zip.name).toMatch(/_碎片\.zip$/);
  const seen = await labels();
  expect(seen).toEqual(
    expect.arrayContaining(['畫整張…', '切碎片…', '存第 1 / 4 片…', '存第 4 / 4 片…', '打包 ZIP…']),
  );
  expect(seen.indexOf('切碎片…')).toBeLessThan(seen.indexOf('存第 1 / 4 片…'));
  /* 3 倍（7,200 × 7,200 px）：開始之後取消，回到可以匯出、沒有結果 */
  await setScale(page, 300);
  await expect(page.getByTestId('big-export')).toContainText('7,200 × 7,200 px');
  await exportPanel(page).getByRole('button', { name: /^匯出/ }).click();
  const bar = exportPanel(page).getByRole('progressbar');
  await expect(bar).toBeVisible();
  await expect
    .poll(async () => (await labels()).some((t) => t === '切碎片…' || t.startsWith('存第')), {
      timeout: 60_000,
    })
    .toBe(true);
  await exportPanel(page).getByRole('button', { name: '取消' }).click();
  await expect(bar).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByTestId('export-result')).toHaveCount(0);
  await expect(exportPanel(page).getByRole('button', { name: /^匯出/ })).toBeEnabled();
  /* 證據包（1 倍）：每個狀態一步，再切碎片 */
  await setScale(page, 100);
  await setTarget(page, '把這一張存成證據包（ZIP）');
  const labels2 = await watchProgress(page);
  const pack = await exportFile(page);
  expect(pack.name).toMatch(/_證據包\.zip$/);
  expect(await labels2()).toEqual(
    expect.arrayContaining([
      '發現時：畫第 1 / 3 張…',
      '解讀後：畫第 2 / 3 張…',
      'UV・魯米諾：畫第 3 / 3 張…',
      '存第 4 / 4 片…',
    ]),
  );
  expect(errors).toEqual([]);
});
