/**
 * 影片動作捕捉（F01～F23）。規格：docs/refactor/specs/motion-capture.md 第 6 節。
 * 不下載辨識的模型：window.__motionTracker 直接給每一格的關節點（把附的動作「拍」成的）。
 */

import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
// 只要 window.__motionTracker 的型別
import type {} from '@/tools/motion-capture/capture';
import { sampleClip } from '@/tools/motion-capture/samples';
import { filmClip } from '../helpers/motionTake';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { tinyVrm } from '../helpers/tinyVrm';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'motion-capture';
test.describe.configure({ timeout: 60_000 });
/** 320 × 180、3 秒 */
const FILM = readFileSync(new URL('./fixtures/video-anim-clip.webm', import.meta.url));

const main = (page: Page) => page.getByRole('main');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const pick = (page: Page, group: string, item: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name: item, exact: true })
    .click();
const spin = async (page: Page, name: string, value: number) => {
  const box = main(page).getByRole('spinbutton', { name }).first();
  await box.fill(String(value));
  await box.press('Enter');
};
const length = (page: Page) => page.getByTestId('motion-length');

async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await expect(page.getByTestId('motion-canvas')).toBeVisible();
  return errors;
}
/** 假的辨識：一格一格照附的動作給 */
async function fakeTracker(page: Page, id: 'wave' | 'dance', ms = 0) {
  const { frames } = filmClip(sampleClip(id), undefined, 320 / 180);
  await page.addInitScript(
    ({ list, wait }) => {
      let n = 0;
      window.__motionTracker = {
        next: () => {
          const until = performance.now() + wait;
          while (performance.now() < until);
          return list[n++ % list.length]!;
        },
      };
    },
    { list: frames, wait: ms },
  );
}
const addFilm = (page: Page) =>
  page
    .locator('input[type=file][accept*="video"]')
    .setInputFiles({ name: '跳舞.webm', mimeType: 'video/webm', buffer: FILM });
const addVrm = (page: Page, buffer = Buffer.from(tinyVrm())) =>
  page
    .locator('input[type=file][accept*="vrm"]')
    .setInputFiles({ name: '方塊人.vrm', mimeType: 'application/octet-stream', buffer });
async function small(page: Page) {
  await tab(page, '匯出');
  await spin(page, '長邊', 160);
}
async function make(page: Page, format: string): Promise<{ name: string; bytes: Buffer }> {
  await main(page).getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: format, exact: true }).click();
  await main(page)
    .getByRole('button', { name: `匯出 ${format}`, exact: true })
    .click();
  const link = main(page).getByRole('link', { name: '下載', exact: true });
  await expect(link).toBeVisible({ timeout: 45_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}
/** 四個角與中間那一直條有沒有畫到東西 */
function look(png: Buffer) {
  const chunks = parseChunks(new Uint8Array(png));
  const { width, height, colorType } = readIhdr(chunks);
  const data = chunks.filter((c) => c.type === 'IDAT').flatMap((c) => [...c.data]);
  const px = decodePixels(new Uint8Array(data), width, height, colorType);
  const a = (x: number, y: number) => px[(y * width + x) * 4 + 3]!;
  let solid = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i]! > 200) solid++;
  return { width, height, corner: a(1, 1), solid: solid / (width * height) };
}

test('F01 F16 附的動作換來換去會播，暫停、往前往後、復原', async ({ page }) => {
  const errors = await open(page);
  const chips = page.getByRole('group', { name: '附的動作' });
  await expect(chips.getByRole('button')).toHaveCount(7);
  await chips.getByRole('button', { name: '鞠躬', exact: true }).click();
  await tab(page, '動作');
  const bow = await length(page).textContent();
  await nextStep(page);
  await page.keyboard.press('Control+z');
  await expect(length(page)).not.toHaveText(bow!);
  await page.keyboard.press('Control+Shift+z');
  await expect(length(page)).toHaveText(bow!);
  await main(page).getByRole('button', { name: '暫停', exact: true }).click();
  await expect(main(page).getByRole('button', { name: '播放', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('F02 F04 F05 F08 放影片抓動作：進度、對照影片、整理的設定、重新整理還在', async ({ page }) => {
  await fakeTracker(page, 'wave');
  const errors = await open(page);
  await addFilm(page);
  await expect(page.getByTestId('film-still')).toBeVisible();
  await pick(page, '每秒幾格', '15 格');
  await spin(page, '從第幾秒', 0.5);
  await spin(page, '到第幾秒', 2.5);
  await main(page).getByRole('button', { name: '開始抓動作（30 格）' }).click();
  await expect(length(page)).toBeVisible({ timeout: 40_000 });
  /* 2 秒，頭尾重疊 0.5 秒 */
  await expect(length(page)).toHaveText('播一輪 1.47 秒。');
  await expect(page.getByTestId('compare')).toBeVisible();
  await main(page).getByRole('button', { name: '對照影片' }).click();
  await expect(page.getByTestId('compare')).toBeHidden();
  await expect(main(page).getByRole('switch', { name: '腳踩著時不滑' })).toBeVisible();
  await main(page).getByRole('switch', { name: '頭尾接起來' }).click();
  await expect(length(page)).toHaveText('播一輪 2.00 秒。');
  await expect(page.getByText(/已自動儲存/).first()).toBeVisible();
  await page.reload();
  await tab(page, '動作');
  await expect(length(page)).toHaveText('播一輪 2.00 秒。');
  await expect(main(page).getByRole('switch', { name: '腳踩著時不滑' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('F03 畫面裡有好幾個人時點一個', async ({ page }) => {
  await fakeTracker(page, 'wave');
  const f = filmClip(sampleClip('idle'), undefined, 320 / 180).frames[0]!;
  const move = (dx: number) => ({ ...f, image: f.image.map((s) => ({ ...s, x: s.x + dx })) });
  await page.addInitScript(
    (p) => {
      window.__motionPeople = p;
    },
    [move(-0.25), move(0.25)],
  );
  await open(page);
  await addFilm(page);
  await main(page).getByRole('button', { name: '選要跟著誰' }).click();
  const two = main(page).getByRole('button', { name: '第 2 個人' });
  await two.click();
  await expect(two).toHaveAttribute('aria-pressed', 'true');
  await expect(main(page).getByRole('button', { name: '第 1 個人' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('F05 抓到一半：到這裡就好會留下已經抓的，取消就什麼都不留', async ({ page }) => {
  await fakeTracker(page, 'wave', 60);
  await open(page);
  await addFilm(page);
  const start = main(page).getByRole('button', { name: /^開始抓動作/ });
  await start.click();
  await main(page).getByRole('button', { name: '取消', exact: true }).click();
  await expect(start).toBeVisible();
  await expect(page.getByText(/^抓好了/)).toHaveCount(0);
  await start.click();
  await main(page).getByRole('button', { name: '到這裡就好' }).click({ timeout: 30_000 });
  await expect(length(page)).toBeVisible({ timeout: 30_000 });
  const left = Number(/[\d.]+/.exec((await length(page).textContent())!)![0]);
  expect(left).toBeLessThan(2.4);
});

test('F02 沒有模型時先問要不要下載；不是影片會說', async ({ page }) => {
  await open(page);
  await addFilm(page);
  await expect(page.getByTestId('models-needed')).toContainText('MB');
  await page
    .locator('input[type=file][accept*="video"]')
    .setInputFiles({ name: 'a.mp4', mimeType: 'video/mp4', buffer: Buffer.from('不是影片') });
  await expect(main(page).getByRole('alert')).toBeVisible();
});

test('F07 F09 F10 剪頭尾、速度、左右相反、走動、鏡頭', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '動作');
  await main(page).getByRole('switch', { name: '頭尾接起來' }).click();
  const whole = await length(page).textContent();
  await spin(page, '速度', 50);
  await expect(length(page)).not.toHaveText(whole!);
  await spin(page, '從第幾秒', 0.2);
  await main(page).getByRole('switch', { name: '左右相反' }).click();
  await pick(page, '位置', '照影片走');
  await tab(page, '鏡頭');
  await pick(page, '範圍', '半身');
  await main(page).getByRole('switch', { name: '跟著人走' }).click();
  await main(page).getByRole('button', { name: '側面', exact: true }).click();
  await expect(main(page).getByRole('spinbutton', { name: '左右' })).toHaveValue(/^-?90$/);
  expect(errors).toEqual([]);
});

test('F11 F12 F13 VRM 角色：作者的條件、匯出透明的一格、重新整理還在；壞檔會說', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '角色');
  await addVrm(page, Buffer.from('不是模型'));
  await expect(main(page).getByRole('alert')).toBeVisible();
  await addVrm(page);
  const about = page.getByTestId('vrm-about');
  await expect(about).toContainText('方塊人');
  await expect(about).toContainText('不能商用');
  await expect(page.getByRole('radio', { name: '自己的 VRM 角色', exact: true })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await small(page);
  const one = await make(page, 'PNG');
  const p = look(one.bytes);
  expect([p.width, p.height]).toEqual([120, 160]);
  expect(p.corner).toBe(0);
  expect(p.solid).toBeGreaterThan(0.02);
  await page.reload();
  await tab(page, '角色');
  await expect(about).toContainText('方塊人', { timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('F17 F18 F19 人偶的動圖與影片：透明、格數、檔名', async ({ page }) => {
  const errors = await open(page);
  await small(page);
  await main(page).getByRole('textbox', { name: '檔名' }).fill('走路的人');
  const apng = await make(page, 'APNG');
  expect(apng.name).toBe('走路的人.png');
  const frames = parseChunks(apng.bytes).filter((c) => c.type === 'fcTL').length;
  expect(frames).toBeGreaterThan(10);
  expect(look(apng.bytes).corner).toBe(0);
  const webm = await make(page, 'WebM');
  expect(webm.name).toBe('走路的人.webm');
  expect(webm.bytes.readUInt32BE(0)).toBe(0x1a45dfa3);
  const gif = await make(page, 'GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  const zip = await make(page, '連番 PNG');
  const all = Object.keys(unzipSync(new Uint8Array(zip.bytes))).filter((n) => n.endsWith('.png'));
  expect(all).toHaveLength(frames);
  expect(errors).toEqual([]);
});

test('F06 用鏡頭錄一段：倒數、錄好後變成要抓的影片', async ({ page }) => {
  await page.addInitScript(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 160, height: 120 });
    const g = c.getContext('2d')!;
    let n = 0;
    setInterval(() => {
      n += 7;
      g.fillStyle = `hsl(${n} 80% 50%)`;
      g.fillRect(0, 0, 160, 120);
    }, 40);
    navigator.mediaDevices.getUserMedia = async () => c.captureStream(25);
  });
  const errors = await open(page);
  await main(page).getByRole('button', { name: '用鏡頭錄一段' }).click();
  const box = page.getByRole('dialog', { name: '用鏡頭錄一段' });
  await box.getByRole('radio', { name: '3 秒' }).click();
  await box.getByRole('button', { name: '開始錄' }).click();
  await expect(box.getByText('2 秒', { exact: true })).toBeVisible({ timeout: 15_000 });
  await box.getByRole('button', { name: '錄好了' }).click();
  await expect(box).toBeHidden();
  await expect(page.getByTestId('film-still')).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('F14 F15 看哪一種圖、手上的東西、底色', async ({ page }) => {
  const errors = await open(page);
  await small(page);
  const bare = look((await make(page, 'PNG')).bytes).solid;
  await tab(page, '角色');
  await main(page).getByRole('combobox', { name: '右手' }).click();
  await page.getByRole('option').nth(3).click();
  await main(page).getByRole('group', { name: '體型' }).getByRole('button').last().click();
  await tab(page, '匯出');
  expect(look((await make(page, 'PNG')).bytes).solid).not.toBe(bare);
  for (const kind of ['深度圖', '骨架', '線稿', '人偶']) await pick(page, '看哪一種圖', kind);
  await tab(page, '匯出');
  await main(page).getByRole('switch', { name: '有底色' }).click();
  await spin(page, '長邊', 160);
  const p = look((await make(page, 'PNG')).bytes);
  expect(p.corner).toBe(255);
  expect(errors).toEqual([]);
});

test('F20 F21 動作檔 BVH、VRMA；把姿勢送到人物姿勢參考', async ({ page, context }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  await pick(page, '要匯出什麼', '動作檔與姿勢');
  const save = () => main(page).getByRole('button', { name: '下載動作檔' }).click();
  const bvh = await download(page, save);
  expect(bvh.suggestedFilename()).toBe('走路.bvh');
  expect((await bytesOf(bvh)).toString()).toContain('HIERARCHY\nROOT Hips');
  await pick(page, '格式', 'VRMA');
  const vrma = await bytesOf(await download(page, save));
  expect(vrma.subarray(0, 4).toString()).toBe('glTF');
  const [next] = await Promise.all([
    context.waitForEvent('page'),
    main(page).getByRole('button', { name: '送到人物姿勢參考' }).click(),
  ]);
  await expect(next.getByRole('heading', { level: 1, name: '人物姿勢參考' })).toBeVisible();
  expect(errors).toEqual([]);
});

/* 3D 畫面每台機器畫出來不一樣，遮住，只比介面 */
visualTests(ID, async (page) => {
  await expect(page.getByTestId('motion-canvas')).toBeVisible();
  await main(page).getByRole('button', { name: '暫停', exact: true }).click();
  await main(page).getByRole('button', { name: '回到開頭' }).click();
  await page.addStyleTag({ content: '[data-testid=motion-canvas]{opacity:0!important}' });
});
