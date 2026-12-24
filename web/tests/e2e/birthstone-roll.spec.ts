/**
 * 誕生石登場（F01～F16）。規格：docs/refactor/specs/birthstone-roll.md 第 6 節。
 * 用軟體繪圖跑；好不好看另外目視，這裡看設定有沒有改到、畫面有沒有變、檔案對不對。
 */
import { expect, type Page, test } from '@playwright/test';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'birthstone-roll';
test.describe.configure({ timeout: 180_000 });
test.use({ actionTimeout: 30_000 });

interface Gem {
  id: string;
  name: string;
  stone: string;
  cut: string;
  look: { depth: number };
  x: number;
  y: number;
  entry: string;
  seed: number;
}
interface Doc {
  title: string;
  gems: Gem[];
  enter: number;
  after: number;
  paper: { kind: string; color: string };
  light: { kind: string };
  text: { on: boolean; main: string; sub: string; color: string; place: string };
  aspect: string;
}
interface Hook {
  now(): Doc;
  edit(f: (d: Doc) => void): void;
  view(): { gem: string };
  studio(): { time(): number } | null;
  lease: { busy: boolean };
  release(): void;
}
type Win = { __roll: Hook };
const doc = (page: Page) => page.evaluate(() => (window as unknown as Win).__roll.now());
const edit = (page: Page, patch: Partial<Doc>) =>
  page.evaluate(
    (v) => (window as unknown as Win).__roll.edit((d) => void Object.assign(d, v)),
    patch,
  );
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const chip = (page: Page, group: string, name: string) =>
  page.getByRole('group', { name: group, exact: true }).getByText(name, { exact: true }).click();
const pick = async (page: Page, field: string, name: string) => {
  await page.getByRole('combobox', { name: field, exact: true }).click();
  await page.getByRole('option', { name, exact: true }).click();
};
/** 先不要畫：沒有顯示卡時一直在畫，按鈕會很慢。設定照樣會改 */
const pause = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as Win).__roll.lease.busy = true;
  });
const resume = (page: Page) => page.evaluate(() => (window as unknown as Win).__roll.release());
async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await expect(page.getByTestId('roll-canvas')).toHaveAttribute('data-time', /./, {
    timeout: 60_000,
  });
  return errors;
}
async function save(page: Page, format: string) {
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 120_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}
const format = async (page: Page, name: string) => {
  await page.getByRole('combobox', { name: /格式/ }).click();
  await page.getByRole('option', { name, exact: true }).click();
};
const half = async (page: Page) => {
  await page.getByRole('combobox', { name: '尺寸', exact: true }).click();
  await page.getByRole('option', { name: /^50%/ }).click();
};

test('範本、寶石、切工、登場、紙、光、文字；復原', async ({ page }) => {
  const errors = await open(page);
  await pause(page);
  await page.getByRole('button', { name: /^七月 紅寶石/ }).click();
  await expect.poll(async () => (await doc(page)).title).toBe('七月的誕生石');
  await nextStep(page);

  await tab(page, '寶石');
  await chip(page, '幾月的誕生石', '9 月');
  let d = await doc(page);
  expect(d.gems[0]).toMatchObject({ stone: 'sapphire', name: '藍寶石' });
  expect(d.text).toMatchObject({ main: '九月・藍寶石', sub: 'SEPTEMBER · SAPPHIRE' });
  await chip(page, '切工的種類', '骰子');
  await radio(page, '二十面骰');
  await page.getByRole('spinbutton', { name: '顏色多深' }).fill('150');
  await page.getByRole('spinbutton', { name: '顏色多深' }).press('Tab');
  d = await doc(page);
  expect(d.gems[0]).toMatchObject({ cut: 'd20', look: { depth: 150 } });
  await button(page, '加一顆').click();
  await button(page, '加一顆').click();
  d = await doc(page);
  expect(d.gems).toHaveLength(3);
  await button(page, '全部排整齊').click();
  expect(new Set((await doc(page)).gems.map((g) => `${g.x},${g.y}`)).size).toBe(3);

  await tab(page, '登場');
  await radio(page, '蹦蹦跳跳');
  const picked = await page.evaluate(() => (window as unknown as Win).__roll.view().gem);
  const mine = async () => (await doc(page)).gems.find((g) => g.id === picked) as Gem;
  /* 還沒點過哪一顆就是第一顆 */
  const one = (await mine()) ?? (await doc(page)).gems[0];
  expect(one?.entry).toBe('hop');
  await button(page, '換一次滾法').click();
  expect((await doc(page)).gems.find((g) => g.id === one?.id)?.seed).not.toBe(one?.seed);

  await tab(page, '紙');
  await chip(page, '紙的種類', '天空與占卜');
  await radio(page, '夜空');
  d = await doc(page);
  expect(d.paper.kind).toBe('night');
  expect(d.text.color).toBe('#8fa6ff');
  const sheet = await download(page, () => button(page, '只存這張紙').click());
  expect(sheet.suggestedFilename()).toContain('紙.png');

  await tab(page, '光');
  await radio(page, '月光');
  await tab(page, '文字');
  await page.getByTestId('text-main').fill('月下的約定');
  await pick(page, '放在哪裡', '右邊（直書）');
  d = await doc(page);
  expect([d.light.kind, d.text.main, d.text.place]).toEqual(['moon', '月下的約定', 'right']);
  await nextStep(page);
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect.poll(async () => (await doc(page)).text.place).toBe('bottom');
  await resume(page);
  expect(errors).toEqual([]);
});

test('播放會動；在畫面上拖曳、方向鍵搬寶石', async ({ page }) => {
  const errors = await open(page);
  /* 測試時預設不自動播放 */
  const play = page.getByRole('button', { name: '播放', exact: true });
  if (await play.isVisible()) await play.click();
  const was = await canvasPrint(page, 'roll-canvas');
  await expect.poll(() => canvasPrint(page, 'roll-canvas'), { timeout: 60_000 }).not.toBe(was);
  await page.getByRole('button', { name: '暫停', exact: true }).click();

  /* 拉到最後：寶石停在畫面中間偏上 */
  await page.getByRole('slider', { name: /時間/ }).press('End');
  const box = await page.getByTestId('roll-canvas').boundingBox();
  if (!box) throw new Error('沒有畫布');
  const [x, y] = [box.x + box.width / 2, box.y + box.height * 0.43];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + box.width * 0.2, y + box.height * 0.1, { steps: 4 });
  await page.mouse.up();
  let d = await doc(page);
  expect(d.gems[0]?.x).toBeGreaterThan(15);
  expect(d.gems[0]?.y).toBeLessThan(0);
  const at = d.gems[0]?.x ?? 0;
  await page.getByTestId('roll-canvas').press('ArrowLeft');
  d = await doc(page);
  expect(d.gems[0]?.x).toBeCloseTo(at - 1, 1);
  expect(errors).toEqual([]);
});

test('匯出圖片與 3D 檔：只有寶石、連影子的透明 PNG、GLB', async ({ page }) => {
  const errors = await open(page);
  await edit(page, { aspect: '1:1' });
  await page.getByRole('slider', { name: /時間/ }).press('End');
  await tab(page, '匯出');
  await format(page, 'PNG');
  await half(page);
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
    const mid = (Math.floor(h.height * 0.43) * h.width + h.width / 2) * 4 + 3;
    return { width: h.width, clear: clear / n, some: some / n, mid: px[mid] };
  };
  await radio(page, '只有寶石');
  const gem = await save(page, 'PNG');
  expect(gem.name).toBe('一月的誕生石.png');
  const a = pixels(gem.bytes);
  expect(a.width).toBe(960);
  expect(a.clear).toBeGreaterThan(0.4);
  expect(a.mid).toBeGreaterThan(240);
  await radio(page, '連影子和光斑');
  const b = pixels((await save(page, 'PNG')).bytes);
  expect(b.some).toBeGreaterThan(a.some + 0.02);

  await format(page, 'GLB');
  const glb = await save(page, 'GLB');
  expect(glb.bytes.subarray(0, 4).toString()).toBe('glTF');
  const json = JSON.parse(glb.bytes.subarray(20, 20 + glb.bytes.readUInt32LE(12)).toString()) as {
    meshes: unknown[];
    animations: { channels: unknown[] }[];
  };
  expect(json.meshes).toHaveLength(2);
  expect(json.animations[0]?.channels).toHaveLength(2);
  expect(errors).toEqual([]);
});

test('匯出會動的圖：只有登場的 GIF、慢慢轉的 WebP', async ({ page }) => {
  const errors = await open(page);
  await edit(page, { enter: 1.5, after: 3, aspect: '1:1' });
  await tab(page, '匯出');
  await format(page, 'GIF');
  await half(page);
  await pick(page, 'FPS', '10 fps');
  await radio(page, '只有登場');
  const gif = await save(page, 'GIF');
  expect(gif.name).toBe('一月的誕生石-登場.gif');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  let frames = 0;
  for (let i = 0; i < gif.bytes.length - 3; i++)
    if (gif.bytes[i] === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4) frames++;
  expect(frames).toBeGreaterThan(10);

  await format(page, '動態 WebP');
  await radio(page, '慢慢轉');
  const webp = await save(page, '動態 WebP');
  expect(webp.name).toBe('一月的誕生石-循環.webp');
  expect(webp.bytes.subarray(8, 12).toString()).toBe('WEBP');
  expect(webp.bytes.includes('ANMF')).toBe(true);
  expect(errors).toEqual([]);
});

/* 不同電腦畫出來的光斑差一點點，蓋掉；畫得對不對用縮圖與目視 */
visualTests(ID, async (page) => {
  await expect(page.getByTestId('roll-canvas')).toHaveAttribute('data-time', /./, {
    timeout: 60_000,
  });
  await pause(page);
  await page.addStyleTag({ content: '[data-testid=roll-canvas]{visibility:hidden}' });
});
