/**
 * 方塊立體標題（F01～F21）。規格：docs/refactor/specs/block-title.md 第 6 節。
 * 不連外網：中文用本站附帶的字型切。好不好看另外目視，這裡看設定有沒有改到、畫面有沒有變、檔案對不對。
 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'block-title';
const CANVAS = 'title-canvas';
test.describe.configure({ timeout: 120_000 });

interface Layer {
  id: string;
  kind: string;
  text: string;
  place: string;
  join: boolean;
  hidden: boolean;
  tex: string;
  shape: string;
  icon: string;
  image: unknown;
  hue: number;
  depth: number;
  x: number;
  edits: Record<string, string[]>;
  finish: { kind: string }[];
}
interface Doc {
  name: string;
  layers: Layer[];
  cam: { yaw: number; pitch: number };
  aspect: string;
  seconds: number;
}
type Win = { __block: { now(): Doc; shown: { busy: boolean }; studio(): unknown } };
const doc = (page: Page) => page.evaluate(() => (window as unknown as Win).__block.now());
const layer = async (page: Page, i: number) => (await doc(page)).layers[i] as Layer;
const ready = (page: Page) =>
  page.waitForFunction(() => {
    const g = (window as unknown as Win).__block;
    const c = document.querySelector<HTMLElement>('[data-testid=title-canvas]');
    return g?.studio() && !g.shown.busy && Number(c?.dataset.drawn ?? 0) > 0;
  });
async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await ready(page);
  return errors;
}
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const chip = (page: Page, group: string, name: string) =>
  page.getByRole('group', { name: group, exact: true }).getByText(name, { exact: true }).click();
const pick = async (page: Page, field: string | RegExp, name: string | RegExp) => {
  await page.getByRole('combobox', { name: field, exact: true }).click();
  await page.getByRole('option', { name, exact: typeof name === 'string' }).click();
};
/** 做了某件事之後畫面真的變了 */
async function redraws(page: Page, act: () => Promise<unknown>) {
  const was = await canvasPrint(page, CANVAS);
  await act();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(was);
}
async function save(page: Page, format: string) {
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}
function pixels(bytes: Buffer) {
  const chunks = parseChunks(bytes);
  const h = readIhdr(chunks);
  const idat = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const px = decodePixels(new Uint8Array(idat), h.width, h.height, h.colorType);
  let solid = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] === 255) solid++;
  return { ...h, corner: px[3], solid: solid / (px.length / 4) };
}

test('範本、打字、排法、接在右邊、材質、光澤；復原', async ({ page }) => {
  const errors = await open(page);
  await redraws(page, () => page.getByRole('button', { name: /^黃金王國/ }).click());
  expect((await layer(page, 0)).text).toBe('KINGDOM');
  await nextStep(page);

  await tab(page, '字與圖案');
  await redraws(page, () => page.getByTestId('layer-text').fill('魔塔 X'));
  await ready(page);
  await button(page, '加一段字').click();
  let d = await doc(page);
  expect(d.layers).toHaveLength(4);
  expect(d.layers[3]).toMatchObject({ place: 'sub', text: '副標' });
  await page.getByTestId('layer-text').fill('END');
  await radio(page, '小字');
  expect((await layer(page, 3)).place).toBe('small');
  await button(page, '複製一份').click();
  expect((await doc(page)).layers).toHaveLength(5);
  await page.getByRole('switch', { name: '接在上一段的右邊' }).click();
  expect((await layer(page, 4)).join).toBe(true);
  await redraws(page, () => button(page, '先隱藏').click());
  expect((await layer(page, 4)).hidden).toBe(true);
  await button(page, '刪掉選取的').click();
  expect((await doc(page)).layers).toHaveLength(4);

  await tab(page, '材質');
  await page.getByRole('list', { name: '標題的每一段' }).getByText('魔塔 X').click();
  await chip(page, '材質的種類', '魔法');
  await redraws(page, () => radio(page, '岩漿'));
  expect((await layer(page, 0)).tex).toBe('lava');
  await button(page, '加一種').click();
  await radio(page, '積雪');
  d = await doc(page);
  expect(d.layers[0]?.finish.at(-1)?.kind).toBe('snow');
  await nextStep(page);
  await button(page, '每一段都用這個材質').click();
  expect((await doc(page)).layers.filter((l) => l.kind === 'text').map((l) => l.tex)).toEqual([
    'lava',
    'lava',
    'lava',
  ]);
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect.poll(async () => (await layer(page, 1)).tex).toBe('marble');
  expect(errors).toEqual([]);
});

test('改字形：加方塊、拿掉、加一欄、還原', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '字與圖案');
  await page.getByTestId('layer-text').fill('AB');
  await page.getByRole('button', { name: '改字形' }).click();
  const cells = page.getByTestId('glyph-cells');
  const box = await cells.boundingBox();
  const [w, h] = [(box?.width ?? 0) / 7, (box?.height ?? 0) / 10];
  /* A 中間的洞在第 4 欄第 3 列 */
  await redraws(page, () => cells.click({ position: { x: w * 3.5, y: h * 2.5 } }));
  expect((await layer(page, 0)).edits.A?.[2]).toBe('#######');
  await cells.click({ position: { x: w * 3.5, y: h * 2.5 } });
  expect((await layer(page, 0)).edits.A?.[2]).toBe('###.###');
  await button(page, '右邊加一欄').click();
  expect((await layer(page, 0)).edits.A?.[2]).toBe('###.###.');
  await button(page, '還原這個字').click();
  expect((await layer(page, 0)).edits).toEqual({});
  expect(errors).toEqual([]);
});

test('圖示、板子、自己的圖', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '字與圖案');
  await redraws(page, () => button(page, '加圖示').click());
  await chip(page, '圖示的種類', '怪物');
  await redraws(page, () => radio(page, '史萊姆'));
  expect(await layer(page, 3)).toMatchObject({ kind: 'shape', icon: 'slime' });
  await redraws(page, () => button(page, '加板子').click());
  await button(page, '加自己的圖').click();
  await redraws(page, async () => {
    const png = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = c.height = 40;
      const x = c.getContext('2d');
      if (x) {
        x.fillStyle = '#20c0ff';
        x.fillRect(8, 8, 24, 24);
      }
      return c.toDataURL('image/png').split(',')[1] ?? '';
    });
    await page
      .locator('input[type=file][accept*="image"]')
      .first()
      .setInputFiles({
        name: 'box.png',
        mimeType: 'image/png',
        buffer: Buffer.from(png, 'base64'),
      });
    await expect.poll(async () => !!(await layer(page, 5)).image).toBe(true);
  });
  expect(errors).toEqual([]);
});

test('預覽：點一下選取、拖曳轉鏡頭、Shift 拖曳搬位置、方向鍵、播放', async ({ page }) => {
  const errors = await open(page);
  const canvas = page.getByTestId(CANVAS);
  const box = await canvas.boundingBox();
  if (!box) throw new Error('沒有畫布');
  const at = (u: number, v: number) => [box.x + box.width * u, box.y + box.height * v] as const;
  /* 右下角是藍色的 RAID */
  await page.mouse.click(...at(0.9, 0.8));
  await expect(page.getByText('選取：RAID')).toBeVisible();
  expect((await doc(page)).cam.yaw).toBe(0);

  await page.mouse.move(...at(0.5, 0.4));
  await page.mouse.down();
  await page.mouse.move(...at(0.65, 0.4), { steps: 4 });
  await page.mouse.up();
  const yaw = (await doc(page)).cam.yaw;
  expect(yaw).toBeLessThan(-5);
  await redraws(page, () => canvas.press('ArrowRight'));
  expect((await doc(page)).cam.yaw).toBeGreaterThan(yaw);
  await page.getByRole('button', { name: '鏡頭回到經典仰視' }).click();
  expect((await doc(page)).cam.yaw).toBe(0);

  await page.keyboard.down('Shift');
  await page.mouse.move(...at(0.4, 0.35));
  await page.mouse.down();
  await page.mouse.move(...at(0.45, 0.35), { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  const d = await doc(page);
  expect(d.cam.yaw).toBe(0);
  expect(Math.max(...d.layers.map((l) => l.x))).toBeGreaterThan(5);

  await button(page, '播放動畫').click();
  await redraws(page, async () => undefined);
  await button(page, '停住').click();
  expect(errors).toEqual([]);
});

test('立體、鏡頭與畫面的設定都會改到畫面', async ({ page }) => {
  const errors = await open(page);
  const set = (label: string, v: number) =>
    page.getByRole('spinbutton', { name: label, exact: true }).first().fill(String(v));
  await tab(page, '立體與彎曲');
  for (const [name, v] of [
    ['多厚', 120],
    ['兩端往上拉長', 80],
    ['扇形', 40],
    ['圍成一圈', -40],
    ['高高低低', 60],
    ['歪斜', 10],
  ] as const)
    await redraws(page, () => set(name, v));
  await redraws(page, () => button(page, '不要彎').click());
  expect((await layer(page, 0)).depth).toBe(120);
  await tab(page, '鏡頭');
  await redraws(page, () => chip(page, '現成的角度', '從左邊看'));
  await redraws(page, () => set('外圈多粗', 12));
  await redraws(page, () => set('發光', 50));
  await redraws(page, () => set('影子', 60));
  await radio(page, '16:9');
  await expect
    .poll(() =>
      page.getByTestId(CANVAS).evaluate((e) => {
        const r = e.getBoundingClientRect();
        return Math.round((r.width / r.height) * 10) / 10;
      }),
    )
    .toBe(1.8);
  expect(errors).toEqual([]);
});

test('匯出：透明 PNG、JPEG、SVG、分層、3D 模型、GIF', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  const png = await save(page, 'PNG');
  expect(png.name).toBe('地城遠征.png');
  const a = pixels(png.bytes);
  expect(a.width).toBe(2048);
  expect(a.corner).toBe(0);
  expect(a.solid).toBeGreaterThan(0.3);
  expect(a.solid).toBeLessThan(0.95);

  await page.getByLabel('檔名').fill('第一話');
  const format = (name: string) => pick(page, /格式/, name);
  await format('JPEG');
  const jpg = await save(page, 'JPEG');
  expect(jpg.name).toBe('第一話.jpg');
  await format('SVG');
  const svg = (await save(page, 'SVG')).bytes.toString('utf8');
  expect(svg).toMatch(/^<svg [^>]+viewBox="0 0 2000 \d+"/);
  expect(svg).not.toMatch(/<text|<image|NaN/);
  await format('分層 PNG');
  const zip = unzipSync(new Uint8Array((await save(page, '分層 PNG')).bytes));
  expect(Object.keys(zip)).toEqual(['1-地城遠征.png', '2-DUNGEON.png', '3-RAID.png', '全部.png']);
  const sizes = Object.values(zip).map((v) => readIhdr(parseChunks(Buffer.from(v))).width);
  expect(new Set(sizes)).toEqual(new Set([2048]));
  await format('3D 模型');
  const glb = await save(page, '3D 模型');
  expect(glb.bytes.subarray(0, 4).toString()).toBe('glTF');

  await tab(page, '匯出');
  await page.getByRole('spinbutton', { name: '動畫幾秒' }).fill('1');
  await pick(page, '動畫怎麼動', '左右擺');
  await format('GIF');
  const gif = await save(page, 'GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  let frames = 0;
  for (let i = 0; i < gif.bytes.length - 3; i++)
    if (gif.bytes[i] === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4) frames++;
  expect(frames).toBeGreaterThan(15);
  expect(errors).toEqual([]);
});

visualTests(ID, ready);
