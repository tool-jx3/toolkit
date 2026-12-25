/**
 * 頭髮模型轉髮絲（F01～F14）。規格：docs/refactor/specs/hair-strands.md 第 6 節。
 * 好不好看另外目視，這裡看有沒有長出來、設定有沒有作用、檔案對不對。
 */
import { expect, type Page, test } from '@playwright/test';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'hair-strands';
test.describe.configure({ timeout: 120_000 });

interface Hook {
  doc(): { sample: string; kind: string; count: number; file: { id: string } | null };
  edit(run: (d: Record<string, unknown>) => void): void;
  status(): { phase: string };
  hair(): { key: string; strands: { n: number } } | null;
  fibers(): { hair: unknown; fibers: { n: number } } | null;
}
declare global {
  interface Window {
    __hair?: unknown;
  }
}
/** 長好了，而且是現在這個模型 */
const ready = (page: Page) =>
  page.waitForFunction(
    () => {
      const h = window.__hair as Hook | undefined;
      const hair = h?.hair();
      if (!h || !hair || h.status().phase !== 'ready' || h.fibers()?.hair !== hair) return false;
      const d = h.doc();
      const key = JSON.parse(hair.key);
      return key[0] === (d.file?.id ?? d.sample) && key[3].count === d.count;
    },
    null,
    { timeout: 60_000 },
  );
const count = (page: Page) => page.evaluate(() => (window.__hair as Hook).fibers()?.fibers.n ?? 0);
/** 根數調少、不要晃：沒有顯示卡的機器才跑得快 */
async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await page.waitForFunction(() => !!window.__hair);
  await page.evaluate(() =>
    (window.__hair as Hook).edit((d) =>
      Object.assign(d, { count: 1000, children: 1, motion: 'still', long: 400 }),
    ),
  );
  await ready(page);
  return errors;
}
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const chip = (page: Page, set: string, name: string) =>
  page.getByRole('group', { name: set, exact: true }).getByRole('button', { name, exact: true });
const shot = async (page: Page) => {
  await page.waitForTimeout(400);
  return (await page.getByTestId('hair-canvas').screenshot()).toString('base64');
};
async function save(page: Page, name: string): Promise<{ name: string; bytes: Buffer }> {
  await page.getByRole('button', { name, exact: true }).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const label = (await link.getAttribute('download')) ?? '';
  return { name: label, bytes: await bytesOf(await download(page, () => link.click())) };
}

test('換內建的頭髮、造型、髮色，復原', async ({ page }) => {
  const errors = await open(page);
  expect(await count(page)).toBe(1000);
  const first = await shot(page);
  await page.getByRole('button', { name: /公主切/ }).click();
  await ready(page);
  const second = await shot(page);
  expect(second).not.toBe(first);

  await tab(page, '造型');
  await page.getByRole('button', { name: '捲捲', exact: true }).click();
  await page.waitForTimeout(500);
  const curly = await shot(page);
  expect(curly).not.toBe(second);

  await tab(page, '顏色');
  await chip(page, '現成的髮色', '櫻花粉').click();
  expect(await shot(page)).not.toBe(curly);
  await expect(page.getByRole('textbox', { name: '髮根' })).toHaveValue('#a85a78');

  await page.getByRole('button', { name: /^復原/ }).click();
  await expect(chip(page, '現成的髮色', '模型原本的')).toHaveAttribute('aria-pressed', 'true');

  /* 鬍子：換成鬍子的設定 */
  await tab(page, '模型');
  await page.getByRole('button', { name: /海象鬍/ }).click();
  await ready(page);
  expect(await page.evaluate(() => (window.__hair as Hook).doc().kind)).toBe('beard');
  await expect(page.getByRole('slider', { name: '鬍子一根多長' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('預覽：對照、原本的模型、髮流、髮片、角度', async ({ page }) => {
  const errors = await open(page);
  const seen = new Set([await shot(page)]);
  for (const name of ['對照', '原本的模型', '髮流']) {
    await chip(page, '看哪一種', name).click();
    seen.add(await shot(page));
  }
  await expect(page.getByTestId('hair-canvas')).toBeVisible();
  await chip(page, '看哪一種', '髮片').click();
  await expect(page.getByText(/髮片 \d+ 束/)).toBeVisible({ timeout: 30_000 });
  seen.add(await shot(page));
  await chip(page, '看哪一種', '髮絲').click();
  await chip(page, '角度', '背面').click();
  seen.add(await shot(page));
  expect(seen.size).toBe(6);
  expect(errors).toEqual([]);
});

test('放自己的模型：分塊、沒有顏色、換一塊、讀不懂', async ({ page }) => {
  const errors = await open(page);
  /* 一頂帽子形狀的頭髮，和旁邊的一塊板子 */
  const v: string[] = [];
  const f: string[] = [];
  const [U, V] = [24, 12];
  for (let j = 0; j <= V; j++)
    for (let i = 0; i < U; i++) {
      const [a, b] = [(i / U) * Math.PI * 2, (j / V) * 1.9];
      v.push(
        `v ${Math.sin(b) * Math.sin(a)} ${Math.cos(b) * 1.1 - Math.max(0, b - 1.5)} ${Math.sin(b) * Math.cos(a)}`,
      );
    }
  for (let j = 0; j < V; j++)
    for (let i = 0; i < U; i++) {
      const at = (x: number, y: number) => y * U + (x % U) + 1;
      f.push(`f ${at(i, j)} ${at(i, j + 1)} ${at(i + 1, j + 1)} ${at(i + 1, j)}`);
    }
  const n = v.length;
  const board = [0, 1, 2, 3].map(
    (k) => `f ${n + 1 + k * 2} ${n + 2 + k * 2} ${n + 4 + k * 2} ${n + 3 + k * 2}`,
  );
  const more = Array.from({ length: 10 }, (_, k) => `v ${k % 2} ${-3 - (k >> 1)} 0`);
  const obj = ['o Hair', ...v, ...f, 'o Board', ...more, ...board].join('\n');
  const input = page.locator('input[type=file]').first();
  await input.setInputFiles({ name: '帽子.obj', mimeType: 'text/plain', buffer: Buffer.from(obj) });
  await page.waitForFunction(() => !!(window.__hair as Hook).doc().file);
  await ready(page);
  await expect(page.getByRole('combobox', { name: 'Hair是什麼' })).toContainText('頭髮');
  await expect(page.getByRole('combobox', { name: 'Board是什麼' })).toContainText('不用');
  await tab(page, '顏色');
  await expect(page.getByText('這個模型沒有顏色，用下面選的。')).toBeVisible();

  await tab(page, '模型');
  await page.getByRole('combobox', { name: 'Hair是什麼' }).click();
  await page.getByRole('option', { name: '不用', exact: true }).click();
  await expect(page.getByText('還沒有選哪一塊是頭髮。')).toBeVisible();

  await input.setInputFiles({ name: 'x.glb', mimeType: '', buffer: Buffer.from('hello') });
  await expect(page.getByText(/讀不懂這個檔案/)).toBeVisible();
  await page.getByRole('button', { name: '改用內建的' }).click();
  await ready(page);
  await expect(page.getByText(/讀不懂這個檔案/)).toBeHidden();
  expect(errors).toEqual([]);
});

test('存圖：透明、只留頭髮 @serial', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '透明背景' }).click();
  await page.getByRole('textbox', { name: '檔名' }).fill('小夜的頭髮');
  const whole = await save(page, '匯出 PNG');
  expect(whole.name).toBe('小夜的頭髮.png');
  expect(readIhdr(parseChunks(whole.bytes))).toMatchObject({ width: 300, height: 400 });
  const cover = (b: Buffer) => {
    const chunks = parseChunks(b);
    const { width, height, colorType } = readIhdr(chunks);
    const data = chunks.filter((c) => c.type === 'IDAT').flatMap((c) => [...c.data]);
    const px = decodePixels(new Uint8Array(data), width, height, colorType);
    let n = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i]! > 128) n++;
    return n;
  };
  await tab(page, '顏色');
  await radio(page, '只擋住後面');
  await tab(page, '匯出');
  const hair = await save(page, '匯出 PNG');
  expect(cover(hair.bytes)).toBeGreaterThan(300);
  expect(cover(hair.bytes)).toBeLessThan(cover(whole.bytes) * 0.8);
  expect(errors).toEqual([]);
});

test('髮絲檔與髮片 @serial', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  await radio(page, '髮絲檔');
  const all = await save(page, '匯出 ABC');
  expect(all.name).toMatch(/\.abc$/);
  expect(all.bytes.subarray(0, 5).toString()).toBe('Ogawa');
  await radio(page, '只要引導線');
  const lines = await save(page, '匯出 ABC');
  expect(lines.bytes.length).toBeLessThan(all.bytes.length / 2);

  await radio(page, '髮片');
  const glb = (await save(page, '匯出 GLB')).bytes;
  expect(glb.subarray(0, 4).toString()).toBe('glTF');
  expect(glb.readUInt32LE(8)).toBe(glb.length);
  const j = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
  expect(j.images.length).toBe(1);
  expect(j.materials.some((m: { alphaMode?: string }) => m.alphaMode === 'MASK')).toBe(true);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await page.waitForFunction(() => !!window.__hair);
  await page.evaluate(() =>
    (window.__hair as Hook).edit((d) =>
      Object.assign(d, { motion: 'still', count: 1000, children: 1 }),
    ),
  );
  await ready(page);
  await page.waitForTimeout(500);
});
