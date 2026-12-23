/**
 * 人物姿勢參考（F01～F16）。規格：docs/refactor/specs/pose-doll.md 第 6 節。
 * 畫面用軟體繪圖，所以比對的是文件的內容、圓點的位置與匯出檔的幾個像素，好不好看另外目視。
 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'pose-doll';
test.describe.configure({ timeout: 60_000 });

interface Figure {
  id: string;
  pose: string;
  x: number;
  z: number;
  turn: number;
  joints: Record<string, number[]>;
  hands: Record<'L' | 'R', Record<string, number>>;
  held: Record<'L' | 'R', { kind: string }>;
  body: Record<string, number>;
  color: string;
}
interface Doc {
  figures: Figure[];
  things: { id: string; kind: string; x: number; z: number; size: number }[];
  aspect: string;
}
interface Look {
  yaw: number;
  pitch: number;
  far: number;
}
interface Hook {
  doc(): Doc;
  edit(fn: (d: Record<string, unknown>) => void): void;
  apply(id: string): void;
  view(): { tab: string; figure: string; joint: string; kind: string };
  patchView(v: Record<string, unknown>): void;
  stage(): {
    getLook(): Look;
    handleClient(f: Figure, h: string): { x: number; y: number };
  } | null;
}
declare global {
  interface Window {
    __pose?: unknown;
  }
}
const doc = (page: Page): Promise<Doc> => page.evaluate(() => (window.__pose as Hook).doc());
const look = (page: Page) => page.evaluate(() => (window.__pose as Hook).stage()!.getLook());
const apply = (page: Page, id: string) =>
  page.evaluate((v) => (window.__pose as Hook).apply(v), id);
const dot = (page: Page, h: string) =>
  page.evaluate((v) => {
    const p = window.__pose as Hook;
    const d = p.doc();
    const f = d.figures.find((x) => x.id === p.view().figure) ?? d.figures[0];
    return p.stage()!.handleClient(f, v);
  }, h);
const canvas = (page: Page) => page.getByTestId('pose-canvas');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const group = (page: Page, name: string) => page.getByRole('radiogroup', { name, exact: true });
const pick = (page: Page, name: string, item: string) =>
  group(page, name).getByRole('radio', { name: item, exact: true }).click();
const main = (page: Page) => page.getByRole('main');

async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await page.waitForFunction(() => (window.__pose as Hook | undefined)?.stage());
  return errors;
}
/** 拖一個圓點，回傳它最後離游標多遠 */
async function drag(page: Page, h: string, dx: number, dy: number, shift = false) {
  const a = await dot(page, h);
  await page.mouse.move(a.x, a.y);
  if (shift) await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(a.x + dx, a.y + dy, { steps: 6 });
  await page.mouse.up();
  if (shift) await page.keyboard.up('Shift');
  const b = await dot(page, h);
  return Math.hypot(b.x - a.x - dx, b.y - a.y - dy);
}
async function save(page: Page, name: string): Promise<Uint8Array> {
  await main(page).getByRole('button', { name, exact: true }).click();
  const link = main(page).getByRole('link', { name: '下載', exact: true });
  await expect(link).toBeVisible({ timeout: 40_000 });
  return new Uint8Array(await bytesOf(await download(page, () => link.click())));
}
function readPng(bytes: Uint8Array) {
  const chunks = parseChunks(bytes);
  const { width, height, colorType } = readIhdr(chunks);
  const data = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const rgba = decodePixels(new Uint8Array(data), width, height, colorType);
  const colors = new Map<string, number>();
  for (let i = 0; i < rgba.length; i += 4) {
    const k = `${rgba[i]},${rgba[i + 1]},${rgba[i + 2]},${rgba[i + 3]}`;
    colors.set(k, (colors.get(k) ?? 0) + 1);
  }
  return { width, height, colors, corner: [...rgba.slice(0, 4)] };
}

test('F01 姿勢庫：分類、搜尋、套用、復原、隨便挑一個', async ({ page }) => {
  const errors = await open(page);
  const first = (await doc(page)).figures[0];
  expect(first.pose).toBe('contrapposto');
  await page.getByRole('button', { name: /雙手叉腰/ }).click();
  expect((await doc(page)).figures[0]).toMatchObject({ id: first.id, pose: 'hips' });
  await page.getByLabel('找姿勢').fill('椅子');
  await group(page, '範本分類').getByRole('radio', { name: '全部', exact: true }).click();
  await nextStep(page);
  await page
    .getByRole('button', { name: /坐在椅子上/ })
    .first()
    .click();
  let d = await doc(page);
  expect(d.figures[0].pose).toBe('chair');
  expect(d.things.map((t) => t.kind)).toContain('chair');
  await page.keyboard.press('ControlOrMeta+z');
  d = await doc(page);
  expect(d.figures[0].pose).toBe('hips');
  expect(d.things).toHaveLength(0);
  await page.getByRole('button', { name: '隨便挑一個' }).click();
  expect((await doc(page)).figures[0].pose).not.toBe('hips');
  expect(errors).toEqual([]);
});

test('F02 拖圓點：跟著游標、往前後移、腳留在原地、一次拖曳是一步復原', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '調整');
  const start = await doc(page);
  expect(await drag(page, 'handR', -30, -120)).toBeLessThan(3);
  expect(await page.evaluate(() => (window.__pose as Hook).view().joint)).toMatch(/R$/);
  await nextStep(page);
  const feet = [await dot(page, 'footL'), await dot(page, 'footR')];
  expect(await drag(page, 'hips', 6, 50)).toBeLessThan(3);
  for (const [i, h] of ['footL', 'footR'].entries()) {
    const b = await dot(page, h);
    expect(Math.hypot(b.x - feet[i].x, b.y - feet[i].y), h).toBeLessThan(3);
  }
  const low = await doc(page);
  expect(low.figures[0].joints.shinL[0]).toBeGreaterThan(start.figures[0].joints.shinL[0] + 10);
  await nextStep(page);
  await drag(page, 'handL', 0, 60, true);
  const near = await doc(page);
  expect(near.figures[0].joints.armL).not.toEqual(low.figures[0].joints.armL);
  await page.keyboard.press('ControlOrMeta+z');
  expect((await doc(page)).figures).toEqual(low.figures);
  await page.keyboard.press('ControlOrMeta+z');
  await page.keyboard.press('ControlOrMeta+z');
  expect((await doc(page)).figures).toEqual(start.figures);
  expect(errors).toEqual([]);
});

test('F03、F04、F05 關節角度、手勢、手上的東西、照抄與左右相反', async ({ page }) => {
  const errors = await open(page);
  await apply(page, 'attention');
  await tab(page, '調整');
  await page.getByTestId('joint').click();
  await page.getByRole('option', { name: '右手肘', exact: true }).click();
  const before = (await doc(page)).figures[0].joints.foreR;
  const bend = main(page).getByRole('slider', { name: /彎/ }).first();
  await bend.focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
  const after = (await doc(page)).figures[0].joints.foreR;
  expect(after).not.toEqual(before);
  await main(page).getByRole('button', { name: '比 V', exact: true }).click();
  let f = (await doc(page)).figures[0];
  expect(f.hands.R.index).toBeLessThan(10);
  expect(f.hands.R.ring).toBeGreaterThan(70);
  await main(page).getByRole('combobox', { name: '拿著什麼' }).click();
  await page.getByRole('option', { name: '長劍', exact: true }).click();
  expect((await doc(page)).figures[0].held.R.kind).toBe('sword');
  await page.getByRole('button', { name: '左手照抄右手' }).click();
  f = (await doc(page)).figures[0];
  expect(f.joints.foreL).toEqual(f.joints.foreR);
  await main(page).getByRole('button', { name: '左右相反', exact: true }).click();
  f = (await doc(page)).figures[0];
  expect([f.held.L.kind, f.held.R.kind]).toEqual(['sword', 'none']);
  await page.getByRole('button', { name: '回到立正' }).click();
  f = (await doc(page)).figures[0];
  expect(
    Object.values(f.joints)
      .flat()
      .every((v) => v === 0),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test('F06、F07 體型；加人、在預覽上點人、搬位置', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '人物');
  await main(page).getByRole('button', { name: 'Q 版', exact: true }).click();
  expect((await doc(page)).figures[0].body.head).toBeGreaterThan(150);
  await page.getByRole('button', { name: '加一個人' }).click();
  let d = await doc(page);
  expect(d.figures).toHaveLength(2);
  expect(d.figures[1].color).not.toBe(d.figures[0].color);
  const who = () => page.evaluate(() => (window.__pose as Hook).view().figure);
  expect(await who()).toBe(d.figures[1].id);
  /* 選到的是第二個；在預覽上點第一個 */
  await pick(page, '滑鼠做什麼', '只看');
  await page.evaluate(() => (window.__pose as Hook).patchView({ figure: '' }));
  const [a] = [await dot(page, 'chest')];
  await page.evaluate((id) => (window.__pose as Hook).patchView({ figure: id }), d.figures[1].id);
  await page.mouse.click(a.x, a.y);
  await expect.poll(who).toBe(d.figures[0].id);
  await pick(page, '滑鼠做什麼', '搬位置');
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(a.x - 60, a.y, { steps: 5 });
  await page.mouse.up();
  d = await doc(page);
  expect(d.figures[0].x).toBeLessThan(-15);
  await page.keyboard.press(']');
  expect((await doc(page)).figures[0].turn).toBe(15);
  expect(errors).toEqual([]);
});

test('F08、F10 鏡頭的角度與範圍；放家具', async ({ page }) => {
  const errors = await open(page);
  const angle = (n: string) => main(page).getByRole('button', { name: n, exact: true }).click();
  await angle('側面');
  expect(await look(page)).toMatchObject({ yaw: 90 });
  await expect
    .poll(() => page.evaluate(() => (window.__pose as { view(): { look: Look } }).view().look.yaw))
    .toBe(90);
  await angle('側面');
  expect(await look(page)).toMatchObject({ yaw: -90 });
  const { far } = await look(page);
  await tab(page, '鏡頭');
  await pick(page, '看多大範圍', '臉');
  expect((await look(page)).far).toBeLessThan(far * 0.5);
  await canvas(page).focus();
  const { yaw } = await look(page);
  await page.keyboard.press('ArrowRight');
  expect((await look(page)).yaw).not.toBeCloseTo(yaw, 1);
  await tab(page, '場景');
  await main(page).getByRole('button', { name: '放「椅子」' }).click();
  expect((await doc(page)).things).toMatchObject([{ kind: 'chair', x: 70 }]);
  /* 自己放的家具，換姿勢時留著 */
  await apply(page, 'hips');
  expect((await doc(page)).things).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('F09、F11 四種圖的顏色；尺寸、透明', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() =>
    (window.__pose as Hook).edit((d) =>
      Object.assign(d, { long: 512, aspect: '3:4', backdrop: false, shadow: false }),
    ),
  );
  await tab(page, '匯出');
  const kinds = page.getByRole('group', { name: '哪幾種圖' });
  const only = async (from: string, to: string) => {
    await kinds.getByRole('button', { name: to, exact: true }).click();
    await kinds.getByRole('button', { name: from, exact: true }).click();
  };
  const doll = readPng(await save(page, '匯出 PNG'));
  expect(doll).toMatchObject({ width: 384, height: 512 });
  expect(doll.corner[3]).toBe(0);
  await only('人偶', '深度圖');
  const depth = readPng(await save(page, '匯出 PNG'));
  expect(depth.corner).toEqual([0, 0, 0, 255]);
  /* 深度圖只有灰色，而且有很多階 */
  const grays = [...depth.colors.keys()].map((k) => k.split(',').map(Number));
  expect(grays.every(([r, g, b]) => r === g && g === b)).toBe(true);
  expect(grays.length).toBeGreaterThan(60);
  await only('深度圖', '骨架');
  const bones = readPng(await save(page, '匯出 PNG'));
  expect(bones.corner).toEqual([0, 0, 0, 255]);
  const near = (r: number, g: number, b: number) =>
    [...bones.colors].reduce((n, [k, v]) => {
      const [x, y, z] = k.split(',').map(Number);
      return Math.abs(x - r) + Math.abs(y - g) + Math.abs(z - b) < 30 ? n + v : n;
    }, 0);
  /* 右大腿 0,153,51；左小腿 0,0,153 */
  expect(near(0, 153, 51)).toBeGreaterThan(100);
  await only('骨架', '線稿');
  const line = readPng(await save(page, '匯出 PNG'));
  expect(line.corner).toEqual([0, 0, 0, 255]);
  const white = [...line.colors].reduce(
    (n, [k, v]) => (Number(k.split(',')[0]) > 128 ? n + v : n),
    0,
  );
  expect(white / (384 * 512)).toBeGreaterThan(0.004);
  expect(white / (384 * 512)).toBeLessThan(0.08);
  expect(errors).toEqual([]);
});

test('F12、F13 好幾張：ZIP、排成一張、骨架 JSON', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => (window.__pose as Hook).edit((d) => Object.assign(d, { long: 256 })));
  await tab(page, '匯出');
  const chip = (g: string, n: string) =>
    page.getByRole('group', { name: g }).getByRole('button', { name: n, exact: true }).click();
  await chip('哪幾種圖', '深度圖');
  await chip('哪幾個角度', '背面');
  await chip('哪幾個角度', '側面');
  await main(page).getByRole('button', { name: '匯出 PNG', exact: true }).click();
  const all = main(page).getByRole('button', { name: /ZIP/ });
  await expect(all).toBeVisible({ timeout: 40_000 });
  const zip = unzipSync(new Uint8Array(await bytesOf(await download(page, () => all.click()))));
  expect(Object.keys(zip)).toHaveLength(6);
  expect(Object.keys(zip).some((n) => n.includes('側面_深度圖'))).toBe(true);
  await main(page).getByRole('radio', { name: '排成一張', exact: true }).click();
  const sheet = readPng(await save(page, '匯出 PNG'));
  expect(sheet.width).toBe(192 * 2);
  expect(sheet.height).toBeGreaterThan(256 * 3);
  await pick(page, '格式', '骨架 JSON');
  await chip('哪幾個角度', '背面');
  await chip('哪幾個角度', '側面');
  const json = JSON.parse(Buffer.from(await save(page, '匯出 骨架 JSON')).toString());
  expect(json).toMatchObject({ canvas_width: 192, canvas_height: 256 });
  expect(json.people[0].pose_keypoints_2d).toHaveLength(54);
  expect(errors).toEqual([]);
});

test('F14 提示詞照姿勢、角度與語言寫；複製', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page);
  await apply(page, 'bow');
  await tab(page, '匯出');
  await pick(page, '要匯出什麼', '提示詞');
  await page.getByLabel('角色的樣子').fill('銀髮偵探');
  await page.getByRole('button', { name: '複製提示詞' }).click();
  const read = () => page.evaluate(() => navigator.clipboard.readText());
  const zh = await read();
  expect(zh).toContain('拉滿弓');
  expect(zh).toContain('銀髮偵探');
  expect(zh).toContain('第二張圖');
  await pick(page, '語言', '英文');
  await page.getByRole('button', { name: '複製提示詞' }).click();
  await expect.poll(read).toContain('second image');
  await page.getByRole('button', { name: '複製這張圖' }).click();
  await expect(page.getByText('已複製人偶').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('F15、F16 存下自己的姿勢；重新整理還在', async ({ page }) => {
  const errors = await open(page);
  await apply(page, 'salute');
  await page.getByRole('button', { name: '我的姿勢' }).first().click();
  await page.getByRole('button', { name: '存下現在的樣子' }).click();
  await page.getByLabel('名稱', { exact: true }).fill('隊長敬禮');
  await nextStep(page);
  await apply(page, 'chair');
  await page.getByRole('button', { name: '用這個姿勢' }).click();
  let d = await doc(page);
  expect(d.figures[0].pose).toBe('salute');
  expect(d.things).toHaveLength(0);
  await expect(page.getByText(/已自動儲存/)).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => (window.__pose as Hook | undefined)?.stage());
  d = await doc(page);
  expect(d.figures[0].pose).toBe('salute');
  await expect(
    page
      .getByRole('option', { name: /隊長敬禮/ })
      .or(page.getByText('隊長敬禮'))
      .first(),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

/* 3D 畫面每台機器畫出來不一樣，遮住，只比介面 */
visualTests(ID, async (page) => {
  await page.waitForFunction(() => (window.__pose as Hook | undefined)?.stage());
  await page.addStyleTag({
    content: '[data-testid=pose-canvas],[data-testid=pose-thumb]{opacity:0!important}',
  });
});
