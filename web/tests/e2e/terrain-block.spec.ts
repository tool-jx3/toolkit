/**
 * 立體地形沙盤（F01～F14）。規格：docs/refactor/specs/terrain-block.md 第 6 節。
 * 畫面用軟體繪圖，所以比對的是文件的內容、匯出檔的結構與「有沒有變」，好不好看另外目視。
 */
import { expect, type Page, test } from '@playwright/test';
import { parseGlb } from '../../src/core/three/glbInfo';
import { decodePixels, parseApng, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'terrain-block';
test.describe.configure({ timeout: 90_000 });
test.use({ contextOptions: { reducedMotion: 'reduce' } });

interface Doc {
  form: string;
  seed: number;
  sea: number;
  liquid: string;
  outline: string;
  time: string;
  title: string;
  strokes: { brush: string; path: number[] }[];
  things: { id: string; kind: string; x: number; z: number; color: string }[];
  labels: { id: string; text: string; x: number; z: number }[];
  colors: Record<string, string>;
}
interface Hook {
  doc(): Doc;
  edit(fn: (d: Record<string, unknown>) => void): void;
  stage(): {
    map: boolean;
    counts(): { trees: number; rocks: number; houses: number };
    getLook(): { yaw: number; zoom: number };
  } | null;
}
declare global {
  interface Window {
    __terrain?: unknown;
  }
}
const doc = (page: Page): Promise<Doc> => page.evaluate(() => (window.__terrain as Hook).doc());
const counts = (page: Page) => page.evaluate(() => (window.__terrain as Hook).stage()!.counts());
const look = (page: Page) => page.evaluate(() => (window.__terrain as Hook).stage()!.getLook());
const canvas = (page: Page) => page.getByTestId('terrain-canvas');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const pickOne = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).click();

/** light：少一點樹，軟體繪圖時拖曳才不會太慢 */
async function open(page: Page, light = false): Promise<string[]> {
  const errors = await openTool(page, ID);
  await page.waitForFunction(() => (window.__terrain as Hook | undefined)?.stage());
  if (light) {
    await page.evaluate(() =>
      (window.__terrain as Hook).edit((d) => Object.assign(d, { plants: 5, clouds: 0 })),
    );
    await nextStep(page);
  }
  return errors;
}
/** 畫面上的一點（0～1） */
async function at(page: Page, u: number, v: number): Promise<[number, number]> {
  await canvas(page).scrollIntoViewIfNeeded();
  const b = (await canvas(page).boundingBox())!;
  return [b.x + b.width * u, b.y + b.height * v];
}
async function drag(
  page: Page,
  from: [number, number],
  to: [number, number],
  button: 'left' | 'right' = 'left',
) {
  await page.mouse.move(...(await at(page, ...from)));
  await page.mouse.down({ button });
  await page.mouse.move(...(await at(page, ...to)), { steps: 5 });
  await page.mouse.up({ button });
}
/** PNG → 寬、高、每一點的 RGBA */
function readPng(bytes: Uint8Array) {
  const chunks = parseChunks(bytes);
  const { width, height, colorType } = readIhdr(chunks);
  const data = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const rgba = decodePixels(new Uint8Array(data), width, height, colorType);
  return {
    width,
    height,
    at: (x: number, y: number) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)],
  };
}

/** 按匯出，等結果卡出來再下載 */
async function save(page: Page, name: string, timeout = 40_000) {
  const main = page.getByRole('main');
  await main.getByRole('button', { name, exact: true }).click();
  const link = main.getByRole('link', { name: '下載', exact: true });
  await expect(link).toBeVisible({ timeout });
  return bytesOf(await download(page, () => link.click()));
}

test('F01、F02 種類、換一個、水面、外形；復原', async ({ page }) => {
  const errors = await open(page);
  const first = await doc(page);
  await pickOne(page, '群島');
  expect((await doc(page)).form).toBe('isles');
  await nextStep(page);
  await page.getByRole('button', { name: '換一個' }).click();
  expect((await doc(page)).seed).not.toBe(first.seed);
  await nextStep(page);
  await pickOne(page, '岩漿');
  await nextStep(page);
  await pickOne(page, '浮空島');
  expect(await doc(page)).toMatchObject({ liquid: 'lava', outline: 'floating' });
  for (let i = 0; i < 4; i++) await page.keyboard.press('ControlOrMeta+z');
  expect(await doc(page)).toMatchObject({
    form: 'valley',
    seed: first.seed,
    liquid: 'water',
    outline: 'square',
  });
  expect(errors).toEqual([]);
});

test('F03 雕刻：拖一筆是一步、右鍵轉動不會畫到、Shift 相反、全部拿掉', async ({ page }) => {
  const errors = await open(page, true);
  await tab(page, '雕刻');
  const yaw = (await look(page)).yaw;
  await drag(page, [0.45, 0.5], [0.6, 0.55]);
  let d = await doc(page);
  expect(d.strokes).toHaveLength(1);
  expect(d.strokes[0].brush).toBe('up');
  expect(d.strokes[0].path.length).toBeGreaterThan(6);
  expect((await look(page)).yaw).toBeCloseTo(yaw, 3);
  await page.keyboard.down('Shift');
  await drag(page, [0.5, 0.6], [0.52, 0.62]);
  await page.keyboard.up('Shift');
  expect((await doc(page)).strokes[1].brush).toBe('down');
  await drag(page, [0.5, 0.5], [0.7, 0.5], 'right');
  await expect.poll(async () => Math.abs((await look(page)).yaw - yaw)).toBeGreaterThan(5);
  expect((await doc(page)).strokes).toHaveLength(2);
  await page.keyboard.press('ControlOrMeta+z');
  expect((await doc(page)).strokes).toHaveLength(1);
  /* 轉動停在哪裡每次不太一樣：先轉回來，才知道刷到的是地面 */
  await page.getByRole('button', { name: '回到原本的角度' }).click();
  await pickOne(page, '種樹');
  const before = (await counts(page)).trees;
  await drag(page, [0.7, 0.42], [0.78, 0.42]);
  await expect.poll(async () => (await counts(page)).trees).toBeGreaterThan(before);
  await page.getByRole('button', { name: '拿掉全部的雕刻' }).click();
  d = await doc(page);
  expect(d.strokes).toHaveLength(0);
  expect(errors).toEqual([]);
});

test('F04、F05 樹、石頭、村莊照設定出現', async ({ page }) => {
  const errors = await open(page);
  const start = await counts(page);
  expect(start.trees).toBeGreaterThan(100);
  expect(start.houses).toBeGreaterThan(5);
  const set = (patch: Record<string, unknown>) =>
    page.evaluate((v) => (window.__terrain as Hook).edit((d) => Object.assign(d, v)), patch);
  await set({ plants: 0, rocks: 0, town: 'none' });
  await expect.poll(() => counts(page)).toEqual({ trees: 0, rocks: 0, houses: 0 });
  await set({ plants: 90, rocks: 100, town: 'japan', people: 100 });
  await expect.poll(async () => (await counts(page)).trees).toBeGreaterThan(start.trees);
  const more = await counts(page);
  expect(more.rocks).toBeGreaterThan(start.rocks);
  expect(more.houses).toBeGreaterThan(start.houses);
  expect(errors).toEqual([]);
});

test('F06 地標：點一下放、拖著搬、換成別的、拿掉', async ({ page }) => {
  const errors = await open(page, true);
  await tab(page, '地標');
  await pickOne(page, '傳送門');
  await page.mouse.click(...(await at(page, 0.5, 0.72)));
  let d = await doc(page);
  expect(d.things).toMatchObject([{ kind: 'portal', color: '#6fc6ee' }]);
  const old = d.things[0];
  expect(old.x).toBeGreaterThan(0.5);
  await drag(page, [0.5, 0.71], [0.36, 0.6]);
  d = await doc(page);
  expect(d.things).toHaveLength(1);
  expect(Math.hypot(d.things[0].x - old.x, d.things[0].z - old.z)).toBeGreaterThan(0.08);
  await page.keyboard.press('ControlOrMeta+z');
  expect((await doc(page)).things[0]).toMatchObject({ x: old.x, z: old.z });
  await page.getByRole('button', { name: '在正中間放「傳送門」' }).click();
  expect((await doc(page)).things).toHaveLength(2);
  await page.getByRole('button', { name: '拿掉選取的' }).click();
  expect((await doc(page)).things).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('F07 地名：點一下插、改字', async ({ page }) => {
  const errors = await open(page, true);
  await tab(page, '地名');
  await page.mouse.click(...(await at(page, 0.5, 0.72)));
  await page.getByLabel('寫什麼').fill('霧隱村');
  expect((await doc(page)).labels).toMatchObject([{ text: '霧隱村' }]);
  expect(errors).toEqual([]);
});

test('F08、F09、F10 光線、天氣、配色、鏡頭', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '光線');
  await pickOne(page, '夜晚');
  await page.getByRole('button', { name: '深秋' }).click();
  expect(await doc(page)).toMatchObject({ time: 'night', colors: { tree: '#c8622a' } });
  const z = (await look(page)).zoom;
  await page.getByRole('button', { name: '拉近' }).click();
  expect((await look(page)).zoom).toBeGreaterThan(z);
  await canvas(page).focus();
  const { yaw } = await look(page);
  await page.keyboard.press('ArrowRight');
  expect((await look(page)).yaw).not.toBeCloseTo(yaw, 1);
  await page.getByRole('button', { name: '回到原本的角度' }).click();
  expect(await look(page)).toMatchObject({ yaw: 45, zoom: 1 });
  expect(errors).toEqual([]);
});

test('F11 圖片：大小照比例；沒有底色時四周透明', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  await pickOne(page, '16:9');
  await page.getByRole('switch', { name: '有底色' }).click();
  const png = readPng(await save(page, '匯出 PNG'));
  expect(png).toMatchObject({ width: 1600, height: 900 });
  expect(png.at(4, 4)[3]).toBe(0);
  expect(png.at(800, 500)[3]).toBe(255);
  expect(errors).toEqual([]);
});

test('F12 動畫：轉一圈的 APNG 影格數與循環', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() =>
    (window.__terrain as Hook).edit((d) => Object.assign(d, { seconds: 2, plants: 10 })),
  );
  await tab(page, '匯出');
  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: /APNG/ }).click();
  await page.getByRole('combobox', { name: /影格率|FPS/i }).click();
  await page.getByRole('option', { name: /^10\b/ }).click();
  const apng = parseApng(await save(page, '匯出 APNG', 80_000));
  expect(apng.frames.length).toBe(20);
  expect(errors).toEqual([]);
});

test('F13 俯視地圖：大小是格數 × 每格，格線在對的位置', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() =>
    (window.__terrain as Hook).edit((d) =>
      Object.assign(d, { mapCells: 10, mapCell: 50, mapGridColor: '#ff00ff', outline: 'circle' }),
    ),
  );
  await tab(page, '匯出');
  await pickOne(page, '俯視地圖');
  const shot = async () => {
    const png = readPng(await save(page, '匯出 PNG'));
    expect(png).toMatchObject({ width: 500, height: 500 });
    return png.at;
  };
  const pink = ([r, g, b]: number[]) => r - g > 60 && b - g > 60;
  const lined = await shot();
  /* 匯出完，預覽還是從正上方看 */
  expect(await page.evaluate(() => (window.__terrain as Hook).stage()!.map)).toBe(true);
  expect(pink(lined(250, 225))).toBe(true);
  expect(pink(lined(225, 225))).toBe(false);
  await page.getByRole('switch', { name: '畫格線' }).click();
  await expect(page.getByRole('main').getByRole('link', { name: '下載', exact: true })).toHaveCount(
    0,
  );
  const bare = await shot();
  expect(pink(bare(250, 225))).toBe(false);
  /* 圓形的外面是透明的，圓剛好碰到四邊 */
  expect(bare(6, 6)[3]).toBe(0);
  expect(bare(250, 8)[3]).toBe(255);
  expect(errors).toEqual([]);
});

test('F14 3D 檔：GLB 有地形與東西，STL 的邊長是設定的公釐', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  await pickOne(page, '3D 檔');
  const glb = parseGlb(new Uint8Array(await save(page, '匯出 GLB')));
  expect(glb.json.meshes?.length ?? 0).toBeGreaterThan(1);
  await pickOne(page, 'STL');
  const stl = await save(page, '匯出 STL');
  const n = stl.readUInt32LE(80);
  expect(stl.length).toBe(84 + n * 50);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++)
    for (let v = 0; v < 3; v++)
      for (let k = 0; k < 3; k++) {
        const f = stl.readFloatLE(84 + i * 50 + 12 + v * 12 + k * 4);
        min[k] = Math.min(min[k], f);
        max[k] = Math.max(max[k], f);
      }
  expect(max[0] - min[0]).toBeCloseTo(120, 1);
  expect(max[1] - min[1]).toBeCloseTo(120, 1);
  expect(min[2]).toBeCloseTo(0, 2);
  expect(max[2]).toBeGreaterThan(10);
  expect(errors).toEqual([]);
});

test('F15、F16 範本要確認才蓋掉；重新整理還在', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('button', { name: /火山島/ }).click();
  await expect.poll(async () => (await doc(page)).form).toBe('volcano');
  const { strokes } = await doc(page);
  expect(strokes.length).toBeGreaterThan(0);
  await page.getByRole('button', { name: /古地圖群島/ }).click();
  await expect.poll(async () => (await doc(page)).form).toBe('isles');
  await page.getByRole('button', { name: /火山島/ }).click();
  await expect.poll(async () => (await doc(page)).form).toBe('volcano');
  await page.evaluate(() => {
    const T = window.__terrain as Hook;
    T.edit((d) =>
      Object.assign(d, {
        labels: [{ id: 'a', text: '山頂', x: 0.5, z: 0.5, look: 'sign', color: '#ffffff' }],
      }),
    );
  });
  await page.getByRole('button', { name: /雪山要塞/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '取消' }).click();
  expect((await doc(page)).form).toBe('volcano');
  await expect(page.getByText(/已自動儲存/)).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => (window.__terrain as Hook | undefined)?.stage());
  expect(await doc(page)).toMatchObject({ form: 'volcano', title: '火山島', strokes });
  expect(errors).toEqual([]);
});

/* 3D 畫面每台機器畫出來不一樣，遮住，只比介面 */
visualTests(ID, async (page) => {
  await page.waitForFunction(() => (window.__terrain as Hook | undefined)?.stage());
  await page.addStyleTag({ content: '[data-testid=terrain-canvas]{opacity:0!important}' });
});
