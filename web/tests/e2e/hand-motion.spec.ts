/**
 * 手部動作參考（F01～F15）。規格：docs/refactor/specs/hand-motion.md 第 6 節。
 * 好不好看另外目視，這裡看動作有沒有換、手指有沒有彎、檔案對不對。
 */
import { expect, type Page, test } from '@playwright/test';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'hand-motion';
test.describe.configure({ timeout: 90_000 });

interface Tip {
  hand: number;
  finger: number;
}
interface Hook {
  doc(): {
    clip: string;
    at: number;
    lead: string;
    type: string;
    props: boolean;
    swap: Record<string, string>;
    colors: { skin: string };
    tweak: { fingers: { root: number; mid: number; tip: number }[] }[];
  };
  clip(id: string): void;
  moment(): number;
  ready(): boolean;
  stage(): {
    getLook(): { yaw: number; pitch: number };
    tipClient(t: Tip): { x: number; y: number };
  };
}
declare global {
  interface Window {
    __hand?: unknown;
  }
}
type Arg = string | number | null;
/** 在頁面裡用工具的測試入口 */
const on = <R>(page: Page, fn: (c: Hook, a: Arg) => R | Promise<R>, a: Arg = null): Promise<R> =>
  page.evaluate(
    ([src, v]) =>
      (new Function(`return (${src})`)() as (c: unknown, a: unknown) => unknown)(window.__hand, v),
    [fn.toString(), a] as const,
  ) as Promise<R>;
const doc = (page: Page) => on(page, (c) => c.doc());
const moment = (page: Page) => on(page, (c) => c.moment());
const ready = (page: Page) =>
  page.waitForFunction(() => (window.__hand as Hook | undefined)?.ready());
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const chip = (page: Page, set: string, name: string) =>
  page.getByRole('group', { name: set, exact: true }).getByRole('button', { name, exact: true });
const shot = async (page: Page) => {
  await page.waitForTimeout(250);
  return (await page.getByTestId('hand-canvas').screenshot()).toString('base64');
};

async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await ready(page);
  return errors;
}
async function save(page: Page, name: string): Promise<{ name: string; bytes: Buffer }> {
  await button(page, name).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('挑動作、播放、停在一格、跳到分解動作', async ({ page }) => {
  const errors = await open(page);
  await radio(page, '全部');
  await page.getByRole('searchbox', { name: '找動作' }).fill('敲桌');
  await page
    .getByRole('button', { name: /手指敲桌/ })
    .first()
    .click();
  await expect.poll(async () => (await doc(page)).clip).toBe('Drum');
  await ready(page);
  const first = await moment(page);
  await button(page, '播放').first().click();
  await expect.poll(() => moment(page)).not.toBeCloseTo(first, 1);
  await button(page, '暫停').first().click();
  await expect
    .poll(async () => Math.abs((await doc(page)).at - (await moment(page))))
    .toBeLessThan(0.002);
  await chip(page, '分解動作', '1').click();
  const at = await moment(page);
  await button(page, '下一格').click();
  await expect.poll(() => moment(page)).toBeGreaterThan(at);
  await button(page, '上一格').click();
  await button(page, '上一格').click();
  await expect.poll(() => moment(page)).toBeLessThan(at);
  expect(errors).toEqual([]);
});

test('四種圖、角度、左右手、機械手、手上的東西、膚色', async ({ page }) => {
  const errors = await open(page);
  const seen = new Set<string>();
  for (const name of ['立體', '線稿', '深度圖', '骨架']) {
    await chip(page, '看哪一種圖', name).click();
    seen.add(await shot(page));
  }
  expect(seen.size).toBe(4);
  await chip(page, '看哪一種圖', '立體').click();
  const yaw = async () => (await on(page, (c) => c.stage().getLook())).yaw;
  await chip(page, '角度', '手背').click();
  const back = await yaw();
  await chip(page, '角度', '掌心').click();
  await expect.poll(async () => Math.abs((await yaw()) - back)).toBeGreaterThan(90);
  await expect(chip(page, '角度', '掌心')).toHaveAttribute('aria-pressed', 'true');

  await tab(page, '手與道具');
  const right = await shot(page);
  await radio(page, '左手');
  expect((await doc(page)).lead).toBe('l');
  const left = await shot(page);
  expect(left).not.toBe(right);
  await page.getByRole('switch', { name: '畫出手上的東西' }).click();
  const bare = await shot(page);
  expect(bare).not.toBe(left);
  await chip(page, '膚色', '深').click();
  expect((await doc(page)).colors.skin).toBe('#9a6a48');
  await radio(page, '機械手');
  await ready(page);
  expect(await shot(page)).not.toBe(bare);

  await on(page, (c) => c.clip('Handle'));
  await ready(page);
  await page.getByRole('switch', { name: '畫出手上的東西' }).click();
  await page.getByRole('combobox', { name: '握著的東西' }).click();
  await page.getByRole('option').nth(3).click();
  expect(Object.keys((await doc(page)).swap)).toEqual(['grip']);
  expect(errors).toEqual([]);
});

test('拖指尖彎手指，再恢復', async ({ page }) => {
  const errors = await open(page);
  await on(page, (c) => c.clip('Fan'));
  await ready(page);
  await tab(page, '彎手指');
  await page.waitForTimeout(300);
  await chip(page, '角度', '小指側').click();
  await page.waitForTimeout(300);
  const at = () => on(page, (c) => c.stage().tipClient({ hand: 0, finger: 3 }));
  const from = await at();
  const box = (await page.getByTestId('hand-canvas').boundingBox())!;
  /* 往手掌那一邊、往下拖 */
  const palm = await on(page, (c) => c.stage().tipClient({ hand: 0, finger: 4 }));
  const to = {
    x: from.x + Math.sign(palm.x - from.x) * box.width * 0.08,
    y: from.y + box.height * 0.06,
  };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  const end = await at();
  expect(Math.hypot(end.x - from.x, end.y - from.y)).toBeGreaterThan(15);
  const f = (await doc(page)).tweak[0]!.fingers;
  expect(Math.abs(f[3]!.root) + Math.abs(f[3]!.mid)).toBeGreaterThan(5);
  expect(f[0]).toMatchObject({ root: 0, mid: 0, tip: 0 });
  await expect(chip(page, '哪一根手指', '小指')).toHaveAttribute('aria-pressed', 'true');
  await button(page, '這根手指恢復原本的樣子').click();
  expect((await doc(page)).tweak[0]!.fingers[3]).toMatchObject({ root: 0, mid: 0, tip: 0 });
  await page.getByRole('slider', { name: '收緊或放鬆' }).press('End');
  await expect.poll(at).not.toEqual(from);
  expect(errors).toEqual([]);
});

test('匯出：透明的圖、排成一張、GLB、提示詞', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  const one = await save(page, '匯出 PNG');
  expect(one.name).toBe('單手握劍.png');
  const chunks = parseChunks(one.bytes);
  const head = readIhdr(chunks);
  expect([head.width, head.height]).toEqual([1024, 1024]);
  const idat = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const px = decodePixels(new Uint8Array(idat), head.width, head.height, head.colorType);
  const alpha = (u: number, v: number) =>
    px[(Math.floor(v * head.height) * head.width + Math.floor(u * head.width)) * 4 + 3];
  expect(alpha(0.02, 0.02)).toBe(0);
  expect(alpha(0.5, 0.5)).toBe(255);

  await chip(page, '哪幾種圖', '線稿').click();
  await radio(page, '分解動作');
  await expect(page.getByText('10 格排成一張。')).toBeVisible();
  const many = readIhdr(parseChunks((await save(page, '匯出 PNG')).bytes));
  expect(many.height).toBeGreaterThan(many.width);

  await radio(page, '3D 檔');
  const glb = await save(page, '匯出 GLB');
  expect(glb.bytes.subarray(0, 4).toString()).toBe('glTF');
  const json = JSON.parse(
    glb.bytes.subarray(20, 20 + glb.bytes.readUInt32LE(12)).toString('utf8'),
  ) as { meshes: unknown[] };
  expect(json.meshes.length).toBeGreaterThan(1);

  await radio(page, '提示詞');
  await expect(page.getByRole('textbox', { name: /提示詞/ }).last()).toHaveValue(/單手握劍/);
  expect(errors).toEqual([]);
});

test('會動的圖：GIF 有好幾格 @serial', async ({ page }) => {
  const errors = await open(page);
  await on(page, (c) => c.clip('Tap'));
  await ready(page);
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

visualTests(ID, async (page) => {
  await ready(page);
  await page.waitForTimeout(400);
});
