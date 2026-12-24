/**
 * 玻璃光影（F01～F19）。規格：docs/refactor/specs/glass-light.md 第 6 節。
 * 用軟體繪圖跑，第一張畫面要等著色器編譯；好不好看另外目視，這裡看設定有沒有改到、畫面有沒有變、檔案對不對。
 */
import { expect, type Page, test } from '@playwright/test';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'glass-light';
test.describe.configure({ timeout: 240_000 });
test.use({ actionTimeout: 30_000 });

interface Prop {
  id: string;
  name: string;
  shape: string;
  x: number;
  z: number;
  fill: number;
  glass: { color: string; bend: number };
  drink: { top: string };
  extras: { kind: string }[];
  label: { style: string; title: string; ink: string; image: unknown };
}
interface Doc {
  title: string;
  props: Prop[];
  table: { kind: string };
  sun: { kind: string };
  studio: { kind: string };
  cam: { yaw: number; dist: number };
  aspect: string;
  move: string;
  seconds: number;
  quality: number;
}
interface Hook {
  now(): Doc;
  edit(f: (d: Doc) => void): void;
  view(): { prop: string; play: boolean };
  studio(): {
    engine: {
      samples: number;
      touch(x: number, y: number, cam: unknown): { prop: number };
    };
  } | null;
  cam(): unknown;
  lease: { busy: boolean };
  release(): void;
}
type Win = { __glass: Hook };
const doc = (page: Page) => page.evaluate(() => (window as unknown as Win).__glass.now());
const edit = (page: Page, patch: Partial<Doc>) =>
  page.evaluate(
    (v) => (window as unknown as Win).__glass.edit((d) => void Object.assign(d, v)),
    patch,
  );
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const sample = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
const pick = async (page: Page, field: string, name: string) => {
  await page.getByRole('combobox', { name: field, exact: true }).click();
  await page.getByRole('option', { name, exact: true }).click();
};
/** 等這個場景畫出 n 張 */
const drawn = (page: Page, n = 1) =>
  page.waitForFunction(
    (v) => ((window as unknown as Win).__glass?.studio()?.engine.samples ?? 0) >= v,
    n,
    { timeout: 120_000 },
  );
/** 先不要畫：沒有顯示卡時一直在畫，按鈕會很慢。設定照樣會改，resume 之後才畫 */
const pause = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as Win).__glass.lease.busy = true;
  });
const resume = (page: Page) => page.evaluate(() => (window as unknown as Win).__glass.release());
async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await drawn(page);
  return errors;
}
async function save(page: Page, format: string) {
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 150_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('範本、換形狀與材質、飲料、放東西、標籤、場景；復原', async ({ page }) => {
  const errors = await open(page);
  await pause(page);
  await sample(page, '酒館的吧台');
  await expect.poll(async () => (await doc(page)).title).toBe('酒館的吧台');
  await nextStep(page);

  await tab(page, '杯瓶');
  await button(page, '加一個杯瓶').click();
  let d = await doc(page);
  expect(d.props).toHaveLength(5);
  await page.getByRole('group', { name: '形狀的種類' }).getByText('藥水瓶').click();
  await radio(page, '愛心瓶');
  await page.getByRole('group', { name: '玻璃的材質的種類' }).getByText('有顏色').click();
  await radio(page, '鈷藍');
  d = await doc(page);
  expect(d.props[4]).toMatchObject({ shape: 'heart', name: '愛心瓶' });
  const cobalt = d.props[4]?.glass.color;
  expect(cobalt).not.toBe('#f8fbfa');

  await tab(page, '內容物');
  await page.getByRole('group', { name: '飲料的種類' }).getByText('藥水').click();
  await radio(page, '戀愛藥水');
  await button(page, '放東西進去').click();
  await page.getByRole('group', { name: '放什麼的種類' }).getByText('線索與怪東西').click();
  await radio(page, '鑰匙');
  d = await doc(page);
  expect(d.props[4]?.fill).toBeGreaterThan(0);
  expect(d.props[4]?.extras.map((e) => e.kind)).toEqual(['key']);

  await tab(page, '標籤');
  await pick(page, '版型', '緞帶');
  await page.getByTestId('label-title').fill('別喝');
  await radio(page, '燙金');
  expect((await doc(page)).props[4]?.label).toMatchObject({
    style: 'ribbon',
    title: '別喝',
    ink: 'gold',
  });

  await tab(page, '場景');
  await pick(page, '哪一種光', '月光');
  await radio(page, '冰面');
  await radio(page, '森林');
  d = await doc(page);
  expect([d.sun.kind, d.table.kind, d.studio.kind]).toEqual(['moon', 'frost', 'forest']);
  await nextStep(page);
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect.poll(async () => (await doc(page)).studio.kind).not.toBe('forest');
  await resume(page);
  await drawn(page);
  expect(errors).toEqual([]);
});

test('畫面上點選、拖曳搬位置、轉、縮放、鍵盤；讓飲料流動', async ({ page }) => {
  const errors = await open(page);
  /* 找到第三個（紅酒杯）在畫面上的哪裡 */
  const at = await page.evaluate(() => {
    const g = (window as unknown as Win).__glass;
    const e = g.studio()?.engine;
    const r = document.querySelector('[data-testid=glass-canvas]')?.getBoundingClientRect();
    if (!e || !r) return null;
    const hits: [number, number][] = [];
    for (let y = 0.1; y < 0.95; y += 0.05)
      for (let x = 0.1; x < 0.95; x += 0.02)
        if (e.touch(x, y, g.cam()).prop === 2) hits.push([x, y]);
    const m = hits[Math.floor(hits.length / 2)];
    return m ? { x: r.left + m[0] * r.width, y: r.top + m[1] * r.height } : null;
  });
  expect(at).not.toBeNull();
  const [x, y] = [at?.x ?? 0, at?.y ?? 0];
  const was = (await doc(page)).props[2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 10, { steps: 4 });
  await page.mouse.up();
  let d = await doc(page);
  expect(await page.evaluate(() => (window as unknown as Win).__glass.view().prop)).toBe(was?.id);
  expect(d.props[2]?.x).toBeGreaterThan((was?.x ?? 0) + 0.5);

  const canvas = page.getByTestId('glass-canvas');
  const box = await canvas.boundingBox();
  const yaw = d.cam.yaw;
  await page.mouse.move((box?.x ?? 0) + 20, (box?.y ?? 0) + 20);
  await page.mouse.down();
  await page.mouse.move((box?.x ?? 0) + 120, (box?.y ?? 0) + 30, { steps: 4 });
  await page.mouse.up();
  d = await doc(page);
  expect(d.cam.yaw).not.toBe(yaw);
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await doc(page)).cam.dist).toBeLessThan(d.cam.dist);
  const now = (await doc(page)).cam.yaw;
  await canvas.press('ArrowRight');
  expect((await doc(page)).cam.yaw).not.toBe(now);
  await button(page, '全部放進畫面').click();

  await button(page, '讓飲料流動').click();
  await drawn(page);
  const still = await canvasPrint(page, 'glass-canvas');
  await expect.poll(() => canvasPrint(page, 'glass-canvas'), { timeout: 60_000 }).not.toBe(still);
  await button(page, '停住').click();
  expect(errors).toEqual([]);
});

test('匯出：只有杯瓶、連影子的透明 PNG、GIF', async ({ page }) => {
  const errors = await open(page);
  await sample(page, '一瓶治療藥水');
  await edit(page, { quality: 6 });
  await page.evaluate(() =>
    (window as unknown as Win).__glass.edit((d) => {
      d.table = { ...d.table, kind: 'stone' };
    }),
  );
  await tab(page, '匯出');
  await page.getByRole('combobox', { name: '尺寸', exact: true }).click();
  await page.getByRole('option', { name: /^50%/ }).click();
  const pixels = (bytes: Buffer) => {
    const chunks = parseChunks(bytes);
    const h = readIhdr(chunks);
    const idat = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
    const px = decodePixels(new Uint8Array(idat), h.width, h.height, h.colorType);
    let some = 0;
    let clear = 0;
    for (let i = 3; i < px.length; i += 4 * 7) {
      if (px[i] === 0) clear++;
      else if ((px[i] ?? 0) < 250) some++;
    }
    const n = px.length / 28;
    const mid = (Math.floor(h.height / 2) * h.width + h.width / 2) * 4 + 3;
    return { width: h.width, clear: clear / n, some: some / n, mid: px[mid] };
  };
  await radio(page, '只有杯瓶');
  const cup = await save(page, 'PNG');
  expect(cup.name).toBe('一瓶治療藥水.png');
  const a = pixels(cup.bytes);
  expect(a.clear).toBeGreaterThan(0.4);
  expect(a.mid).toBeGreaterThan(150);

  await radio(page, '連影子和光紋');
  const b = pixels((await save(page, 'PNG')).bytes);
  expect(b.some).toBeGreaterThan(a.some + 0.02);

  await edit(page, { seconds: 2, quality: 5 });
  await page.getByRole('combobox', { name: /格式/ }).click();
  await page.getByRole('option', { name: 'GIF' }).click();
  await pick(page, '怎麼動', '鏡頭繞一圈');
  const gif = await save(page, 'GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  let frames = 0;
  for (let i = 0; i < gif.bytes.length - 3; i++)
    if (gif.bytes[i] === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4) frames++;
  expect(frames).toBeGreaterThan(8);
  expect(errors).toEqual([]);
});

/* 畫面每次的雜點不同，蓋掉；畫得對不對用 thumbs 與目視 */
visualTests(ID, async (page) => {
  await drawn(page);
  await pause(page);
  await page.addStyleTag({ content: '[data-testid=glass-canvas]{visibility:hidden}' });
});
