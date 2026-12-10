/**
 * 立繪裁切器的臉部對齊（規格 1.7、3.6；2026-12-09，參考 retzrs-ops/portrait-cutter）的端對端測試：
 * - 切換裁切方式；輸出尺寸的預設集與自訂尺寸；導引的滑桿、推擠與回到預設；設定記在另一個鍵（原本的設定不變）、重新整理後恢復；
 * - 下載的 PNG 和參考做法（瀏覽器讀到的原圖像素 → face.ts＋process.ts）逐像素相同：整張放進框、倍率的數字欄、方向鍵；
 *   透明保持透明、空白處的顏色；效果開著時預覽與下載相同；
 * - 和 Pillow 13 的參考輸出逐像素相同（直長的圖放進頭像會先縱向再橫向；含半透明；2026-12-10 修正輪）；
 * - 標出臉的位置：頭頂與下巴落在導引的 %；拖曳、滾輪（以游標／框的中心）、Ctrl＋滾輪是預覽本身的縮放；
 *   [ ／ ]、C、＋／−；放大的提醒；
 * - 批次：同尺寸的圖都用這個位置、下載並到下一張、全部下載——每一張的臉一樣大、位置一致；
 * - 切回依角色高度：預覽與下載和切換前相同；
 * - 390／320 寬沒有橫向捲動；1280 與 390 的視覺回歸基準。
 */
import { readFileSync } from 'node:fs';
import { type Download, expect, type Page, test } from '@playwright/test';
import { encodePng } from '../../src/core/encode/png';
import type { PixelBuffer } from '../../src/core/image';
import { getTool, outputDir } from '../../src/registry';
import {
  type FaceGuide,
  type FaceView,
  faceFromView,
  facePlan,
  faceStageLayout,
  hexRgb,
  panView,
  viewFromFace,
  wholeImageView,
  zoomViewAt,
} from '../../src/tools/ccfolia-cropper/face';
import {
  type EffectParams,
  type FaceJob,
  renderFaceOutput,
} from '../../src/tools/ccfolia-cropper/process';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('ccfolia-cropper') ?? { id: 'ccfolia-cropper', status: 'next' })}/`;
const FACE_KEY = 'trpg-toolkit:ccfolia-cropper:face:preview';
const MAIN_KEY = 'trpg-toolkit:ccfolia-cropper';
const SKIN: [number, number, number] = [250, 214, 182];

type Rgb = [number, number, number];

/* ---------- 測試圖 ---------- */

async function pngOf(
  w: number,
  h: number,
  paint: (set: (x: number, y: number, c: Rgb, a?: number) => void) => void,
) {
  const px = new Uint8Array(w * h * 4);
  paint((x, y, c, a = 255) => px.set([...c, a], (y * w + x) * 4));
  return Buffer.from(await encodePng(px, w, h));
}

/** 透明底的立繪：臉是橢圓（x0～x1、y0～y1，邊緣一圈半透明），下面是身體 */
const portrait = (
  w: number,
  h: number,
  face: { x0: number; y0: number; x1: number; y1: number },
  body: Rgb = [60, 90, 200],
) =>
  pngOf(w, h, (set) => {
    const cx = (face.x0 + face.x1) / 2;
    const cy = (face.y0 + face.y1) / 2;
    const rx = (face.x1 - face.x0) / 2;
    const ry = (face.y1 - face.y0) / 2;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
        if (d <= 1) set(x, y, SKIN);
        else if (d <= 1.04) set(x, y, SKIN, 110);
        else if (y >= face.y1 - 2 && Math.abs(x + 0.5 - cx) < rx * 1.5) set(x, y, body);
      }
  });

const file = (name: string, buffer: Buffer, mimeType = 'image/png') => ({ name, mimeType, buffer });

/* ---------- 頁面操作 ---------- */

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
  await expect(page.getByRole('heading', { level: 1, name: '立繪裁切器' })).toBeVisible();
  return errors;
}

const dropZone = (page: Page) => page.getByRole('group', { name: '把 PNG／WebP 立繪拖到這裡' });
const status = (page: Page) => page.getByTestId('status-text');
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const layer = (page: Page) => page.getByTestId('face-layer');
/** 「超出原圖的地方」的填法（預覽的背景也有「透明」） */
const fillRadio = (page: Page, name: '透明' | '顏色') =>
  page.getByRole('radiogroup', { name: '填法' }).getByRole('radio', { name, exact: true });
const stage = (page: Page) => page.getByRole('region', { name: '裁切預覽' });

async function load(page: Page, files: ReturnType<typeof file>[], expected: string) {
  await dropZone(page).locator('input[type=file]').setInputFiles(files);
  await expect(status(page)).toHaveText(expected);
}

async function faceMode(page: Page) {
  await page.getByRole('radio', { name: '臉部對齊' }).click();
  await expect(page.getByRole('radio', { name: '臉部對齊' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
}

async function choosePreset(page: Page, label: string) {
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option', { name: label }).click();
  await expect(page.getByRole('combobox', { name: '尺寸' })).toContainText(label);
}

async function fillNumber(page: Page, name: string, v: number) {
  const box = page.getByRole('spinbutton', { name, exact: true });
  await box.fill(String(v));
  await box.press('Enter');
}

/** 預覽目前的位置（完整精度） */
async function viewOfLayer(page: Page): Promise<FaceView> {
  return JSON.parse((await layer(page).getAttribute('data-view')) ?? 'null') as FaceView;
}

/** 原圖的一點在螢幕上的位置（照預覽的版面換算） */
async function screenOf(
  page: Page,
  out: { width: number; height: number },
  sx: number,
  sy: number,
) {
  const box = (await layer(page).boundingBox())!;
  const v = await viewOfLayer(page);
  const lay = faceStageLayout(out);
  const k = box.width / lay.width;
  return {
    x: box.x + k * (lay.margin + out.width / 2 + (sx - v.cx) * v.scale),
    y: box.y + k * (lay.margin + out.height / 2 + (sy - v.cy) * v.scale),
  };
}

/** 點頭頂與下巴（原圖 px） */
async function markFace(
  page: Page,
  out: { width: number; height: number },
  top: { x: number; y: number },
  chin: { x: number; y: number },
) {
  await btn(page, '標出臉的位置').click();
  await expect(page.getByTestId('mark-prompt')).toContainText('點頭頂');
  const a = await screenOf(page, out, top.x, top.y);
  const b = await screenOf(page, out, chin.x, chin.y);
  await page.mouse.click(a.x, a.y);
  await expect(page.getByTestId('mark-prompt')).toContainText('再點下巴');
  await page.mouse.click(b.x, b.y);
  await expect(status(page)).toHaveText('已對齊：頭頂與下巴對到導引了。');
  await expect(layer(page)).toHaveAttribute('data-aligned', 'true');
}

async function downloadVia(page: Page, act: () => Promise<void>) {
  const wait = page.waitForEvent('download');
  await act();
  const d: Download = await wait;
  return { name: d.suggestedFilename(), bytes: readFileSync((await d.path())!) };
}
const downloadCurrent = (page: Page) => downloadVia(page, () => btn(page, '下載這張').click());

function pngPixels(bytes: Buffer): PixelBuffer {
  const chunks = parseChunks(bytes);
  const { width, height, bitDepth, colorType } = readIhdr(chunks);
  expect([bitDepth, colorType], '8-bit RGBA').toEqual([8, 6]);
  const z = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  return { width, height, data: decodePixels(z, width, height, colorType) };
}

/** 瀏覽器解碼原圖讀到的 RGBA（工具讀到的像素） */
async function pixelsOf(page: Page, bytes: Buffer): Promise<PixelBuffer> {
  const r = await page.evaluate(async (b64) => {
    const data = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([data]));
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(bmp, 0, 0);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    let s = '';
    for (let i = 0; i < px.length; i += 0x8000)
      s += String.fromCharCode(...px.subarray(i, i + 0x8000));
    return { width: bmp.width, height: bmp.height, b64: btoa(s) };
  }, bytes.toString('base64'));
  return { width: r.width, height: r.height, data: new Uint8Array(Buffer.from(r.b64, 'base64')) };
}

/** 參考做法：整張原圖 → face.ts 的配置 → process.ts 的輸出 */
function reference(
  src: PixelBuffer,
  out: { width: number; height: number },
  view: FaceView,
  background: string | null = null,
  effects: EffectParams | null = null,
) {
  const job: FaceJob = {
    source: { data: Uint8ClampedArray.from(src.data), width: src.width, height: src.height },
    plan: facePlan(src, out, view),
    width: out.width,
    height: out.height,
    effects,
    background: background ? hexRgb(background) : null,
  };
  return renderFaceOutput(job);
}

function diffCount(a: PixelBuffer, b: { data: ArrayLike<number>; width: number; height: number }) {
  expect([a.width, a.height]).toEqual([b.width, b.height]);
  let n = 0;
  for (let i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) n++;
  return n;
}

const pixel = (img: PixelBuffer, x: number, y: number) => {
  const i = (y * img.width + x) * 4;
  return Array.from(img.data.subarray(i, i + 4));
};

/** 輸出裡臉（完全不透明的皮膚色）的範圍 */
function skinBounds(img: PixelBuffer) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++) {
      const [r, g, b, a] = pixel(img, x, y);
      if (
        a === 255 &&
        Math.abs(r - SKIN[0]) < 12 &&
        Math.abs(g - SKIN[1]) < 12 &&
        Math.abs(b - SKIN[2]) < 12
      ) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x + 1);
        y1 = Math.max(y1, y + 1);
      }
    }
  return { x0, y0, x1, y1 };
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

const ICON = { width: 256, height: 256 };
const ICON_GUIDE: FaceGuide = { top: 10, chin: 75, cx: 50, width: 78 };

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

test('臉部對齊：切換、預設集與自訂尺寸、導引（推擠、回到預設）；設定記在另一個鍵，原本的設定不變', async ({
  page,
}) => {
  const errors = await open(page);
  const mainBefore = await page.evaluate((k) => localStorage.getItem(k), MAIN_KEY);
  /* 預設是依角色高度：臉部對齊的欄位不出現 */
  await expect(page.getByRole('radio', { name: '依角色高度' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.getByRole('combobox', { name: '尺寸' })).toHaveCount(0);
  await faceMode(page);
  await expect(page.getByRole('combobox', { name: '裁切基準' })).toHaveCount(0);
  await expect(page.getByText('載入立繪後，在這裡把臉對到導引')).toBeVisible();
  /* 沒有圖時：下載、標出臉的位置等都停用 */
  for (const name of ['下載這張', '下載並到下一張', '全部下載', '標出臉的位置', '整張放進框'])
    await expect(btn(page, name)).toBeDisabled();

  await load(
    page,
    [file('A.png', await portrait(400, 800, { x0: 150, y0: 60, x1: 250, y1: 200 }))],
    '已載入 1 張。',
  );
  await expect(page.getByTestId('output-size')).toHaveText('輸出 256 × 256 px');
  await expect(page.getByTestId('face-state')).toHaveText('還沒對齊（整張放進框）');
  await choosePreset(page, '直式 3:4（768 × 1024）');
  await expect(page.getByTestId('output-size')).toHaveText('輸出 768 × 1024 px');
  await expect(page.getByRole('slider', { name: '頭頂的高度' })).toHaveAttribute(
    'aria-valuenow',
    '10',
  );
  await expect(page.getByRole('slider', { name: '下巴的高度' })).toHaveAttribute(
    'aria-valuenow',
    '42',
  );
  await choosePreset(page, '自訂尺寸');
  await fillNumber(page, '寬', 300);
  await fillNumber(page, '高', 9999);
  await expect(page.getByTestId('output-size')).toHaveText('輸出 300 × 8192 px');
  await fillNumber(page, '高', 400);
  await expect(page.getByTestId('output-size')).toHaveText('輸出 300 × 400 px');
  await expect(page.getByRole('slider', { name: '頭頂的高度' })).toHaveAttribute(
    'aria-valuenow',
    '12',
  );

  /* 導引：頭頂推到下巴時下巴跟著往下；回到預設 */
  const reset = btn(page, '回到預設');
  await expect(reset).toBeDisabled();
  await fillNumber(page, '頭頂的高度', 60);
  await expect(page.getByRole('slider', { name: '下巴的高度' })).toHaveAttribute(
    'aria-valuenow',
    '65',
  );
  await fillNumber(page, '橫向位置', 40);
  await expect(reset).toBeEnabled();
  /* 換尺寸再換回來：各尺寸各自記住 */
  await choosePreset(page, '頭像 256 × 256');
  await expect(page.getByRole('slider', { name: '頭頂的高度' })).toHaveAttribute(
    'aria-valuenow',
    '10',
  );
  await choosePreset(page, '自訂尺寸');
  await expect(page.getByRole('slider', { name: '頭頂的高度' })).toHaveAttribute(
    'aria-valuenow',
    '60',
  );
  await expect(page.getByRole('slider', { name: '橫向位置' })).toHaveAttribute(
    'aria-valuenow',
    '40',
  );

  /* 空白處、滾輪的設定 */
  await fillRadio(page, '顏色').click();
  const bg = page.getByRole('textbox', { name: '空白處的顏色' });
  await bg.fill('#336699');
  await bg.press('Enter');
  await page.getByRole('checkbox', { name: '滾輪以游標為中心縮放' }).click();

  await expect
    .poll(() => page.evaluate((k) => localStorage.getItem(k) ?? '', FACE_KEY))
    .toContain('"background":"#336699"');
  /* 原本的設定（依角色高度）一個字都沒動 */
  expect(await page.evaluate((k) => localStorage.getItem(k), MAIN_KEY)).toBe(mainBefore);

  await page.reload();
  await expect(page.getByRole('radio', { name: '臉部對齊' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.getByRole('combobox', { name: '尺寸' })).toContainText('自訂尺寸');
  await expect(page.getByRole('spinbutton', { name: '寬', exact: true })).toHaveValue('300');
  await expect(page.getByRole('slider', { name: '頭頂的高度' })).toHaveAttribute(
    'aria-valuenow',
    '60',
  );
  await expect(fillRadio(page, '顏色')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('textbox', { name: '空白處的顏色' })).toHaveValue('#336699');
  await expect(page.getByRole('checkbox', { name: '滾輪以游標為中心縮放' })).not.toBeChecked();
  await btn(page, '回到預設').click();
  await expect(page.getByRole('slider', { name: '頭頂的高度' })).toHaveAttribute(
    'aria-valuenow',
    '12',
  );
  await expect(page.getByRole('slider', { name: '下巴的高度' })).toHaveAttribute(
    'aria-valuenow',
    '55',
  );
  /* 切回依角色高度也記住 */
  await page.getByRole('radio', { name: '依角色高度' }).click();
  await page.reload();
  await expect(page.getByRole('radio', { name: '依角色高度' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  expect(errors).toEqual([]);
});

test('臉部對齊：下載和參考做法逐像素相同（整張放進框、倍率的數字欄、方向鍵）；透明保持透明、空白處的顏色、效果', async ({
  page,
}) => {
  const errors = await open(page);
  await faceMode(page);
  const bytes = await portrait(300, 600, { x0: 100, y0: 40, x1: 200, y1: 180 });
  await load(page, [file('立繪 01.png', bytes)], '已載入 1 張。');
  const src = await pixelsOf(page, bytes);

  /* 整張放進框：256 × 256 裡 128 × 256 的圖，左右透明 */
  const whole = wholeImageView(src, ICON);
  let d = await downloadCurrent(page);
  expect(d.name).toBe('立繪 01_crop.png');
  let got = pngPixels(d.bytes);
  expect([got.width, got.height]).toEqual([256, 256]);
  expect(diffCount(got, reference(src, ICON, whole))).toBe(0);
  expect(pixel(got, 5, 128)).toEqual([0, 0, 0, 0]);

  /* 倍率的數字欄（以框的中心縮放）→ 方向鍵（Shift 10 px） */
  await fillNumber(page, '放大倍率（%）', 150);
  await expect(page.getByTestId('enlarge-warning')).toHaveText(
    '放大到原圖的 150%，圖可能會變得模糊或粗糙。',
  );
  await expect(page.getByTestId('face-state')).toHaveText('已對齊');
  let view = zoomViewAt(whole, 1.5, ICON, 128, 128);
  await layer(page).focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('ArrowUp');
  view = panView(panView(view, -10, 0), 0, -1);
  await expect(layer(page)).toHaveAttribute('data-cx', view.cx.toFixed(3));
  await expect(layer(page)).toHaveAttribute('data-cy', view.cy.toFixed(3));
  d = await downloadCurrent(page);
  got = pngPixels(d.bytes);
  expect(diffCount(got, reference(src, ICON, await viewOfLayer(page)))).toBe(0);

  /* 空白處填顏色 */
  await fillRadio(page, '顏色').click();
  const bg = page.getByRole('textbox', { name: '空白處的顏色' });
  await bg.fill('#00ff00');
  await bg.press('Enter');
  await btn(page, '整張放進框').click();
  await expect(page.getByTestId('face-state')).toHaveText('還沒對齊（整張放進框）');
  await expect(page.getByTestId('enlarge-warning')).toHaveCount(0);
  d = await downloadCurrent(page);
  got = pngPixels(d.bytes);
  expect(pixel(got, 5, 128)).toEqual([0, 255, 0, 255]);
  expect(diffCount(got, reference(src, ICON, whole, '#00ff00'))).toBe(0);
  /* 全部不透明 */
  let notOpaque = 0;
  for (let i = 3; i < got.data.length; i += 4) if (got.data[i] !== 255) notOpaque++;
  expect(notOpaque).toBe(0);

  /* 效果：預覽算好後下載，和參考做法（縮放 → 效果 → 空白處）相同 */
  await fillRadio(page, '透明').click();
  await page.getByRole('switch', { name: '套用效果' }).click();
  await expect(page.getByTestId('preview-canvas')).toHaveAttribute('data-fx', 'ready');
  d = await downloadCurrent(page);
  got = pngPixels(d.bytes);
  const fx: EffectParams = {
    style: 'stroke',
    color: '#ffffff',
    width: 5,
    blur: 12,
    offset: 8,
    opacity: 1,
  };
  expect(diffCount(got, reference(src, ICON, whole, null, fx))).toBe(0);
  /* 角色本身的像素不變（臉的中心） */
  expect(pixel(got, 128, 60)).toEqual([...SKIN, 255]);
  expect(errors).toEqual([]);
});

test('臉部對齊：和 Pillow 13 的參考輸出逐像素相同（直長的圖放進頭像：先縱向再橫向；含半透明）', async ({
  page,
}) => {
  /* 參考圖由本站自己的腳本用 Pillow 13.0 產生（tests/fixtures/ccfolia-cropper-face-tall*.png；150 × 400 → 256 × 256，整張放進框） */
  const errors = await open(page);
  await faceMode(page);
  for (const name of ['tall', 'tall-semi']) {
    const src = readFileSync(
      new globalThis.URL(`../fixtures/ccfolia-cropper-face-${name}.png`, import.meta.url),
    );
    const want = pngPixels(
      readFileSync(
        new globalThis.URL(`../fixtures/ccfolia-cropper-face-${name}-256.png`, import.meta.url),
      ),
    );
    await load(page, [file(`${name}.png`, src)], '已載入 1 張。');
    const got = pngPixels((await downloadCurrent(page)).bytes);
    expect(diffCount(got, want), name).toBe(0);
  }
  expect(errors).toEqual([]);
});

test('臉部對齊：標出臉的位置、拖曳、滾輪（游標／框的中心）、Ctrl＋滾輪、[ ／ ]、C；頭頂與下巴落在導引', async ({
  page,
}) => {
  const errors = await open(page);
  await faceMode(page);
  await load(
    page,
    [file('A.png', await portrait(400, 800, { x0: 150, y0: 60, x1: 250, y1: 200 }))],
    '已載入 1 張。',
  );

  /* Esc 取消標出 */
  await btn(page, '標出臉的位置').click();
  await expect(layer(page)).toHaveAttribute('data-marking', 'top');
  await page.keyboard.press('Escape');
  await expect(status(page)).toHaveText('已取消標出。');
  await expect(layer(page)).not.toHaveAttribute('data-marking', /./);

  await markFace(page, ICON, { x: 200, y: 60 }, { x: 200, y: 200 });
  let v = await viewOfLayer(page);
  /* 臉高 140 px → 導引的 65%（166.4 px） */
  expect(v.scale).toBeCloseTo(166.4 / 140, 1);
  /* 點的位置差 1 螢幕 px 時輸出差 unit px（輸出 px ÷ 螢幕 px） */
  const tol = faceStageLayout(ICON).width / (await layer(page).boundingBox())!.width + 1;
  let out = pngPixels((await downloadCurrent(page)).bytes);
  let b = skinBounds(out);
  expect(Math.abs(b.y0 - 25.6)).toBeLessThanOrEqual(tol);
  expect(Math.abs(b.y1 - 192)).toBeLessThanOrEqual(tol);
  expect(Math.abs((b.x0 + b.x1) / 2 - 128)).toBeLessThanOrEqual(tol);
  /* 點到的臉的位置（原圖 px） */
  const mark = faceFromView(v, ICON_GUIDE, ICON);

  /* 改導引：臉跟著到新的位置（頭頂 20%、下巴 60%、橫向 40%），位置照臉的位置重算 */
  await fillNumber(page, '頭頂的高度', 20);
  await fillNumber(page, '下巴的高度', 60);
  await fillNumber(page, '橫向位置', 40);
  const moved = viewFromFace(mark, { top: 20, chin: 60, cx: 40, width: 78 }, ICON);
  const now = await viewOfLayer(page);
  expect(now.scale).toBeCloseTo(moved.scale, 9);
  expect(now.cx).toBeCloseTo(moved.cx, 6);
  expect(now.cy).toBeCloseTo(moved.cy, 6);
  out = pngPixels((await downloadCurrent(page)).bytes);
  b = skinBounds(out);
  expect(Math.abs(b.y0 - 51.2)).toBeLessThanOrEqual(tol);
  expect(Math.abs(b.y1 - 153.6)).toBeLessThanOrEqual(tol);
  expect(Math.abs((b.x0 + b.x1) / 2 - 102.4)).toBeLessThanOrEqual(tol);
  await btn(page, '回到預設').click();

  /* 拖曳：螢幕上移動多少，圖就在框裡移動多少 */
  v = await viewOfLayer(page);
  const box = (await layer(page).boundingBox())!;
  const unit = faceStageLayout(ICON).width / box.width;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 - 20, { steps: 4 });
  await page.mouse.up();
  const dragged = await viewOfLayer(page);
  expect(dragged.scale).toBeCloseTo(v.scale, 5);
  expect(dragged.cx).toBeCloseTo(v.cx - (40 * unit) / v.scale, 1);
  expect(dragged.cy).toBeCloseTo(v.cy + (20 * unit) / v.scale, 1);

  /* 滾輪：每 100 px ×1.1，以游標為中心（游標下的原圖位置不動） */
  const at = { x: box.x + box.width * 0.3, y: box.y + box.height * 0.4 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(0, -100);
  await expect(layer(page)).toHaveAttribute('data-scale', (dragged.scale * 1.1).toFixed(6));
  const fx = (at.x - box.x) * unit - faceStageLayout(ICON).margin;
  const fy = (at.y - box.y) * unit - faceStageLayout(ICON).margin;
  const expected = zoomViewAt(dragged, dragged.scale * 1.1, ICON, fx, fy);
  const wheeled = await viewOfLayer(page);
  expect(wheeled.cx).toBeCloseTo(expected.cx, 1);
  expect(wheeled.cy).toBeCloseTo(expected.cy, 1);
  /* 關掉「以游標為中心」：以框的中心 */
  await page.getByRole('checkbox', { name: '滾輪以游標為中心縮放' }).click();
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(0, 100);
  const centered = zoomViewAt(wheeled, wheeled.scale / 1.1, ICON, 128, 128);
  await expect(layer(page)).toHaveAttribute('data-cx', centered.cx.toFixed(3));
  /* Ctrl＋滾輪是預覽本身的縮放（圖的倍率不變） */
  const before = await layer(page).getAttribute('data-scale');
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -100);
  await page.keyboard.up('Control');
  await expect(stage(page)).not.toHaveAttribute('data-zoom', '100');
  expect(await layer(page).getAttribute('data-scale')).toBe(before);
  await btn(page, '縮放歸位').click();

  /* [ ／ ] 縮放圖、C 整張放進框（焦點不在表單控制項上） */
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
  await page.keyboard.press(']');
  await expect(layer(page)).toHaveAttribute('data-scale', (Number(before) * 1.1).toFixed(6));
  await page.keyboard.press('[');
  await expect(layer(page)).toHaveAttribute('data-scale', Number(before).toFixed(6));
  await page.keyboard.press('c');
  await expect(page.getByTestId('face-state')).toHaveText('還沒對齊（整張放進框）');
  await expect(layer(page)).toHaveAttribute('data-scale', (256 / 800).toFixed(6));
  /* 快捷鍵說明換成臉部對齊的 */
  await page.keyboard.press('?');
  const help = page.getByRole('dialog', { name: '快捷鍵' });
  for (const label of ['圖縮小（÷1.1）', '圖放大（×1.1）', '整張放進框'])
    await expect(help.getByText(label, { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('臉部對齊的批次：同尺寸的圖都用這個位置、下載並到下一張、全部下載——每一張的臉一樣大、位置一致', async ({
  page,
}) => {
  const errors = await open(page);
  await faceMode(page);
  await choosePreset(page, '直式 3:4（768 × 1024）');
  const out = { width: 768, height: 1024 };
  const face1 = { x0: 150, y0: 60, x1: 250, y1: 200 };
  const face3 = { x0: 300, y0: 220, x1: 420, y1: 388 };
  const srcs = [
    await portrait(400, 800, face1),
    await portrait(400, 800, face1, [200, 60, 60]),
    await portrait(600, 1000, face3, [40, 160, 90]),
  ];
  await load(
    page,
    [file('一般.png', srcs[0]), file('受傷.png', srcs[1]), file('遠景.png', srcs[2])],
    '已載入 3 張。',
  );
  await markFace(page, out, { x: 200, y: face1.y0 }, { x: 200, y: face1.y1 });
  await btn(page, '同尺寸的圖都用這個位置').click();
  await expect(status(page)).toHaveText('已套用到 1 張同尺寸的圖。');
  /* 下載並到下一張（第 2 張已經套用） */
  const first = await downloadVia(page, () => btn(page, '下載並到下一張').click());
  expect(first.name).toBe('一般_crop.png');
  await expect(page.getByTestId('counter')).toHaveText('2／3');
  await expect(page.getByTestId('face-state')).toHaveText('已對齊');
  await page.keyboard.press('d');
  await expect(page.getByTestId('counter')).toHaveText('3／3');
  await expect(page.getByTestId('face-state')).toHaveText('還沒對齊（整張放進框）');
  await expect(btn(page, '下載並到下一張')).toBeDisabled();
  await markFace(page, out, { x: 360, y: face3.y0 }, { x: 360, y: face3.y1 });

  const names: string[] = [];
  const files: Buffer[] = [];
  page.on('download', async (d) => {
    const at = names.length;
    names.push(d.suggestedFilename());
    files[at] = readFileSync((await d.path())!);
  });
  await btn(page, '全部下載').click();
  await expect(status(page)).toHaveText('下載完成：共 3 張。');
  await expect.poll(() => files.filter(Boolean).length).toBe(3);
  expect(names).toEqual(['一般_crop.png', '受傷_crop.png', '遠景_crop.png']);
  /* 每一張都和參考做法（各自的位置）逐像素相同 */
  const sources = [srcs[0], srcs[1], srcs[2]];
  for (let i = 2; i >= 0; i--) {
    await expect(page.getByTestId('counter')).toHaveText(`${i + 1}／3`);
    const ref = reference(await pixelsOf(page, sources[i]), out, await viewOfLayer(page));
    expect(diffCount(pngPixels(files[i]), ref), names[i]).toBe(0);
    if (i) await page.keyboard.press('a');
  }
  /* 頭頂 10%（102.4）、下巴 42%（430.08）、橫向 50%（384）；點的位置差 1 螢幕 px 時輸出差 unit px */
  const box = (await layer(page).boundingBox())!;
  const tol = faceStageLayout(out).width / box.width + 1;
  const bounds = files.map((f) => skinBounds(pngPixels(f)));
  for (const b of bounds) {
    expect(Math.abs(b.y0 - 102.4)).toBeLessThanOrEqual(tol);
    expect(Math.abs(b.y1 - 430.08)).toBeLessThanOrEqual(tol);
    expect(Math.abs((b.x0 + b.x1) / 2 - 384)).toBeLessThanOrEqual(tol);
  }
  /* 差分（同尺寸、同位置）兩張的臉逐像素在同一個地方 */
  expect(bounds[1]).toEqual(bounds[0]);

  /* 還沒對齊的那張：全部下載時提醒 */
  await btn(page, '整張放進框').click();
  await btn(page, '全部下載').click();
  await expect(status(page)).toHaveText(
    '下載完成：共 3 張；其中 1 張還沒對齊，是整張放進框的樣子。',
  );
  expect(errors).toEqual([]);
});

test('切回依角色高度：預覽與下載和切換前相同', async ({ page }) => {
  const errors = await open(page);
  const bytes = await portrait(400, 800, { x0: 150, y0: 60, x1: 250, y1: 200 });
  await load(page, [file('A.png', bytes)], '已載入 1 張。');
  const before = await downloadCurrent(page);
  const canvasBefore = await page
    .getByTestId('preview-canvas')
    .evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await faceMode(page);
  await markFace(page, ICON, { x: 200, y: 60 }, { x: 200, y: 200 });
  await page.getByRole('radio', { name: '依角色高度' }).click();
  await expect(page.getByTestId('crop-frame')).toBeVisible();
  const after = await downloadCurrent(page);
  expect(after.name).toBe(before.name);
  expect(Buffer.compare(after.bytes, before.bytes)).toBe(0);
  const canvasAfter = await page
    .getByTestId('preview-canvas')
    .evaluate((c: HTMLCanvasElement) => c.toDataURL());
  expect(canvasAfter).toBe(canvasBefore);
  /* 再切回臉部對齊：這張的對齊還在 */
  await faceMode(page);
  await expect(page.getByTestId('face-state')).toHaveText('已對齊');
  expect(errors).toEqual([]);
});

test.describe('臉部對齊的版面', () => {
  async function prepare(page: Page) {
    await faceMode(page);
    await load(
      page,
      [
        file('A.png', await portrait(400, 800, { x0: 150, y0: 60, x1: 250, y1: 200 })),
        file(
          'B.png',
          await portrait(600, 1000, { x0: 300, y0: 220, x1: 420, y1: 388 }, [40, 160, 90]),
        ),
      ],
      '已載入 2 張。',
    );
    await markFace(page, ICON, { x: 200, y: 60 }, { x: 200, y: 200 });
    await page.mouse.move(0, 0);
  }

  test('視覺回歸：1280 寬', async ({ page }) => {
    const errors = await open(page);
    await prepare(page);
    await expect(page).toHaveScreenshot('ccfolia-cropper-face-1280.png', { fullPage: true });
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });

  test('視覺回歸：390 寬，沒有橫向捲動；320 寬也沒有', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await open(page);
    await prepare(page);
    await btn(page, '標出臉的位置').click();
    await expect(page.getByTestId('mark-prompt')).toBeVisible();
    await noHorizontalScroll(page);
    await expect(page).toHaveScreenshot('ccfolia-cropper-face-390.png', { fullPage: true });
    await page.setViewportSize({ width: 320, height: 700 });
    await noHorizontalScroll(page);
    /* 預覽旁的按鈕都在畫面寬度內 */
    for (const name of [
      '下載這張',
      '下載並到下一張',
      '全部下載',
      '取消標出',
      '整張放進框',
      '同尺寸的圖都用這個位置',
    ]) {
      const b = (await btn(page, name).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(320);
    }
    expect(errors).toEqual([]);
  });
});
