/**
 * 2.5D 動態立繪：still2rig-psd 的圖層（規格 1.16）的端對端測試。
 * 讀入程式畫的 still2rig-psd 風格 PSD（tests/helpers/animeRigStill2rig.ts）：
 * - 綁定與診斷（分開的手臂、表情圖層、隱藏的「手放在身前」）、圖層清單的角色、「表情圖層」區塊、姿勢待機預設開；
 * - 手臂：手臂高度、身體傾斜、「手放在身前」換圖（兩張不會同時出現）、姿勢待機時手臂會動；
 * - 表情：畫好的表情（生氣、笑臉）、成對的嘴、臉紅的強度、復原；
 * - 設定 JSON 的 extra 與 auto.act、存起來重新讀入時還原；沒有這些圖層的 PSD 不出現區塊；390 寬沒有橫向捲動。
 */
import { readFileSync } from 'node:fs';
import { type Download, expect, type Page, test } from '@playwright/test';
import { decodePng } from '../../src/core/decode/png';
import { getTool, outputDir } from '../../src/registry';
import { fingerprint } from '../../src/tools/anime-rig/runtime';
import { rigTestPsdBytes } from '../helpers/animeRig';
import { rigTestPsdWithOverlays, S2_COLORS, still2rigPsdBytes } from '../helpers/animeRigStill2rig';

const URL = `/${outputDir(getTool('anime-rig') ?? { id: 'anime-rig', status: 'next' })}/`;
const PSD = still2rigPsdBytes();
const PSD_ID = fingerprint(PSD);
const NAME = 'still2rig.psd';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '2.5D 動態立繪' })).toBeVisible();
  return errors;
}

async function loadPsd(page: Page, bytes: Uint8Array = PSD, name = NAME) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '開啟 PSD' }).first().click();
  await (await chooser).setFiles({
    name,
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(bytes),
  });
  await expect(page.getByTestId('status-text')).toHaveText(`已讀入 ${name}`, { timeout: 30_000 });
}

type RigState = {
  model: { id: string; name: string; layers: number } | null;
  params: Record<string, number>;
  extra: Record<string, number>;
  auto: Record<string, boolean>;
  frame: Record<string, number> | null;
  unsaved: boolean;
};

const state = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { __animeRig: { state(): unknown } }).__animeRig.state(),
  ) as Promise<RigState>;

const centers = (page: Page) =>
  page.evaluate(() =>
    (
      window as unknown as { __animeRig: { centers(): Record<string, [number, number]> } }
    ).__animeRig.centers(),
  );

/** 預覽停在決定性的姿勢，等兩個畫面 */
async function still(page: Page) {
  await page.evaluate(async () => {
    (window as unknown as { __animeRig: { still(): void } }).__animeRig.still();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

const settings = (page: Page) => page.getByRole('complementary', { name: '設定' });

async function readDownload(d: Download): Promise<Uint8Array> {
  return new Uint8Array(readFileSync(await d.path()));
}

/** 儲存 PNG（靜止的姿勢）並數每種顏色（± 6）的像素 */
async function snapshot(page: Page) {
  await still(page);
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: '儲存 PNG' }).first().click();
  const img = decodePng(await readDownload(await dl));
  const count = (c: readonly number[]) => {
    let n = 0;
    for (let i = 0; i < img.rgba.length; i += 4) {
      if (img.rgba[i + 3] < 250) continue;
      if (
        Math.abs(img.rgba[i] - c[0]) <= 6 &&
        Math.abs(img.rgba[i + 1] - c[1]) <= 6 &&
        Math.abs(img.rgba[i + 2] - c[2]) <= 6
      )
        n++;
    }
    return n;
  };
  /** 條件符合的像素數（不看透明度：半透明疊在臉上的眼淚用） */
  const where = (f: (r: number, g: number, b: number) => boolean) => {
    let n = 0;
    for (let i = 0; i < img.rgba.length; i += 4)
      if (img.rgba[i + 3] && f(img.rgba[i], img.rgba[i + 1], img.rgba[i + 2])) n++;
    return n;
  };
  const at = (x: number, y: number) =>
    Array.from(img.rgba.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 4));
  return { count, where, at };
}

async function setNumber(page: Page, selector: string, value: number) {
  const input = settings(page).locator(selector).getByRole('spinbutton');
  await input.fill(String(value));
  await input.press('Enter');
}

test('讀入 still2rig-psd 的 PSD：手臂、表情圖層、診斷、圖層清單、姿勢待機預設開', async ({
  page,
}) => {
  const errors = await open(page);
  await loadPsd(page);
  const s = await state(page);
  expect(s.model?.id).toBe(PSD_ID);
  expect(s.auto.act).toBe(true);
  const info = page.getByTestId('rig-info');
  await expect(info).toContainText(
    '分開的手臂（arm_right／arm_left）：2 隻，以肩膀為軸轉；手放在身前：有',
  );
  await expect(info).toContainText('表情圖層（still2rig-psd）');
  await expect(info).toContainText('笑眼');
  await expect(info).not.toContainText('未分類');
  const layers = page.getByRole('list', { name: '圖層（上面在後、下面在前）' });
  await expect(layers.locator('[data-layer="3:arm_right"]')).toContainText('手臂（分開） · 左');
  await expect(layers.locator('[data-layer="5:arm_right_front"]')).toContainText('手放在身前 · 左');
  await expect(layers.locator('[data-layer="31:eye_smile_l"]')).toContainText('笑眼 · 左');
  await expect(layers.locator('[data-layer="19:blush"]')).toContainText('臉紅');
  await expect(layers.locator('[data-layer="7:sleeve"]')).toContainText('袖子');
  /* 表情圖層的區塊：有畫的表情可以按，沒有的停用 */
  const expr = settings(page).locator('[data-section="expression"]');
  await expect(expr.locator('[data-expression="joy"]')).toBeEnabled();
  await expect(expr.locator('[data-expression="angry"]')).toBeEnabled();
  await expect(expr.locator('[data-expression="sad"]')).toBeDisabled();
  /* 停用的原因寫在區塊裡（看得到），按鈕以 aria-describedby 連過去 */
  const missing = expr.getByTestId('expressions-missing');
  await expect(missing).toHaveText(
    '害羞、難過、驚訝、慌張、鄙視眼：這個 PSD 沒有這些表情的畫，不能按。',
  );
  await expect(expr.locator('[data-expression="sad"]')).toHaveAttribute(
    'aria-describedby',
    (await missing.getAttribute('id')) ?? '',
  );
  await expect(expr.locator('[data-expression="joy"]')).not.toHaveAttribute('aria-describedby');
  await expect(expr.locator('[data-expression="neutral"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(expr.locator('[data-extra="blush"]')).toBeVisible();
  await expect(expr.locator('[data-extra="eyeSad"]')).toHaveCount(0);
  await expect(settings(page).getByRole('switch', { name: '手放在身前' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('手臂：手臂高度舉起、身體傾斜時反方向轉、「手放在身前」換圖（不會同時出現）', async ({
  page,
}) => {
  await open(page);
  await loadPsd(page);
  await still(page);
  const rest = await centers(page);
  /* 手臂高度 1：畫面左邊的手臂往左上（舉離身體） */
  await setNumber(page, '[data-param="armY"]', 1);
  await still(page);
  const up = await centers(page);
  expect(up['3:arm_right'][0]).toBeLessThan(rest['3:arm_right'][0] - 3);
  expect(up['3:arm_right'][1]).toBeLessThan(rest['3:arm_right'][1]);
  expect(up['4:arm_left'][0]).toBeGreaterThan(rest['4:arm_left'][0] + 3);
  /* 上身不動（分開的手臂才轉） */
  expect(up['2:topwear']).toEqual(rest['2:topwear']);
  await setNumber(page, '[data-param="armY"]', 0);
  /* 身體傾斜：手臂往反方向轉 65%（垂著），比單純跟著身體轉的位置更靠右（畫面左邊的手臂垂在肩膀下） */
  await setNumber(page, '[data-param="body"]', 1);
  await still(page);
  const tilt = await centers(page);
  const ab = 0.028;
  const [cx, cy] = rest['3:arm_right'];
  const follow = 255.5 + (cx - 255.5) * Math.cos(ab) - (cy - 512) * Math.sin(ab);
  expect(tilt['2:topwear'][0] - rest['2:topwear'][0]).toBeGreaterThan(2);
  expect(tilt['3:arm_right'][0]).toBeGreaterThan(follow + 0.5);
  await setNumber(page, '[data-param="body"]', 0);
  /* 手放在身前 */
  let shot = await snapshot(page);
  expect(shot.count(S2_COLORS.arm)).toBeGreaterThan(500);
  expect(shot.count(S2_COLORS.frontArm)).toBe(0);
  await settings(page).getByRole('switch', { name: '手放在身前' }).click();
  expect((await state(page)).extra.armFront).toBe(1);
  shot = await snapshot(page);
  expect(shot.count(S2_COLORS.arm)).toBe(0);
  expect(shot.count(S2_COLORS.frontArm)).toBeGreaterThan(500);
  /* 播放中切換：畫面上不會同時出現兩種手臂（姿勢待機關掉，免得它選「手放在身前」的姿勢） */
  await settings(page).getByRole('switch', { name: '姿勢待機' }).click();
  await page.getByRole('button', { name: '播放' }).first().click();
  await settings(page).getByRole('switch', { name: '手放在身前' }).click();
  expect((await state(page)).extra.armFront).toBe(0);
  const canvas = page.getByTestId('rig-canvas');
  const both: number[][] = [];
  for (let i = 0; i < 8; i++) {
    const img = decodePng(new Uint8Array(await canvas.screenshot()));
    let a = 0;
    let f = 0;
    for (let k = 0; k < img.rgba.length; k += 4) {
      const near = (c: readonly number[]) =>
        Math.abs(img.rgba[k] - c[0]) <= 4 &&
        Math.abs(img.rgba[k + 1] - c[1]) <= 4 &&
        Math.abs(img.rgba[k + 2] - c[2]) <= 4;
      if (near(S2_COLORS.arm)) a++;
      else if (near(S2_COLORS.frontArm)) f++;
    }
    both.push([a, f]);
  }
  expect(both.filter(([a, f]) => a > 100 && f > 100)).toEqual([]);
  expect(both.at(-1)?.[0]).toBeGreaterThan(100);
  /* 復原：手放在身前回來 */
  await page.getByTestId('model-name').click();
  await page.keyboard.press('Control+z');
  expect((await state(page)).extra.armFront).toBe(1);
});

test('表情：生氣、笑臉、成對的嘴、臉紅的強度；一般', async ({ page }) => {
  await open(page);
  await loadPsd(page);
  const expr = settings(page).locator('[data-section="expression"]');
  let shot = await snapshot(page);
  expect(shot.count(S2_COLORS.iris)).toBeGreaterThan(200);
  expect(shot.count(S2_COLORS.angry)).toBe(0);
  expect(shot.count(S2_COLORS.smile)).toBe(0);
  /* 生氣：畫好的眼睛取代一般的眼睛與眉毛；閉上的嘴是嘴角下垂 */
  await expr.locator('[data-expression="angry"]').click();
  await expect(expr.locator('[data-expression="angry"]')).toHaveAttribute('aria-pressed', 'true');
  shot = await snapshot(page);
  expect(shot.count(S2_COLORS.angry)).toBeGreaterThan(200);
  expect(shot.count(S2_COLORS.iris)).toBe(0);
  expect(shot.count(S2_COLORS.brow)).toBe(0);
  expect(shot.count(S2_COLORS.frown)).toBeGreaterThan(20);
  expect(shot.count(S2_COLORS.mouth)).toBe(0);
  /* 閉著眼：換成閉眼的圖、眉毛出現 */
  await setNumber(page, '[data-param="eyeOpenL"]', 0);
  shot = await snapshot(page);
  expect(shot.count(S2_COLORS.close)).toBeGreaterThan(20);
  expect(shot.count(S2_COLORS.brow)).toBeGreaterThan(20);
  await setNumber(page, '[data-param="eyeOpenL"]', 1);
  /* 笑臉：笑眼、笑著閉上的嘴；張嘴時換成笑嘴 */
  await expr.locator('[data-expression="joy"]').click();
  expect((await state(page)).extra).toMatchObject({
    eyeSmile: 1,
    blush: 0.25,
    mouthLaugh: 1,
    eyeAngry: 0,
  });
  shot = await snapshot(page);
  expect(shot.count(S2_COLORS.smile)).toBeGreaterThan(100);
  expect(shot.count(S2_COLORS.iris)).toBe(0);
  expect(shot.count(S2_COLORS.smileClose)).toBeGreaterThan(20);
  expect(shot.count(S2_COLORS.laugh)).toBe(0);
  await setNumber(page, '[data-param="mouthOpen"]', 1);
  shot = await snapshot(page);
  expect(shot.count(S2_COLORS.laugh)).toBeGreaterThan(200);
  expect(shot.count(S2_COLORS.smileClose)).toBe(0);
  expect(shot.count(S2_COLORS.mouth)).toBe(0);
  await setNumber(page, '[data-param="mouthOpen"]', 0);
  /* 臉紅的強度：0 → 1，臉頰變紅 */
  await setNumber(page, '[data-extra="blush"]', 0);
  shot = await snapshot(page);
  const cheek0 = shot.at(200, 200);
  await setNumber(page, '[data-extra="blush"]', 1);
  shot = await snapshot(page);
  const cheek1 = shot.at(200, 200);
  expect(cheek1[1]).toBeLessThan(cheek0[1] - 30);
  await expect(expr.locator('[data-expression="joy"]')).toHaveAttribute('aria-pressed', 'false');
  /* 一般：全部回到 0 */
  await expr.locator('[data-expression="neutral"]').click();
  expect(Object.values((await state(page)).extra).every((v) => v === 0)).toBe(true);
  shot = await snapshot(page);
  expect(shot.count(S2_COLORS.iris)).toBeGreaterThan(200);
  /* 重設數值也把表情歸零 */
  await expr.locator('[data-expression="angry"]').click();
  await settings(page).getByRole('button', { name: '重設數值' }).click();
  expect((await state(page)).extra.eyeAngry).toBe(0);
});

test('眼淚：強度的一半時只顯露上半（汗、生氣符號的動態見單元測試）', async ({ page }) => {
  await open(page);
  await loadPsd(page);
  const expr = settings(page).locator('[data-section="expression"]');
  /* 眼淚是藍的、臉是膚色：藍比紅多的像素就是眼淚（半透明也算） */
  const tearPixels = async (v: number) => {
    await setNumber(page, '[data-extra="tears"]', v);
    return (await snapshot(page)).where((r, _g, b) => b > r + 20);
  };
  const base = await tearPixels(0);
  const full = (await tearPixels(1)) - base;
  const half = (await tearPixels(0.5)) - base;
  expect(full).toBeGreaterThan(60);
  expect(half).toBeGreaterThan(full * 0.2);
  expect(half).toBeLessThan(full * 0.75);
  await expect(expr.locator('[data-extra="sweat"]')).toBeVisible();
});

test('診斷：只有一邊有「手放在身前」、找不到肩膀的手臂、照舊一直顯示的表情圖層、會擺動的小物', async ({
  page,
}) => {
  await open(page);
  const tiny = (x: number, y: number) =>
    x >= 380 && x < 384 && y >= 300 && y < 304
      ? ([235, 200, 180, 255] as [number, number, number, number])
      : null;
  await loadPsd(
    page,
    still2rigPsdBytes({ omit: ['arm_left_front'], paint: { arm_left: tiny } }),
    'one-side.psd',
  );
  const info = page.getByTestId('rig-info');
  await expect(info).toContainText(
    '分開的手臂（arm_right／arm_left）：1 隻，以肩膀為軸轉；手放在身前：有',
  );
  await expect(info).toContainText('「手臂（分開） · 右」太小，找不到肩膀：不轉，照畫的顯示。');
  await expect(info).toContainText('會擺動的小物：袖子、髮帶、領結');
  /* 一般的 PSD 加上單獨的 blush、tears、sweat、anger_mark：照舊一直顯示 */
  await loadPsd(page, rigTestPsdBytes(rigTestPsdWithOverlays()), 'overlays.psd');
  await expect(info).toContainText(
    '汗（sweat）：照舊一直顯示（要用強度控制，PSD 需要有表情的眼或嘴圖層）',
  );
  await expect(info).toContainText('臉紅（blush）：照舊一直顯示');
  await expect(info).toContainText('眼淚（tears）：照舊一直顯示');
  await expect(info).toContainText('生氣符號（anger_mark）：照舊一直顯示');
  /* 照舊一直顯示的不算未分類（改名也不會變） */
  await expect(info).toContainText('未分類的圖層 1 個：ribbon（');
  const layers = page.getByRole('list', { name: '圖層（上面在後、下面在前）' });
  await expect(layers.locator('[data-layer$=":anger-mark"]')).toContainText(
    '生氣符號 → 照舊一直顯示，跟著頭部',
  );
  await expect(layers.locator('[data-layer$=":sweat"]')).toContainText('汗 → 照舊一直顯示');
  await expect(layers.locator('[data-layer$=":ribbon"]')).toContainText('未分類 → 跟著頭部');
  await expect(settings(page).locator('[data-section="expression"]')).toHaveCount(0);
});

test('只有一邊有「手放在身前」：換過去時另一邊照常顯示一般的手臂', async ({ page }) => {
  await open(page);
  await loadPsd(page, still2rigPsdBytes({ omit: ['arm_left_front'] }), 'one-side.psd');
  await expect(page.getByTestId('rig-info')).toContainText(
    '只有左邊有「手放在身前」的圖：換過去時右邊照常顯示一般的手臂。',
  );
  await settings(page).getByRole('switch', { name: '手放在身前' }).click();
  const shot = await snapshot(page);
  expect(shot.count(S2_COLORS.frontArm)).toBeGreaterThan(300);
  expect(shot.count(S2_COLORS.arm)).toBeGreaterThan(300);
});

test('姿勢待機：開著時頭與手臂停一下再換姿勢；關掉後隨機動作照舊', async ({ page }) => {
  await open(page);
  await loadPsd(page);
  const samples: number[] = [];
  for (let i = 0; i < 12; i++) {
    samples.push((await centers(page))['3:arm_right'][0]);
    await page.waitForTimeout(250);
  }
  expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(0.5);
  const act = settings(page).getByRole('switch', { name: '姿勢待機' });
  await expect(act).toBeChecked();
  await act.click();
  expect((await state(page)).auto.act).toBe(false);
});

test('設定 JSON：extra 與 auto.act；儲存後重新讀入同一個 PSD 還原', async ({ page }) => {
  await open(page);
  await loadPsd(page);
  const expr = settings(page).locator('[data-section="expression"]');
  await expr.locator('[data-expression="angry"]').click();
  await settings(page).getByRole('switch', { name: '姿勢待機' }).click();
  const dl = page.waitForEvent('download');
  await settings(page).getByRole('button', { name: '匯出設定 JSON' }).click();
  const json = JSON.parse(new TextDecoder().decode(await readDownload(await dl)));
  expect(json.auto.act).toBe(false);
  expect(json.extra).toEqual({
    eyeSmile: 0,
    eyeSmileL: 0,
    eyeSmileR: 0,
    eyeAngry: 1,
    mouthLaugh: 0,
    mouthRound: 0,
    mouthFrown: 1,
    blush: 0,
    tears: 0,
    sweat: 0,
    angerMark: 0,
    armFront: 0,
  });
  await page.keyboard.press('Control+s');
  await expect(page.getByTestId('status-text')).toHaveText('已把這個模型的調整儲存到瀏覽器。');
  await page.reload();
  await loadPsd(page);
  const s = await state(page);
  expect(s.extra.eyeAngry).toBe(1);
  expect(s.auto.act).toBe(false);
  expect(s.unsaved).toBe(false);
});

test('沒有 still2rig-psd 圖層的 PSD：沒有「表情圖層」區塊與「手放在身前」，姿勢待機預設關、JSON 不寫', async ({
  page,
}) => {
  await open(page);
  await loadPsd(page, rigTestPsdBytes(), 'test-avatar.psd');
  await expect(settings(page).locator('[data-section="expression"]')).toHaveCount(0);
  await expect(settings(page).getByRole('switch', { name: '手放在身前' })).toHaveCount(0);
  const act = settings(page).getByRole('switch', { name: '姿勢待機' });
  await expect(act).not.toBeChecked();
  const dl = page.waitForEvent('download');
  await settings(page).getByRole('button', { name: '匯出設定 JSON' }).click();
  const json = JSON.parse(new TextDecoder().decode(await readDownload(await dl)));
  expect(json.extra).toBeUndefined();
  expect(json.auto.act).toBeUndefined();
  /* 一般的 PSD 也能開姿勢待機（開著時才寫進 JSON） */
  await act.click();
  const dl2 = page.waitForEvent('download');
  await settings(page).getByRole('button', { name: '匯出設定 JSON' }).click();
  const json2 = JSON.parse(new TextDecoder().decode(await readDownload(await dl2)));
  expect(json2.auto.act).toBe(true);
});

test('390 寬：表情圖層的區塊沒有橫向捲動', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await open(page);
  await loadPsd(page);
  await settings(page).locator('[data-section="expression"]').scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
