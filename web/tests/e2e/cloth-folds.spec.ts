/**
 * 布料皺褶參考（F01～F17）。規格：docs/refactor/specs/cloth-folds.md 第 6 節。
 * 用軟體繪圖跑，布靜下來要幾秒；好不好看另外目視，這裡看布在哪裡、有沒有動、檔案對不對。
 */
import { expect, type Page, test } from '@playwright/test';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'cloth-folds';
test.describe.configure({ timeout: 90_000 });

interface Hook {
  doc(): {
    mode: string;
    wear: Record<string, { garment: string; fabric: string }>;
    scene: { id: string };
    motion: string;
    body: boolean;
    wind: { power: number };
  };
  edit(fn: (d: Record<string, unknown>) => void): void;
  outfit(id: string): void;
  pose(id: string): void;
  scene(id: string): void;
  settled(ms?: number): Promise<void>;
  phase(): string;
  ready(): boolean;
  stage(): {
    shown: { x: Float32Array } | null;
    getLook(): { yaw: number; pitch: number };
    toScreen(p: unknown, w: number, h: number): [number, number] | null;
    toStage(p: readonly number[]): unknown;
    held: { to: readonly number[] }[];
  };
}
declare global {
  interface Window {
    __cloth?: unknown;
  }
}
type Arg = string | number | null;
/** 在頁面裡用工具的測試入口 */
const on = <R>(page: Page, fn: (c: Hook, a: Arg) => R | Promise<R>, a: Arg = null): Promise<R> =>
  page.evaluate(
    ([src, v]) =>
      (new Function(`return (${src})`)() as (c: unknown, a: unknown) => unknown)(window.__cloth, v),
    [fn.toString(), a] as const,
  ) as Promise<R>;
const doc = (page: Page) => on(page, (c) => c.doc());
const settled = (page: Page) => on(page, (c) => c.settled(40_000));
/** 布的位置（取樣），比有沒有動用的 */
const cloth = (page: Page) =>
  on(page, (c) => Array.from(c.stage().shown!.x.filter((_, i) => i % 97 < 3)));
const apart = (a: number[], b: number[]) =>
  Math.max(...a.map((v, i) => Math.abs(v - (b[i] ?? Number.NaN))));
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const chip = (page: Page, set: string, name: string) =>
  page.getByRole('group', { name: set, exact: true }).getByRole('button', { name, exact: true });

async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await page.waitForFunction(() => (window.__cloth as Hook | undefined)?.ready());
  return errors;
}
async function save(page: Page, name: string): Promise<{ name: string; bytes: Buffer }> {
  await button(page, name).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('穿衣服：整套、自己搭、換布料、換姿勢', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('button', { name: /和服/ }).first().click();
  await expect.poll(async () => (await doc(page)).wear.top!.garment).toBe('kimono');
  await settled(page);
  await expect(page.getByTestId('cloth-status')).toHaveAttribute('data-phase', 'still');
  const kimono = await on(page, (c) => c.stage().shown!.x.length);

  await radio(page, '上身');
  await radio(page, 'T 恤');
  await radio(page, '下身');
  await radio(page, '百褶裙');
  let d = await doc(page);
  expect([d.wear.top!.garment, d.wear.bottom!.garment]).toEqual(['tee', 'pleats']);
  await settled(page);
  expect(await on(page, (c) => c.stage().shown!.x.length)).not.toBe(kimono);

  await page.getByRole('combobox', { name: '布料' }).click();
  await page.getByRole('option', { name: /丹寧/ }).click();
  d = await doc(page);
  expect(d.wear.bottom!.fabric).toBe('denim');

  await settled(page);
  const before = await cloth(page);
  await tab(page, '姿勢');
  await radio(page, '坐與蹲');
  await page.getByRole('searchbox', { name: '找姿勢' }).fill('椅子');
  await page
    .getByRole('button', { name: /坐在椅子上/ })
    .first()
    .click();
  await settled(page);
  expect(apart(before, await cloth(page))).toBeGreaterThan(15);
  expect(errors).toEqual([]);
});

test('練習、風、動作、暫停與走一格', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '練習');
  await radio(page, '管狀褶');
  expect(await doc(page)).toMatchObject({ mode: 'scene', scene: { id: 'pipe' } });
  await settled(page);
  const calm = await cloth(page);

  await tab(page, '風和動作');
  await page.getByRole('slider', { name: '風有多強' }).press('End');
  await expect
    .poll(async () => apart(calm, await cloth(page)), { timeout: 20_000 })
    .toBeGreaterThan(5);
  await button(page, '暫停').first().click();
  await page.waitForTimeout(400);
  const held = await cloth(page);
  await page.waitForTimeout(400);
  expect(apart(held, await cloth(page))).toBe(0);
  await button(page, '往前一格').click();
  await expect.poll(async () => apart(held, await cloth(page))).toBeGreaterThan(0);

  await on(page, (c) => {
    c.outfit('school');
  });
  await settled(page);
  await radio(page, '走路');
  const a = await cloth(page);
  await expect
    .poll(async () => apart(a, await cloth(page)), { timeout: 20_000 })
    .toBeGreaterThan(3);
  await button(page, '重新穿一次').first().click();
  expect((await doc(page)).motion).toBe('walk');
  expect(errors).toEqual([]);
});

test('用手拉布：拉得過去、釘住、全部放開', async ({ page }) => {
  const errors = await open(page);
  await on(page, (c) => {
    c.outfit('dress');
    c.pose('natural');
  });
  await settled(page);
  /* 裙子最前面的一點在畫面的哪裡 */
  const at = await on(page, (c) => {
    const s = c.stage();
    const x = s.shown!.x;
    const canvas = document.querySelector('[data-testid=cloth-canvas]') as HTMLCanvasElement;
    const r = canvas.getBoundingClientRect();
    let best = 0;
    for (let i = 0; i < x.length; i += 3)
      if (x[i + 1]! > 78 && x[i + 1]! < 84 && (!best || x[i + 2]! > x[best + 2]!)) best = i;
    const p = s.toScreen(s.toStage([x[best]!, x[best + 1]!, x[best + 2]!]), r.width, r.height)!;
    return { x: r.left + p[0], y: r.top + p[1], i: best };
  });
  const height = () => on(page, (c, i) => c.stage().shown!.x[(i as number) + 1]!, at.i);
  const before = await height();
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + 20, at.y - 60, { steps: 8 });
  await expect.poll(height, { timeout: 20_000 }).toBeGreaterThan(before + 8);
  await page.mouse.up();
  expect(await on(page, (c) => c.stage().held.length)).toBe(1);
  await page.getByRole('button', { name: /放掉釘住的/ }).click();
  await expect.poll(() => on(page, (c) => c.stage().held.length)).toBe(0);
  await expect.poll(height, { timeout: 20_000 }).toBeLessThan(before + 6);
  expect(errors).toEqual([]);
});

test('六種看法、角度、藏起人偶', async ({ page }) => {
  const errors = await open(page);
  await settled(page);
  const canvas = page.getByTestId('cloth-canvas');
  const seen = new Set<string>();
  for (const name of ['立體', '明暗分階', '線稿', '法線圖', '深度圖', '拉扯圖']) {
    await chip(page, '看哪一種圖', name).click();
    await page.waitForTimeout(250);
    seen.add((await canvas.screenshot()).toString('base64'));
  }
  expect(seen.size).toBe(6);
  await chip(page, '看哪一種圖', '立體').click();
  await chip(page, '角度', '背面').click();
  await expect
    .poll(async () => Math.abs((await on(page, (c) => c.stage().getLook())).yaw))
    .toBeGreaterThan(170);
  await page.waitForTimeout(250);
  const body = (await canvas.screenshot()).toString('base64');
  await tab(page, '畫面');
  await page.getByRole('switch', { name: '看得到人偶' }).click();
  await page.waitForTimeout(250);
  expect((await canvas.screenshot()).toString('base64')).not.toBe(body);
  expect(errors).toEqual([]);
});

test('匯出：透明的圖、排成一張、GLB、提示詞', async ({ page }) => {
  const errors = await open(page);
  await settled(page);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '有底色' }).click();
  const one = await save(page, '匯出 PNG');
  expect(one.name).toBe('布料皺褶.png');
  const chunks = parseChunks(one.bytes);
  const head = readIhdr(chunks);
  expect([head.width, head.height]).toEqual([1152, 1536]);
  const idat = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const px = decodePixels(new Uint8Array(idat), head.width, head.height, head.colorType);
  const alpha = (u: number, v: number) =>
    px[(Math.floor(v * head.height) * head.width + Math.floor(u * head.width)) * 4 + 3];
  expect(alpha(0.02, 0.02)).toBe(0);
  expect(alpha(0.5, 0.45)).toBe(255);

  await chip(page, '哪幾種圖', '線稿').click();
  await chip(page, '哪幾個角度', '背面').click();
  await expect(page.getByText('4 格排成一張。')).toBeVisible();
  const many = readIhdr(parseChunks((await save(page, '匯出 PNG')).bytes));
  expect(many.width).toBeGreaterThan(head.width);

  await radio(page, '3D 檔');
  const glb = await save(page, '匯出 GLB');
  expect(glb.bytes.subarray(0, 4).toString()).toBe('glTF');
  const json = JSON.parse(
    glb.bytes.subarray(20, 20 + glb.bytes.readUInt32LE(12)).toString('utf8'),
  ) as { meshes: unknown[] };
  expect(json.meshes.length).toBeGreaterThan(5);

  await radio(page, '提示詞');
  await expect(page.getByRole('textbox', { name: /提示詞/ }).last()).toHaveValue(/襯衫/);
  expect(errors).toEqual([]);
});

test('會動的圖：GIF 有好幾格 @serial', async ({ page }) => {
  const errors = await open(page);
  await on(page, (c) => {
    c.scene('flag');
  });
  await page.waitForTimeout(1500);
  await tab(page, '匯出');
  await radio(page, '會動的圖');
  await page.getByRole('radio', { name: 'GIF', exact: true }).click();
  const gif = await save(page, '匯出 GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  let frames = 0;
  for (let i = 0; i < gif.bytes.length - 3; i++)
    if (gif.bytes[i] === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4) frames++;
  expect(frames).toBeGreaterThan(8);
  expect(errors).toEqual([]);
});

test('從人物姿勢參考把姿勢送過來', async ({ page, context }) => {
  await openTool(page, 'pose-doll');
  await page.getByRole('tab', { name: '匯出', exact: true }).click();
  await page.getByRole('radio', { name: '提示詞' }).click();
  const [next] = await Promise.all([
    context.waitForEvent('page'),
    page.getByTestId('pose-to-cloth').click(),
  ]);
  await next.waitForFunction(() => (window.__cloth as Hook | undefined)?.ready());
  await expect(next.getByText('收到姿勢了').first()).toBeVisible({ timeout: 20_000 });
  expect((await doc(next)).mode).toBe('figure');
});

visualTests(ID, async (page) => {
  await page.waitForFunction(() => (window.__cloth as Hook | undefined)?.ready());
  await settled(page);
  await page.waitForTimeout(400);
});
