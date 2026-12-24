/**
 * 人物姿勢參考（F01～F25）。規格：docs/refactor/specs/pose-doll.md 第 6 節。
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
  flesh: string;
  film: { source: string; motion: string; steps: { stay: number; figures: Figure[] }[] };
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

/** 一個面向鏡頭站著的人（33 個點）；`up` 的時候他的左手（畫面右邊）舉高 */
function standingPerson(cx: number, up: boolean) {
  const at: Record<number, [number, number]> = {
    0: [0, -1.55],
    11: [0.17, -1.35],
    12: [-0.17, -1.35],
  };
  for (let i = 1; i < 11; i++) at[i] = [0.03 * (i % 2 ? 1 : -1), -1.58];
  at[7] = [0.08, -1.58];
  at[8] = [-0.08, -1.58];
  at[13] = up ? [0.24, -1.6] : [0.24, -1.08];
  at[15] = up ? [0.27, -1.85] : [0.27, -0.83];
  at[14] = [-0.24, -1.08];
  at[16] = [-0.27, -0.83];
  for (const [a, b] of [
    [15, 17],
    [15, 19],
    [15, 21],
    [16, 18],
    [16, 20],
    [16, 22],
  ])
    at[b] = [at[a][0], at[a][1] + (a === 15 && up ? -0.09 : 0.09)];
  for (const [side, x] of [
    [0, 0.09],
    [1, -0.09],
  ]) {
    at[23 + side] = [x, -0.9];
    at[25 + side] = [x, -0.48];
    at[27 + side] = [x, -0.07];
    at[29 + side] = [x, -0.02];
    at[31 + side] = [x * 1.2, 0];
  }
  const z = (i: number) => (i === 0 ? -0.1 : i > 30 ? -0.12 : 0);
  const world = Array.from({ length: 33 }, (_, i) => ({
    x: at[i][0],
    y: at[i][1] + 0.9,
    z: z(i),
    v: 1,
  }));
  const image = world.map((p) => ({ ...p, x: cx + p.x * 0.4, y: 0.9 + (p.y - 0.9) * 0.4 }));
  return { image, world, hands: { L: null, R: null } };
}
/** 在瀏覽器裡畫一張正方形的「照片」 */
async function usePhoto(page: Page, people: unknown[]) {
  await page.evaluate((v) => {
    (window as { __posePeople?: unknown }).__posePeople = v;
  }, people);
  await main(page).getByRole('button', { name: '從照片做姿勢' }).click();
  const dialog = page.getByRole('dialog', { name: '從照片做姿勢' });
  const url = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 400;
    const g = c.getContext('2d')!;
    g.fillStyle = '#88aacc';
    g.fillRect(0, 0, 400, 400);
    return c.toDataURL('image/png');
  });
  await dialog
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: 'a.png',
      mimeType: 'image/png',
      buffer: Buffer.from(url.split(',')[1], 'base64'),
    });
  return dialog;
}

test('F18、F19 從照片做姿勢，照片疊在人偶上', async ({ page }) => {
  const errors = await open(page);
  const before = (await doc(page)).figures[0];
  const dialog = await usePhoto(page, [standingPerson(0.5, true)]);
  await expect(dialog.getByTestId('photo-plan')).toBeVisible();
  await dialog.getByRole('button', { name: '用這個姿勢' }).click();
  await expect(dialog).toBeHidden();
  let d = await doc(page);
  expect(d.figures).toHaveLength(1);
  expect(d.figures[0].id).toBe(before.id);
  /* 舉高的是他的左手（面對面時在畫面右邊）；圓點疊在照片裡的手上 */
  const layer = page.getByTestId('pose-canvas').locator('xpath=..').getByTestId('photo-layer');
  await expect(layer).toBeVisible();
  const box = (await layer.boundingBox())!;
  const [l, r, head] = [
    await dot(page, 'handL'),
    await dot(page, 'handR'),
    await dot(page, 'head'),
  ];
  expect(l.y).toBeLessThan(head.y);
  expect(r.y).toBeGreaterThan(head.y);
  expect(Math.abs((l.x - box.x) / box.width - (0.5 + 0.27 * 0.4))).toBeLessThan(0.04);
  expect(Math.abs((r.y - box.y) / box.height - (0.9 - 0.83 * 0.4))).toBeLessThan(0.04);
  /* 轉開鏡頭就藏起來，按一下回到照片的角度 */
  await canvas(page).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(layer).toBeHidden();
  await page.getByRole('button', { name: '回到照片的角度' }).first().click();
  await expect(layer).toBeVisible();
  await main(page).getByRole('button', { name: '拿掉照片' }).click();
  await expect(layer).toBeHidden();
  await page.keyboard.press('ControlOrMeta+z');
  d = await doc(page);
  expect(d.figures[0].joints).toEqual(before.joints);
  expect(errors).toEqual([]);
});

test('F18 照片裡兩個人：選一個或全部放進來；只疊照片不改姿勢', async ({ page }) => {
  const errors = await open(page);
  const people = [standingPerson(0.3, false), standingPerson(0.7, true)];
  let dialog = await usePhoto(page, people);
  await dialog.getByRole('button', { name: '只疊照片，不改姿勢' }).click();
  expect((await doc(page)).figures[0].pose).toBe('contrapposto');
  await expect(main(page).getByRole('button', { name: '拿掉照片' })).toBeVisible();
  dialog = await usePhoto(page, people);
  await pick(page, '用哪一個人', '全部');
  await dialog.getByRole('button', { name: '用這個姿勢' }).click();
  const d = await doc(page);
  expect(d.figures).toHaveLength(2);
  const gap = Math.hypot(d.figures[1].x - d.figures[0].x, d.figures[1].z - d.figures[0].z);
  /* 照片裡相隔 1 公尺；標準的人偶和照片裡的人差不多高 */
  expect(gap).toBeGreaterThan(80);
  expect(gap).toBeLessThan(130);
  expect(errors).toEqual([]);
});

test('F18 用鏡頭拍：倒數完拍一張', async ({ page }) => {
  /* 用畫布當鏡頭 */
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 480;
      const g = c.getContext('2d')!;
      setInterval(() => {
        g.fillStyle = `hsl(${(Date.now() / 20) % 360} 50% 50%)`;
        g.fillRect(0, 0, 640, 480);
      }, 60);
      return c.captureStream(15);
    };
  });
  const errors = await open(page);
  await page.evaluate(
    (v) => {
      (window as { __posePeople?: unknown }).__posePeople = v;
    },
    [standingPerson(0.5, false)],
  );
  await main(page).getByRole('button', { name: '從照片做姿勢' }).click();
  const dialog = page.getByRole('dialog', { name: '從照片做姿勢' });
  await dialog.getByRole('button', { name: '用鏡頭拍' }).click();
  await dialog.getByText('3 秒').click();
  await dialog.getByRole('button', { name: '拍一張' }).click();
  await expect(dialog.getByTestId('photo-plan')).toBeVisible({ timeout: 15_000 });
  await expect(dialog.getByAltText('放進來的照片')).toBeVisible();
  expect(errors).toEqual([]);
});

test('F20 女性與男性的體型；存下自己的體型，重新整理還在', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '人物');
  await main(page).getByRole('button', { name: '女性', exact: true }).click();
  const body = (await doc(page)).figures[0].body;
  await page.getByRole('button', { name: '我的體型' }).first().click();
  await page.getByRole('button', { name: '存下現在的體型' }).click();
  await nextStep(page);
  await main(page).getByRole('button', { name: '男性', exact: true }).click();
  expect((await doc(page)).figures[0].body).not.toEqual(body);
  await page.waitForTimeout(800);
  await page.reload();
  await page.waitForFunction(() => (window.__pose as Hook | undefined)?.stage());
  await tab(page, '人物');
  await page.getByRole('button', { name: '用這個體型' }).click();
  expect((await doc(page)).figures[0].body).toEqual(body);
  expect(errors).toEqual([]);
});

test('F12 常用的五個角度；左右相反的也存一份', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => (window.__pose as Hook).edit((d) => Object.assign(d, { long: 256 })));
  await tab(page, '匯出');
  await page.getByRole('button', { name: '選常用的五個角度' }).click();
  await main(page).getByRole('switch', { name: '左右相反的也存一份' }).click();
  await main(page).getByRole('button', { name: '匯出 PNG', exact: true }).click();
  const all = main(page).getByRole('button', { name: /ZIP/ });
  await expect(all).toBeVisible({ timeout: 40_000 });
  const zip = unzipSync(new Uint8Array(await bytesOf(await download(page, () => all.click()))));
  const names = Object.keys(zip);
  expect(names).toHaveLength(10);
  expect(names.filter((n) => n.includes('左右相反'))).toHaveLength(5);
  /* 正面：左右相反的那張就是把原來的翻過來 */
  await page.getByRole('button', { name: '只要現在的角度' }).click();
  await pick(page, '格式', '骨架 JSON');
  await main(page).getByRole('button', { name: '匯出 骨架 JSON', exact: true }).click();
  await expect(all).toBeVisible({ timeout: 40_000 });
  const two = unzipSync(new Uint8Array(await bytesOf(await download(page, () => all.click()))));
  const points = Object.entries(two)
    .sort(([a], [b]) => a.length - b.length)
    .map(([, v]) => JSON.parse(Buffer.from(v).toString()).people[0].pose_keypoints_2d as number[]);
  expect(points).toHaveLength(2);
  /* 右手腕（4）換成左手腕（7） */
  expect(points[1][7 * 3]).toBeCloseTo(192 - points[0][4 * 3], 0);
  expect(points[1][7 * 3 + 1]).toBeCloseTo(points[0][4 * 3 + 1], 0);
  expect(errors).toEqual([]);
});

test('F21 木頭人偶換成人體；肌肉、脂肪、胸部只有人體才有', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '人物');
  await expect(main(page).getByRole('slider', { name: '肌肉' })).toHaveCount(0);
  await pick(page, '看起來像', '人體');
  expect((await doc(page)).flesh).toBe('human');
  for (const name of ['肌肉', '脂肪', '胸部'])
    await expect(main(page).getByRole('slider', { name })).toBeVisible();
  await main(page).getByRole('slider', { name: '脂肪' }).focus();
  await page.keyboard.press('End');
  expect((await doc(page)).figures[0].body.fat).toBeGreaterThan(120);
  await main(page)
    .getByRole('button', { name: '復原' })
    .or(page.getByLabel('復原'))
    .first()
    .click();
  expect((await doc(page)).figures[0].body.fat).toBe(100);
  await pick(page, '看起來像', '木頭人偶');
  await expect(main(page).getByRole('slider', { name: '肌肉' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('F21 人體存成線稿，和木頭人偶不一樣', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => {
    const p = window.__pose as Hook;
    p.edit((d) => Object.assign(d, { long: 256 }));
    p.patchView({ kinds: ['line'], tab: 'output' });
  });
  const wood = readPng(await save(page, '匯出 PNG'));
  await page.evaluate(() =>
    (window.__pose as Hook).edit((d) => Object.assign(d, { flesh: 'human' })),
  );
  const human = readPng(await save(page, '匯出 PNG'));
  const dark = (v: ReturnType<typeof readPng>) =>
    [...v.colors].reduce((n, [k, c]) => n + (Number(k.split(',')[0]) < 128 ? c : 0), 0);
  expect(dark(human)).toBeGreaterThan(200);
  expect(Math.abs(dark(human) - dark(wood))).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

test('F22、F24 現成的動作：會播、暫停；存成 GIF、一格一張', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '動畫');
  await main(page).getByRole('button', { name: '拍手', exact: true }).click();
  expect((await doc(page)).film.motion).toBe('clap');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const play = main(page)
    .getByRole('button', { name: /播放|暫停/ })
    .first();
  await expect(play).toBeVisible();
  /* 整個人的姿勢沒有被動畫改掉 */
  expect((await doc(page)).figures[0].pose).toBe('contrapposto');
  await tab(page, '匯出');
  await main(page).getByRole('radio', { name: '動畫', exact: true }).click();
  await page.evaluate(() =>
    (window.__pose as Hook).edit((d) => Object.assign(d, { backdrop: false })),
  );
  await pick(page, '格式', 'GIF');
  const gif = await save(page, '匯出 GIF');
  expect(Buffer.from(gif.slice(0, 6)).toString()).toBe('GIF89a');
  expect([gif[6] + gif[7] * 256, gif[8] + gif[9] * 256]).toEqual([480, 640]);
  await pick(page, '格式', '連番 PNG');
  const zip = unzipSync(await save(page, '匯出 連番 PNG'));
  /* 0.9 秒、每秒 20 格 */
  expect(Object.keys(zip).filter((n) => n.endsWith('.png'))).toHaveLength(18);
  expect(readPng(Object.values(zip)[0]).corner[3]).toBe(0);
  expect(errors).toEqual([]);
});

test('F23 接自己的姿勢：加、改時間、擺回去、從我的姿勢加；重新整理還在', async ({ page }) => {
  const errors = await open(page);
  await apply(page, 'salute');
  await page.getByRole('button', { name: '我的姿勢' }).first().click();
  await page.getByRole('button', { name: '存下現在的樣子' }).click();
  await page.getByLabel('名稱', { exact: true }).fill('隊長敬禮');
  await nextStep(page);
  await tab(page, '動畫');
  await main(page).getByRole('radio', { name: '接自己的姿勢' }).click();
  const add = main(page).getByRole('button', { name: '把現在的姿勢接在後面' });
  await add.click();
  await nextStep(page);
  await apply(page, 'kick-high');
  await add.click();
  const steps = async () => (await doc(page)).film.steps;
  expect((await steps()).map((s) => s.figures[0].pose)).toEqual(['salute', 'kick-high']);
  await main(page).getByRole('spinbutton', { name: '停在這個姿勢' }).fill('2');
  await page.keyboard.press('Enter');
  expect((await steps())[1].stay).toBe(2);
  await main(page).getByTestId('film-steps').getByText('1. 敬禮').click();
  await main(page).getByRole('button', { name: '把人偶擺成這個' }).click();
  expect((await doc(page)).figures[0].pose).toBe('salute');
  await main(page).getByRole('combobox', { name: '接上「我的姿勢」' }).click();
  await page.getByRole('option', { name: '隊長敬禮' }).click();
  expect(await steps()).toHaveLength(3);
  await expect(main(page).getByText(/一輪 4.6 秒/)).toBeVisible();
  await expect(page.getByText(/已自動儲存/)).toBeVisible();
  await page.waitForTimeout(800);
  await page.reload();
  await page.waitForFunction(() => (window.__pose as Hook | undefined)?.stage());
  expect(await steps()).toHaveLength(3);
  expect(errors).toEqual([]);
});

test('F01 新的五類都有姿勢，搜尋「瑜伽」找得到', async ({ page }) => {
  const errors = await open(page);
  const tags = group(page, '範本分類');
  for (const [tag, name] of [
    ['躺與趴', /仰躺/],
    ['運動與瑜伽', /樹式/],
    ['舞蹈', /芭蕾/],
    ['英雄與電影感', /往前飛/],
    ['時尚', /走秀|伸展台/],
  ] as const) {
    await tags.getByRole('radio', { name: tag, exact: true }).click();
    await expect(page.getByRole('button', { name }).first(), tag).toBeVisible();
  }
  await tags.getByRole('radio', { name: '全部', exact: true }).click();
  await page.getByLabel('找姿勢').fill('瑜伽');
  await page.getByRole('button', { name: /樹式/ }).click();
  expect((await doc(page)).figures[0].pose).toBe('yoga-tree');
  expect(errors).toEqual([]);
});

test('F25 三個角度一起看：都有畫、跟著姿勢變、按一張轉過去', async ({ page }) => {
  const errors = await open(page);
  const sides = page.getByTestId('three-sides');
  await expect(sides).toHaveCount(0);
  const toggle = page.getByRole('button', { name: '三個角度一起看' });
  await toggle.click();
  const shots = () =>
    sides
      .locator('canvas')
      .evaluateAll((list) => list.map((c) => (c as HTMLCanvasElement).toDataURL()));
  await expect.poll(async () => new Set(await shots()).size).toBe(3);
  await page.waitForTimeout(300);
  const before = await shots();
  await apply(page, 'kick-high');
  await expect.poll(async () => (await shots()).filter((v, i) => v !== before[i]).length).toBe(3);
  await sides.getByRole('button', { name: '轉到側面' }).click();
  expect(Math.abs((await look(page)).yaw)).toBeCloseTo(90, 0);
  await toggle.click();
  await expect(sides).toHaveCount(0);
  expect(errors).toEqual([]);
});

/* 3D 畫面每台機器畫出來不一樣，遮住，只比介面 */
visualTests(ID, async (page) => {
  await page.waitForFunction(() => (window.__pose as Hook | undefined)?.stage());
  await page.addStyleTag({
    content: '[data-testid=pose-canvas],[data-testid=pose-thumb]{opacity:0!important}',
  });
});
