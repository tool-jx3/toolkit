/**
 * 健身與運動動作（F01～F16）。規格：docs/refactor/specs/gym-motion.md 第 6 節。
 * 好不好看另外目視，這裡看動作有沒有換、錯誤有沒有變、檔案對不對。
 */
import { expect, type Page, test } from '@playwright/test';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'gym-motion';
test.describe.configure({ timeout: 90_000 });

interface Hook {
  doc(): {
    clip: string;
    at: number;
    sex: string;
    mirror: boolean;
    mistake: string;
    wrong: boolean;
    paint: string;
    muscle: number;
    gear: string;
    speed: number;
  };
  edit(run: (d: { speed: number }) => void): void;
  moment(): number;
  ready(): boolean;
  stage(): { getLook(): { yaw: number; pitch: number; far: number } };
}
declare global {
  interface Window {
    __gym?: unknown;
  }
}
const on = <R>(page: Page, fn: (c: Hook) => R): Promise<R> =>
  page.evaluate(
    (src) => (new Function(`return (${src})`)() as (c: unknown) => unknown)(window.__gym),
    fn.toString(),
  ) as Promise<R>;
const doc = (page: Page) => on(page, (c) => c.doc());
const moment = (page: Page) => on(page, (c) => c.moment());
const ready = (page: Page) =>
  page.waitForFunction(() => (window.__gym as Hook | undefined)?.ready());
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const chip = (page: Page, set: string, name: string) =>
  page.getByRole('group', { name: set, exact: true }).getByRole('button', { name, exact: true });
/** 等補間、下載都停了再拍 */
const shot = async (page: Page) => {
  await page.waitForTimeout(600);
  return (await page.getByTestId('gym-canvas').screenshot()).toString('base64');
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

test('找動作、篩選、播放、停在一格', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByTestId('gym-count')).toHaveText('一共 680 個動作。');
  await page.getByRole('switch', { name: '換動作時馬上播放' }).click();
  /* 第一個「全部」是什麼時候做，第二個是分類 */
  await page.getByRole('radio', { name: '全部', exact: true }).nth(1).click();
  await page.getByRole('searchbox', { name: '找動作' }).fill('push-up 伏地');
  await page
    .getByRole('button', { name: /^伏地挺身/ })
    .first()
    .click();
  await expect.poll(async () => (await doc(page)).clip).toBe('push-up');
  await ready(page);
  const peak = await moment(page);
  expect(peak).toBeGreaterThan(0.3);

  await button(page, '播放').first().click();
  await expect.poll(() => moment(page)).not.toBeCloseTo(peak, 1);
  await button(page, '暫停').first().click();
  await expect
    .poll(async () => Math.abs((await doc(page)).at - (await moment(page))))
    .toBeLessThan(0.002);
  const at = await moment(page);
  await button(page, at > 1 ? '上一格' : '下一格').click();
  await expect.poll(async () => Math.abs((await moment(page)) - at)).toBeGreaterThan(0.01);

  await page.getByRole('combobox', { name: '練哪裡' }).click();
  await page.getByRole('option', { name: '胸肌', exact: true }).click();
  await page.getByRole('combobox', { name: '用什麼器材' }).click();
  await page.getByRole('option', { name: '啞鈴', exact: true }).click();
  await expect(page.getByTestId('gym-count')).toHaveText(/^符合的有 \d+ 個動作。$/);
  await button(page, '隨便挑一個').click();
  await expect.poll(async () => (await doc(page)).clip).toContain('dumbbell');
  await button(page, '清掉篩選').click();
  await expect(page.getByTestId('gym-count')).toHaveText('一共 680 個動作。');
  expect(errors).toEqual([]);
});

test('肌肉、常見的錯誤、點身體', async ({ page }) => {
  const errors = await open(page);
  const plain = await shot(page);
  await tab(page, '做法與錯誤');
  await page.getByTestId('gym-muscles').getByRole('button', { name: /^臀肌/ }).click();
  expect(await doc(page)).toMatchObject({ paint: 'one', muscle: 1 });
  expect(await shot(page)).not.toBe(plain);

  const before = await on(page, (c) => c.stage().getLook().yaw);
  await chip(page, '常見的錯誤', '膝蓋往內夾').click();
  expect(await doc(page)).toMatchObject({ mistake: 'knees', wrong: true });
  await expect(page.getByTestId('gym-mistake')).toHaveText('膝蓋往內夾');
  await expect.poll(() => on(page, (c) => c.stage().getLook().yaw)).not.toBe(before);
  await button(page, '暫停').first().click();
  const wrong = await shot(page);
  await radio(page, '正確');
  await expect(page.getByTestId('gym-mistake')).toHaveText('注意膝蓋');
  expect(await shot(page)).not.toBe(wrong);
  await chip(page, '常見的錯誤', '不看錯誤').click();
  await expect(page.getByTestId('gym-mistake')).toHaveCount(0);

  /* 站直的那一刻從正面點大腿 */
  await button(page, '重播').first().click();
  await button(page, '暫停')
    .first()
    .click({ timeout: 1000 })
    .catch(() => undefined);
  await chip(page, '角度', '正面').click();
  await page.waitForTimeout(400);
  const box = (await page.getByTestId('gym-canvas').boundingBox())!;
  for (const [u, v] of [
    [0.55, 0.62],
    [0.56, 0.58],
    [0.54, 0.66],
    [0.55, 0.54],
  ] as const) {
    await page.mouse.click(box.x + box.width * u, box.y + box.height * v);
    if (await page.getByTestId('gym-touched').isVisible()) break;
  }
  await expect(page.getByTestId('gym-touched')).toContainText(/%|幾乎用不到/);
  await button(page, '找練這裡的動作').click();
  await expect(page.getByTestId('gym-count')).toHaveText(/^符合的有 \d+ 個動作。$/);
  expect(errors).toEqual([]);
});

test('四種圖、角度、鍵盤、男女、左右相反、器材', async ({ page }) => {
  const errors = await open(page);
  const seen = new Set<string>();
  for (const name of ['立體', '線稿', '深度圖', '骨架']) {
    await chip(page, '看哪一種圖', name).click();
    seen.add(await shot(page));
  }
  expect(seen.size).toBe(4);
  await chip(page, '看哪一種圖', '立體').click();
  await chip(page, '角度', '背面').click();
  await expect(chip(page, '角度', '背面')).toHaveAttribute('aria-pressed', 'true');
  const yaw = () => on(page, (c) => c.stage().getLook().yaw);
  const from = await yaw();
  await page.getByTestId('gym-canvas').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (Math.round((await yaw()) - from) + 360) % 360).toBe(5);

  await tab(page, '畫面');
  const man = await shot(page);
  await radio(page, '女性');
  await ready(page);
  const woman = await shot(page);
  expect(woman).not.toBe(man);
  await radio(page, '不畫');
  const bare = await shot(page);
  expect(bare).not.toBe(woman);
  await page.getByRole('switch', { name: '左右相反' }).click();
  expect(await doc(page)).toMatchObject({ sex: 'female', gear: 'none', mirror: true });
  expect(errors).toEqual([]);
});

test('匯出：透明的圖、排成一張、會動的 GLB、BVH、提示詞', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  const one = await save(page, '匯出 PNG');
  expect(one.name).toBe('槓鈴深蹲.png');
  const chunks = parseChunks(one.bytes);
  const head = readIhdr(chunks);
  expect([head.width, head.height]).toEqual([1024, 1024]);
  const idat = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const px = decodePixels(new Uint8Array(idat), head.width, head.height, head.colorType);
  const alpha = (u: number, v: number) =>
    px[(Math.floor(v * head.height) * head.width + Math.floor(u * head.width)) * 4 + 3];
  expect(alpha(0.02, 0.02)).toBe(0);
  expect(alpha(0.45, 0.5)).toBe(255);

  await chip(page, '哪幾種圖', '線稿').click();
  await radio(page, '平均分');
  await expect(page.getByText('12 格排成一張。')).toBeVisible();
  const many = readIhdr(parseChunks((await save(page, '匯出 PNG')).bytes));
  expect(many.height).toBeGreaterThan(many.width);

  await radio(page, '3D 檔');
  const glb = await save(page, '匯出 GLB（整段動作）');
  expect(glb.name).toBe('槓鈴深蹲.glb');
  expect(glb.bytes.subarray(0, 4).toString()).toBe('glTF');
  const json = JSON.parse(
    glb.bytes.subarray(20, 20 + glb.bytes.readUInt32LE(12)).toString('utf8'),
  ) as { skins: { joints: unknown[] }[]; animations: { channels: unknown[] }[] };
  expect(json.skins[0]!.joints).toHaveLength(19);
  expect(json.animations[0]!.channels.length).toBeGreaterThan(19);

  await radio(page, 'BVH（只有動作）');
  const bvh = await save(page, '匯出 BVH（只有動作）');
  expect(bvh.name).toBe('槓鈴深蹲.bvh');
  expect(bvh.bytes.toString('utf8')).toMatch(/^HIERARCHY\nROOT Hips/);

  await radio(page, '給 AI、別的工具');
  await expect(page.getByRole('textbox', { name: /提示詞/ }).last()).toHaveValue(/槓鈴深蹲/);
  expect(errors).toEqual([]);
});

test('姿勢送到人物姿勢參考', async ({ page, context }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  await radio(page, '給 AI、別的工具');
  const [doll] = await Promise.all([
    context.waitForEvent('page'),
    button(page, '人物姿勢參考').click(),
  ]);
  await expect(doll.getByRole('heading', { level: 1, name: '人物姿勢參考' })).toBeVisible();
  /* 蹲著的人偶：膝蓋彎得很多 */
  await expect(doll.getByText(/健身與運動動作/).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('會動的圖：正確與錯誤並排的 GIF @serial', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '做法與錯誤');
  await chip(page, '常見的錯誤', '膝蓋往內夾').click();
  await button(page, '暫停').first().click();
  await tab(page, '匯出');
  await radio(page, '會動的圖');
  await radio(page, '正確與錯誤並排');
  /* 播快一點，只要 40 格：沒有顯示卡時一格要畫半秒 */
  await on(page, (c) =>
    c.edit((d) => {
      d.speed = 200;
    }),
  );
  await page.getByRole('radio', { name: 'GIF', exact: true }).click();
  const gif = await save(page, '匯出 GIF');
  expect(gif.name).toBe('槓鈴深蹲_膝蓋往內夾_正確與錯誤.gif');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  expect(gif.bytes.readUInt16LE(6)).toBe(gif.bytes.readUInt16LE(8) * 2);
  let frames = 0;
  for (let i = 0; i < gif.bytes.length - 3; i++)
    if (gif.bytes[i] === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4) frames++;
  expect(frames).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

test('點肌肉列出動作、暖身與伸展、做法、腿的粗細', async ({ page }) => {
  const errors = await open(page);
  await page.waitForTimeout(500);
  const box = (await page.getByTestId('gym-canvas').boundingBox())!;
  for (const [u, v] of [
    [0.55, 0.53],
    [0.45, 0.53],
    [0.5, 0.42],
    [0.57, 0.48],
  ] as const) {
    await page.mouse.click(box.x + box.width * u, box.y + box.height * v);
    if (await page.getByTestId('gym-touched').isVisible()) break;
  }
  const touched = page.getByTestId('gym-touched');
  await expect(touched).toContainText('清單只列出練這裡的動作');
  const name = (await touched.locator('b').textContent())!;
  await expect(page.getByRole('combobox', { name: '練哪裡' })).toContainText(name);
  await expect(page.getByTestId('gym-count')).toHaveText(/^符合的有 \d+ 個動作。$/);
  await button(page, '列出全部').click();
  await expect(page.getByTestId('gym-count')).toHaveText('一共 680 個動作。');

  await page.getByRole('radio', { name: '收操伸展' }).click();
  await expect(page.getByTestId('gym-count')).toHaveText(/^符合的有 \d\d 個動作。$/);
  await page.getByRole('button', { name: /^靠牆開肩伸展/ }).click();
  await expect.poll(async () => (await doc(page)).clip).toContain('standing-wall');
  await expect(page.getByTestId('gym-amount')).toHaveText('30 秒。');
  await tab(page, '做法與錯誤');
  await expect(page.getByTestId('gym-steps').getByRole('listitem')).toHaveCount(4);
  await expect(page.getByTestId('gym-needs')).toHaveText('一面牆');

  await tab(page, '畫面');
  await ready(page);
  await button(page, '暫停').first().click();
  const before = await shot(page);
  const legs = page.getByRole('spinbutton', { name: '腿的粗細' });
  await legs.fill('40');
  await legs.press('Enter');
  expect(await shot(page)).not.toBe(before);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await ready(page);
  await page.waitForTimeout(400);
});
