/**
 * 三視錯視立體產生器（建置產物 next|tools/three-view/）的端對端測試（WebGL 在無頭 Chromium 走 SwiftShader）：
 * - 開頁：沒有 console error、開頁的範本畫面、三個範本、頁尾；
 * - 方向：WebGL 畫出來的正面、側面、上面和要的剪影一樣，不是左右相反（預覽與玩家的 HTML 都檢查）；
 * - 圖案：文字、符號、圖片（透明、明暗、反過來）、手繪（拖曳、帶入）、只用兩面；
 * - 立體：解析度、補正、接起來、底座、表面、取消與再做一次、湊不起來的說明；
 * - 看的角度、方向鍵、播放、設成謎面；
 * - 匯出：APNG、GIF、WebP、影片、各角度的 PNG、解答圖、玩家的 HTML（離線開、轉動、對正、答案）、GLB、STL；
 * - 復原、自動儲存、專案檔（含圖片）、全部重來與上次的作業；沒有 WebGL 時照樣能用；
 * - 390／360／320 寬沒有橫向捲動；1280／390 視覺基準圖（3D 畫面遮住，只比對介面）。
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { parseGlb } from '../../src/core/three/glbInfo';
import { getTool, outputDir } from '../../src/registry';
import { parseGif } from '../helpers/gif';
import { decodePixels, parseApng, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('three-view') ?? { id: 'three-view', status: 'next' })}/`;

type FaceId = 'front' | 'side' | 'top';
interface Session {
  working: boolean;
  trouble: { kind: string } | null;
  webgl: boolean;
  playing: boolean;
  exporting: boolean;
  stats: { blocks: number; pieces: number; scores: Record<FaceId, number | null> } | null;
  hidden: { yaw: number; pitch: number; likeness: number } | null;
  dims: [number, number, number] | null;
}

const call = <T>(page: Page, src: string, arg?: unknown) =>
  page.evaluate(
    ([s, a]) => {
      // biome-ignore lint/suspicious/noExplicitAny: 測試入口
      const h = (window as any).__threeView;
      return new Function('h', 'a', `return (${s})(h, a)`)(h, a);
    },
    [src, arg] as const,
  ) as Promise<T>;

const session = (page: Page) => call<Session>(page, '(h) => h.session()');
// biome-ignore lint/suspicious/noExplicitAny: 測試入口的作業
const doc = (page: Page) => call<any>(page, '(h) => h.doc()');
/** 直接改作業（不測介面的地方用）：src 是 (d, a) => 的函式本體 */
const edit = (page: Page, src: string, arg?: unknown) =>
  call<void>(page, `(h, a) => h.edit((d) => { ${src} })`, arg);

async function ready(page: Page) {
  await expect
    .poll(
      async () => {
        const s = await session(page);
        return s.working ? 'working' : s.stats ? 'ready' : (s.trouble?.kind ?? 'none');
      },
      { timeout: 60_000 },
    )
    .toBe('ready');
}

/** 改了會重做的設定：等新的立體（方塊數或一致率變了就算；內容相同時照舊） */
async function rebuilt(page: Page, change: () => Promise<unknown>) {
  await change();
  await ready(page);
}

async function open(page: Page, { sample = '書房的紙鎮' as string | null } = {}) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '三視錯視立體產生器' })).toBeVisible();
  await page.waitForFunction(() => !!(window as unknown as { __threeView?: unknown }).__threeView);
  if (sample) {
    await page.getByRole('button', { name: new RegExp(sample) }).click();
    await ready(page);
  }
  return errors;
}

/** 三個左右、上下都不對稱的手繪圖案（不靠系統字型）：F、R、G 的樣子 */
const SHAPES: Record<FaceId, string[]> = {
  front: [
    '########',
    '########',
    '###.....',
    '######..',
    '######..',
    '###.....',
    '###.....',
    '###.....',
  ],
  side: [
    '#######.',
    '###..###',
    '###..###',
    '#######.',
    '######..',
    '###.###.',
    '###..###',
    '###...##',
  ],
  top: [
    '.#######',
    '###.....',
    '###.....',
    '###.####',
    '###.####',
    '###...##',
    '###...##',
    '.#######',
  ],
};

async function drawShapes(page: Page, faces: FaceId[] = ['front', 'side', 'top'], size = 32) {
  await edit(
    page,
    `const [shapes, faces, size] = a;
     d.size = size;
     for (const f of ['front', 'side', 'top']) {
       d.faces[f].on = faces.includes(f);
       d.faces[f].kind = 'draw';
       let bits = '';
       for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x += 4) {
         let v = 0;
         for (let k = 0; k < 4; k++) v = v * 2 + (shapes[f][y >> 1][(x + k) >> 1] === '#' ? 1 : 0);
         bits += v.toString(16);
       }
       d.faces[f].drawing = { size: 16, bits };
     }`,
    [SHAPES, faces, size],
  );
  await ready(page);
}

/** 剪影的重疊 ÷ 聯集（b 可以左右相反） */
function likeness(a: ArrayLike<number>, b: ArrayLike<number>, n: number, flip = false): number {
  let both = 0;
  let any = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const p = a[y * n + x] ? 1 : 0;
      const q = b[y * n + (flip ? n - 1 - x : x)] ? 1 : 0;
      both += p & q;
      any += p | q;
    }
  return both / any;
}

const POSE: Record<FaceId, { yaw: number; pitch: number }> = {
  front: { yaw: 0, pitch: 0 },
  side: { yaw: 90, pitch: 0 },
  top: { yaw: 0, pitch: 90 },
};

/** 手繪的圖案放大成 n × n */
const wanted = (f: FaceId, n: number) =>
  Array.from({ length: n * n }, (_, i) =>
    SHAPES[f][Math.floor((Math.floor(i / n) * 8) / n)][Math.floor(((i % n) * 8) / n)] === '#'
      ? 1
      : 0,
  );

const formatNames = {
  apng: 'APNG',
  gif: 'GIF',
  webp: 'WebP',
  video: '影片',
  png: 'PNG（每個角度一張）',
  sheet: '解答圖（GM 用）',
  html: '玩家的 HTML',
  glb: 'GLB（3D 模型）',
  stl: 'STL（3D 列印）',
} as const;

async function pickFormat(page: Page, id: keyof typeof formatNames) {
  await page.getByRole('combobox', { name: '格式', exact: true }).click();
  await page.getByRole('option', { name: formatNames[id], exact: true }).click();
}

/** 匯出並下載（一個檔） */
async function exportFile(page: Page, id: keyof typeof formatNames) {
  await pickFormat(page, id);
  await page.getByRole('button', { name: `匯出 ${formatNames[id]}` }).click();
  const link = page.getByRole('link', { name: '下載', exact: true });
  await expect(link).toBeVisible({ timeout: 80_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  const file = await download.path();
  return { name: download.suggestedFilename(), bytes: new Uint8Array(readFileSync(file)) };
}

async function pngFile(
  w: number,
  h: number,
  fill: (x: number, y: number) => number[],
): Promise<Buffer> {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(fill(x, y), (y * w + x) * 4);
  return Buffer.from(await encodePng(px, w, h));
}

const tab = (page: Page, name: string) => page.getByRole('tab', { name }).click();

async function noHorizontalScroll(page: Page) {
  const [scroll, client] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(scroll).toBeLessThanOrEqual(client);
}

test.describe('開頁與方向', () => {
  test('開頁的範本畫面、三個範本、頁尾', async ({ page }) => {
    const errors = await open(page, { sample: null });
    await expect(page.getByRole('heading', { name: '要藏什麼在立體裡？' })).toBeVisible();
    for (const name of ['書房的紙鎮', '祭壇上的石像', '兩面的神諭'])
      await expect(page.getByRole('button', { name: new RegExp(name) })).toBeVisible();
    await expect(page.getByRole('contentinfo').getByRole('link')).toHaveAttribute(
      'href',
      'https://github.com/chihaya369/voxmitsu',
    );
    await page.getByRole('button', { name: /祭壇上的石像/ }).click();
    await ready(page);
    const s = await session(page);
    expect(s.stats?.pieces).toBe(1);
    for (const f of ['front', 'side', 'top'] as const)
      await expect(page.getByTestId(`match-${f}`)).toHaveText(/^\d+(\.\d)?%$/);
    /* 從謎面角度開始看 */
    const pose = await call<{ yaw: number; pitch: number }>(page, '(h) => h.pose()');
    expect(pose.yaw).toBeCloseTo(s.hidden?.yaw ?? 0, 1);
    expect(pose.pitch).toBeCloseTo(s.hidden?.pitch ?? 0, 1);
    /* 選過之後重新整理，不再出現開頁畫面 */
    await page.reload();
    await ready(page);
    await expect(page.getByRole('heading', { name: '要藏什麼在立體裡？' })).toBeHidden();
    expect((await doc(page)).riddle.title).toBe('祭壇上的石像');
    expect(errors).toEqual([]);
  });

  test('三個範本：都接成一塊、看不到連接的部分、謎面不從背面看；手機上每邊 48 格', async ({
    browser,
  }) => {
    const check = async (on: Page, sample: string) => {
      await open(on, { sample });
      const { stats, hidden } = await session(on);
      expect(stats?.pieces, sample).toBe(1);
      for (const f of ['front', 'side', 'top'] as const) {
        const score = stats?.scores[f];
        if (score !== null) expect(score, `${sample} ${f}`).toBeGreaterThan(0.98);
        await expect(on.getByTestId(`shows-${f}`)).toHaveCount(0);
      }
      await expect(on.getByTestId('advice')).toHaveCount(0);
      expect(Math.abs(hidden?.yaw ?? 180)).toBeLessThanOrEqual(90);
      await pickFormat(on, 'stl');
      await expect(on.getByTestId('thin')).toHaveCount(0);
      return (await doc(on)).size;
    };
    for (const sample of ['書房的紙鎮', '祭壇上的石像', '兩面的神諭']) {
      const context = await browser.newContext();
      expect(await check(await context.newPage(), sample)).toBe(64);
      await context.close();
      const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      expect(await check(await phone.newPage(), sample)).toBe(48);
      await phone.close();
    }
  });

  test('WebGL 畫出來的三個方向都是正的，不是左右相反', async ({ page }) => {
    const errors = await open(page);
    await drawShapes(page);
    const n = 32;
    const shadows: Record<FaceId, number> = { front: 0, side: 0, top: 0 };
    for (const smooth of [false, true]) {
      await rebuilt(page, () => edit(page, 'd.look.smooth = a', smooth));
      for (const f of ['front', 'side', 'top'] as const) {
        const shot = await call<number[]>(page, '(h, a) => h.shot(a[0], a[1], a[2])', [
          POSE[f],
          n,
          n * 4,
        ]);
        const cell = Array.from(
          { length: n * n },
          (_, i) => shot[(Math.floor(i / n) * 4 + 2) * n * 4 + (i % n) * 4 + 2],
        );
        const right = likeness(cell, wanted(f, n), n);
        shadows[f] = right;
        expect(right, `${f}（${smooth ? '圓滑' : '方塊'}）`).toBeGreaterThan(smooth ? 0.9 : 0.94);
        expect(likeness(cell, wanted(f, n), n, true), `${f} 左右相反`).toBeLessThan(right - 0.15);
        /* 畫面上的一致率和畫出來的一樣 */
        if (!smooth) expect(right).toBeCloseTo((await session(page)).stats?.scores[f] ?? 0, 2);
      }
    }
    expect(errors).toEqual([]);
  });
});

test.describe('圖案', () => {
  test('文字、符號、只用兩面、復原', async ({ page }) => {
    const errors = await open(page);
    const before = (await session(page)).stats?.blocks;
    await page.getByTestId('face-text').fill('9');
    await page.getByTestId('face-text').blur();
    await expect.poll(async () => (await session(page)).stats?.blocks).not.toBe(before);
    await page.getByRole('button', { name: /^復原/ }).click();
    expect((await doc(page)).faces.front.text).toBe('3');
    await ready(page);
    expect((await session(page)).stats?.blocks).toBe(before);

    await page.getByRole('radio', { name: '側面' }).click();
    await page.getByRole('radio', { name: '符號' }).click();
    await page.getByRole('button', { name: '骷髏' }).click();
    expect((await doc(page)).faces.side).toMatchObject({ kind: 'glyph', glyph: 'skull' });

    await page.getByRole('radio', { name: '上面' }).click();
    const use = page.getByRole('switch', { name: '用這一面' });
    await use.click();
    await ready(page);
    expect((await session(page)).stats?.scores.top).toBeNull();
    /* 只剩兩面時不能再關 */
    await page.getByRole('radio', { name: '正面' }).click();
    await expect(use).toBeDisabled();
    /* 沒有字：說明原因 */
    await page.getByTestId('face-text').fill('');
    await expect(page.getByTestId('trouble')).toHaveText('正面：還沒有字。');
    expect(errors).toEqual([]);
  });

  test('圖片：有透明的照透明、沒有的照明暗，門檻與反過來；不是圖片時說明', async ({ page }) => {
    const errors = await open(page);
    await page.getByRole('radio', { name: '圖片' }).click();
    const input = page.locator('input[type=file]').first();
    /* 左邊粗、上面粗的 L，四周留白 4 px */
    const shape = (x: number, y: number) =>
      x >= 4 && y >= 4 && x < 36 && y < 36 && (x < 18 || y < 18);
    const share = 1 - (18 * 18) / (32 * 32);
    await input.setInputFiles({
      name: '缺角.png',
      mimeType: 'image/png',
      buffer: await pngFile(40, 40, (x, y) => (shape(x, y) ? [200, 40, 40, 255] : [0, 0, 0, 0])),
    });
    await expect(page.getByTestId('image-name')).toHaveText('缺角.png');
    await ready(page);
    expect((await doc(page)).faces.front.cut).toMatchObject({ channel: 'alpha', invert: false });
    const filled = async () =>
      (await call<Record<FaceId, number[]>>(page, '(h) => h.masks()')).front.reduce(
        (s, v) => s + v,
        0,
      );
    const n = (await doc(page)).size;
    expect((await filled()) / (n * n)).toBeCloseTo(share, 1);

    /* 黑底白圖：照明暗、自動反過來 */
    await input.setInputFiles({
      name: '黑底.png',
      mimeType: 'image/png',
      buffer: await pngFile(40, 40, (x, y) =>
        shape(x, y) ? [240, 240, 240, 255] : [10, 10, 10, 255],
      ),
    });
    await expect(page.getByTestId('image-name')).toHaveText('黑底.png');
    await ready(page);
    expect((await doc(page)).faces.front.cut).toMatchObject({ channel: 'tone', invert: true });
    expect((await filled()) / (n * n)).toBeCloseTo(share, 1);
    await page.getByRole('switch', { name: '反過來' }).click();
    await expect
      .poll(async () => Math.abs((await filled()) / (n * n) - 900 / 1600))
      .toBeLessThan(0.04);

    await input.setInputFiles({
      name: '壞掉.png',
      mimeType: 'image/png',
      buffer: Buffer.from('不是圖片'),
    });
    await expect(page.getByText('「壞掉.png」不是讀得到的圖片。', { exact: true })).toBeVisible();
    expect((await doc(page)).faces.front.imageName).toBe('黑底.png');
    expect(errors).toEqual([]);
  });

  test('手繪：拖曳畫、帶入目前的圖案、一筆一步復原', async ({ page }) => {
    const errors = await open(page);
    await page.getByRole('radio', { name: '手繪' }).click();
    await expect(page.getByTestId('trouble')).toHaveText('正面：格子還是空的，畫點東西。');
    const pad = page.getByTestId('draw-pad');
    await pad.scrollIntoViewIfNeeded();
    const box = (await pad.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.8, { steps: 6 });
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.8, { steps: 6 });
    await page.mouse.up();
    await ready(page);
    const line = (await doc(page)).faces.front.drawing.bits as string;
    expect(line).toMatch(/[1-9a-f]/);
    await page.getByRole('button', { name: '帶入目前的圖案' }).click();
    await expect.poll(async () => (await doc(page)).faces.front.drawing.bits).not.toBe(line);
    await ready(page);
    await page.getByRole('button', { name: /^復原/ }).click();
    expect((await doc(page)).faces.front.drawing.bits).toBe(line);
    await page.getByRole('button', { name: /^復原/ }).click();
    expect((await doc(page)).faces.front.drawing.bits).toMatch(/^0+$/);
    expect(errors).toEqual([]);
  });
});

test.describe('立體', () => {
  test('補正、接起來、底座、表面、材質；一致率太低時說怎麼改', async ({ page }) => {
    const errors = await open(page);
    await drawShapes(page);
    await tab(page, '立體');
    const on = (await session(page)).stats;
    await rebuilt(page, () => page.getByRole('switch', { name: '自動補正' }).click());
    await rebuilt(page, () => page.getByRole('switch', { name: '接起離開的零件' }).click());
    const off = (await session(page)).stats;
    const least = (s: Session['stats']) =>
      Math.min(...(['front', 'side', 'top'] as const).map((f) => s?.scores[f] ?? 1));
    expect(least(off)).toBeLessThanOrEqual(least(on));
    await expect(page.getByRole('combobox', { name: '優先照顧' })).toBeHidden();
    await rebuilt(page, () => page.getByRole('radio', { name: '圓形' }).click());
    expect((await session(page)).dims?.[0]).toBeGreaterThan(32);
    await rebuilt(page, () => page.getByRole('radio', { name: '圓滑' }).click());
    expect((await doc(page)).look.smooth).toBe(true);
    await expect(page.getByTestId('stat-blocks')).toHaveText(/^[\d,]+$/);

    await tab(page, '外觀');
    await expect(page.getByRole('textbox', { name: '底座' })).toBeVisible();
    await page.getByRole('radio', { name: '木頭' }).click();
    await page.getByRole('radio', { name: '單色' }).click();
    expect((await doc(page)).look).toMatchObject({ finish: 'wood', split: false });

    /* 兩面湊不起來的圖案：上半和下半 */
    await edit(
      page,
      `d.faces.top.on = false; d.repair = false; d.base = 'none';
       d.faces.front.drawing = { size: 16, bits: 'ffff'.repeat(4) + '0'.repeat(48) };
       d.faces.side.drawing = { size: 16, bits: '0'.repeat(48) + 'ffff'.repeat(4) };`,
    );
    await expect(page.getByTestId('trouble')).toContainText('完全湊不起來');
    /* 只差一點的：列出哪一面、怎麼改 */
    await edit(
      page,
      `d.faces.side.drawing = { size: 16, bits: '0'.repeat(8) + 'ffff'.repeat(14) };`,
    );
    await ready(page);
    await expect(page.getByTestId('advice')).toContainText('側面只有');
    await expect(page.getByTestId('advice')).toContainText('打開「自動補正」。');
    /* 正面只有下面一條、側面要到頂：上半一定要有東西撐著，正面看得到 */
    await edit(
      page,
      `d.repair = true; d.join = true; d.faces.top.on = true;
       d.faces.front.drawing = { size: 16, bits: '0'.repeat(48) + 'ffff'.repeat(4) };
       d.faces.side.drawing = { size: 16, bits: 'ffff'.repeat(16) };
       d.faces.top.drawing = { size: 16, bits: 'ffff'.repeat(16) };`,
    );
    await ready(page);
    await expect(page.getByTestId('shows-front')).toHaveText('看得到連接的部分');
    await expect(page.getByTestId('shows-side')).toHaveCount(0);
    await expect(page.getByTestId('advice')).toContainText(/正面(只有|看得到)/);
    await expect(page.getByTestId('advice').getByRole('listitem').first()).toHaveText(
      '只用兩面：兩面一定湊得起來。',
    );
    await expect(page.getByTestId('corners')).toHaveCount(0);
    /* 關掉接起、圖案角碰角（左上、右下各半）：表面要封閉就得多一格，說明在一致率下面 */
    await edit(
      page,
      `d.join = false; d.faces.front.drawing = { size: 16, bits: 'ff00'.repeat(8) + '00ff'.repeat(8) };`,
    );
    await ready(page);
    await expect(page.getByTestId('corners')).toHaveText('正面有角碰角的地方，補了 1 格才封閉。');
    expect(errors).toEqual([]);
  });

  test('做大的時候可以取消，再做一次', async ({ page }) => {
    const errors = await open(page);
    await edit(page, 'd.size = 128; d.look.smooth = true');
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await expect(page.getByTestId('trouble')).toHaveText('已經停下來了。');
    await page.getByRole('button', { name: '再做一次' }).click();
    await ready(page);
    expect((await session(page)).dims).toEqual([128, 128, 128]);
    expect(errors).toEqual([]);
  });

  test('看哪個角度、方向鍵、播放、設成謎面', async ({ page }) => {
    const errors = await open(page);
    const pose = () => call<{ yaw: number; pitch: number }>(page, '(h) => h.pose()');
    const at = (yaw: number, pitch: number) =>
      expect
        .poll(async () => {
          const p = await pose();
          return [Math.round(p.yaw), Math.round(p.pitch)];
        })
        .toEqual([yaw, pitch]);
    const views = page.getByRole('group', { name: '看哪個角度' });
    await views.getByRole('button', { name: '側面' }).click();
    await at(90, 0);
    await expect(page.getByTestId('angle')).toHaveText('右 90°・平視');
    await page.getByRole('button', { name: /^看上面。/ }).click();
    await at(0, 90);
    await page.keyboard.press('2');
    await at(0, 0);
    await page.getByTestId('solid-canvas').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowUp');
    await at(15, 15);
    await page.getByRole('button', { name: '把現在的角度設成謎面' }).click();
    const own = (await doc(page)).riddle;
    expect(own.mode).toBe('own');
    expect(own.pose.yaw).toBeCloseTo(15, 0);
    /* 整理到 0.1°，重開之後數字一樣 */
    expect(own.pose.yaw).toBe(Math.round(own.pose.yaw * 10) / 10);
    await views.getByRole('button', { name: '正面' }).click();
    await at(0, 0);
    await page.keyboard.press('1');
    await at(15, 15);
    await page.getByRole('button', { name: '播放' }).click();
    expect((await session(page)).playing).toBe(true);
    await expect.poll(async () => Math.round((await pose()).yaw)).not.toBe(15);
    await page.getByRole('button', { name: '停止' }).click();
    await tab(page, '謎題');
    await page.getByRole('radio', { name: '自動找' }).click();
    const { hidden } = await session(page);
    await at(hidden?.yaw ?? 0, hidden?.pitch ?? 0);
    expect(errors).toEqual([]);
  });
});

test.describe('匯出', () => {
  test('APNG、GIF、WebP：格數、大小、透明', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await open(page);
    await drawShapes(page);
    await edit(page, `d.motion = { kind: 'spin', seconds: 2, hold: false }`);
    await page.getByRole('combobox', { name: '尺寸' }).click();
    await page.getByRole('option', { name: /^50%/ }).click();
    await page.getByRole('combobox', { name: 'FPS' }).click();
    await page.getByRole('option', { name: '12 fps' }).click();
    const apng = await exportFile(page, 'apng');
    expect(apng.name).toBe('書房的紙鎮_轉一圈.png');
    const parsed = parseApng(apng.bytes);
    expect(readIhdr(parseChunks(apng.bytes))).toMatchObject({ width: 320, height: 320 });
    expect(parsed.frames.length).toBe(24);
    const [first] = parsed.frames;
    const rgba = decodePixels(
      first.data,
      first.width,
      first.height,
      parsed.ihdr.colorType,
      parsed.plte,
      parsed.trns,
    );
    expect(rgba[3]).toBe(0);
    expect(rgba[(160 * 320 + 160) * 4 + 3]).toBe(255);
    const gif = await exportFile(page, 'gif');
    expect(parseGif(gif.bytes)).toMatchObject({ width: 320, height: 320 });
    const webp = await exportFile(page, 'webp');
    expect(strFromU8(webp.bytes.subarray(8, 12))).toBe('WEBP');
    expect(errors).toEqual([]);
  });

  test('影片、各角度的 PNG、解答圖', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await open(page);
    await edit(page, `d.motion = { kind: 'sway', seconds: 2, hold: false }`);
    const movie = await exportFile(page, 'video');
    expect(movie.name).toMatch(/^書房的紙鎮_搖擺\.(mp4|webm)$/);
    expect(movie.bytes.length).toBeGreaterThan(5000);

    await pickFormat(page, 'png');
    await page.getByRole('button', { name: `匯出 ${formatNames.png}` }).click();
    const zipButton = page.getByRole('button', { name: /ZIP/ });
    await expect(zipButton).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent('download'), zipButton.click()]);
    const zip = unzipSync(new Uint8Array(readFileSync(await download.path())));
    expect(Object.keys(zip).sort()).toEqual(
      ['上面', '側面', '正面', '謎面'].map((k) => `書房的紙鎮_${k}.png`).sort(),
    );

    const sheet = await exportFile(page, 'sheet');
    expect(sheet.name).toBe('書房的紙鎮_解答圖.png');
    const { width, height } = readIhdr(parseChunks(sheet.bytes));
    expect(width).toBe(1600);
    expect(height).toBeGreaterThan(1700);
    expect(errors).toEqual([]);
  });

  test('GLB、STL：大小是 mm，封閉的三角形', async ({ page }) => {
    const errors = await open(page);
    await drawShapes(page);
    await pickFormat(page, 'stl');
    const long = page
      .getByRole('textbox', { name: '最長邊' })
      .or(page.getByRole('spinbutton', { name: '最長邊' }));
    await long.first().fill('80');
    await long.first().press('Enter');
    const stl = await exportFile(page, 'stl');
    const view = new DataView(stl.bytes.buffer, stl.bytes.byteOffset);
    const triangles = view.getUint32(80, true);
    expect(stl.bytes.length).toBe(84 + triangles * 50);
    let top = 0;
    for (let t = 0; t < triangles; t++)
      for (let k = 0; k < 3; k++)
        top = Math.max(top, view.getFloat32(84 + t * 50 + 20 + k * 12, true));
    expect(top).toBeCloseTo(80, 3);
    await expect(page.getByText('80.0 × 80.0 × 80.0 mm')).toBeVisible();
    /* 每邊 32 格：80 mm 夠厚；20 mm 時一格 0.63 mm，提醒但照樣能匯出 */
    await expect(page.getByTestId('thin')).toHaveCount(0);
    await long.first().fill('20');
    await long.first().press('Enter');
    await expect(page.getByTestId('thin')).toHaveText(
      '最薄的地方約 0.63 mm，可能印不出來；把成品加大到 26 mm 以上，或把解析度調低。',
    );
    await expect(page.getByRole('button', { name: '匯出 STL（3D 列印）' })).toBeEnabled();
    await long.first().fill('26');
    await long.first().press('Enter');
    await expect(page.getByTestId('thin')).toHaveCount(0);
    await long.first().fill('80');
    await long.first().press('Enter');
    const glb = await exportFile(page, 'glb');
    const { json } = parseGlb(glb.bytes);
    const mesh = json.meshes?.[0]?.primitives?.[0] as {
      attributes: Record<string, number>;
      indices: number;
    };
    expect(Object.keys(mesh.attributes)).toEqual(
      expect.arrayContaining(['POSITION', 'NORMAL', 'COLOR_0']),
    );
    const box = (json.accessors as { min?: number[]; max?: number[] }[])[mesh.attributes.POSITION];
    expect(box.max?.[1]).toBeCloseTo(0.08, 5);
    expect(box.min?.[1]).toBeCloseTo(0, 5);

    /* 圖案只佔中間 6 × 6 格：成品照樣是 80 mm、底部在 0、置中；有底座時連底座一起算 */
    const middle = '0'.repeat(20) + '07e0'.repeat(6) + '0'.repeat(20);
    for (const base of ['none', 'round']) {
      await edit(
        page,
        `d.base = a.base;
         for (const f of ['front', 'side', 'top']) d.faces[f].drawing = { size: 16, bits: a.bits };`,
        { base, bits: middle },
      );
      await ready(page);
      const small = parseGlb((await exportFile(page, 'glb')).bytes).json;
      const part = small.meshes?.[0]?.primitives?.[0] as { attributes: Record<string, number> };
      const boxes = small.accessors as { min: number[]; max: number[] }[];
      const { min, max } = boxes[part.attributes.POSITION];
      const mm = min.map((v, k) => (max[k] - v) * 1000);
      expect(Math.max(...mm)).toBeCloseTo(80, 3);
      expect(min[1]).toBeCloseTo(0, 6);
      expect(min[0]).toBeCloseTo(-max[0], 6);
      expect(min[2]).toBeCloseTo(-max[2], 6);
      const [x, height, y] = mm.map((v) => v.toFixed(1));
      await expect(page.getByText(`${x} × ${y} × ${height} mm`)).toBeVisible();
      await expect(
        page.getByText(base === 'none' ? '成品' : '成品（含底座）', { exact: true }),
      ).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('玩家的 HTML：離線開、從謎面開始、三個方向是正的、接近時對正、答案', async ({
    page,
    browser,
  }) => {
    const errors = await open(page);
    await drawShapes(page);
    await tab(page, '謎題');
    await page.getByTestId('answer').fill('FRG\n三個字');
    await page.getByTestId('answer').blur();
    const { hidden } = await session(page);
    /* 測試要讀角度：先打開「顯示目前角度」（預設關著，另外驗） */
    await page.getByRole('switch', { name: '顯示目前角度' }).click();
    const html = await exportFile(page, 'html');
    expect(html.name).toBe('書房的紙鎮_玩家.html');
    expect(html.bytes.length).toBeLessThan(60_000);
    const text = strFromU8(html.bytes);
    expect(text).not.toContain('密碼第一位');
    expect(text).not.toContain('三個字');

    const file = join(mkdtempSync(join(tmpdir(), 'three-view-')), 'player.html');
    writeFileSync(file, html.bytes);
    const context = await browser.newContext({
      offline: true,
      viewport: { width: 390, height: 844 },
    });
    const player = await context.newPage();
    const issues: string[] = [];
    player.on('pageerror', (e) => issues.push(e.message));
    player.on('console', (m) => m.type() === 'error' && issues.push(m.text()));
    await player.goto(`file://${file}`);
    const main = player.locator('main[data-ready]');
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute('data-yaw', (hidden?.yaw ?? 0).toFixed(2));
    await expect(main).toHaveAttribute('data-pitch', (hidden?.pitch ?? 0).toFixed(2));
    await noHorizontalScroll(player);
    const canvas = player.locator('canvas');
    await canvas.focus();
    /* 按方向鍵走到正面附近，會自己對正 */
    const facing = async (f: FaceId) => {
      for (let i = 0; i < 80; i++) {
        const [yaw, pitch] = await main.evaluate((m) => [
          Number((m as HTMLElement).dataset.yaw),
          Number((m as HTMLElement).dataset.pitch),
        ]);
        const dy = POSE[f].yaw - yaw;
        const dp = POSE[f].pitch - pitch;
        if (Math.abs(dy) < 0.01 && Math.abs(dp) < 0.01) break;
        if (Math.abs(dy) > 3) await player.keyboard.press(dy > 0 ? 'ArrowRight' : 'ArrowLeft');
        else if (Math.abs(dp) > 3) await player.keyboard.press(dp > 0 ? 'ArrowUp' : 'ArrowDown');
        await player.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(0))));
      }
      await expect(main).toHaveAttribute('data-yaw', POSE[f].yaw.toFixed(2));
      await expect(main).toHaveAttribute('data-pitch', POSE[f].pitch.toFixed(2));
    };
    const n = 32;
    for (const f of ['front', 'side', 'top'] as const) {
      await facing(f);
      /* 裁到有東西的範圍再比（畫面大小和格子不成整數倍） */
      const cell = await canvas.evaluate((el, size) => {
        const src = el as HTMLCanvasElement;
        const c = document.createElement('canvas');
        c.width = src.width;
        c.height = src.height;
        const ctx = c.getContext('2d') as CanvasRenderingContext2D;
        ctx.drawImage(src, 0, 0);
        const { data } = ctx.getImageData(0, 0, c.width, c.height);
        let [x0, x1, y0, y1] = [c.width, 0, c.height, 0];
        for (let y = 0; y < c.height; y++)
          for (let x = 0; x < c.width; x++)
            if (data[(y * c.width + x) * 4 + 3] > 127) {
              x0 = Math.min(x0, x);
              x1 = Math.max(x1, x + 1);
              y0 = Math.min(y0, y);
              y1 = Math.max(y1, y + 1);
            }
        return Array.from({ length: size * size }, (_, i) => {
          const x = Math.floor(x0 + (((i % size) + 0.5) * (x1 - x0)) / size);
          const y = Math.floor(y0 + ((Math.floor(i / size) + 0.5) * (y1 - y0)) / size);
          return data[(y * c.width + x) * 4 + 3] > 127 ? 1 : 0;
        });
      }, n);
      const right = likeness(cell, wanted(f, n), n);
      expect(right, f).toBeGreaterThan(0.92);
      expect(likeness(cell, wanted(f, n), n, true)).toBeLessThan(right - 0.15);
    }
    /* 拖曳之後離開正面，按「回到開頭的角度」 */
    const box = (await canvas.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await player.mouse.move(box.x + 220, box.y + 200);
    await player.mouse.down();
    await player.mouse.move(box.x + 100, box.y + 100, { steps: 5 });
    await player.mouse.up();
    await expect(main).not.toHaveAttribute('data-pitch', '90.00');
    await player.getByRole('button', { name: '回到開頭的角度' }).click();
    await expect(main).toHaveAttribute('data-yaw', (hidden?.yaw ?? 0).toFixed(2));

    const answer = player.getByRole('textbox', { name: '你看到了什麼？' });
    await answer.fill('ABC');
    await answer.press('Enter');
    await expect(player.getByText('不對，再轉轉看。')).toBeVisible();
    await answer.fill('ｆ r g');
    await player.getByRole('button', { name: '回答' }).click();
    await expect(player.getByText(/^喀噠一聲/)).toBeVisible();
    await expect(answer).toBeHidden();
    expect(issues).toEqual([]);
    await context.close();
    expect(errors).toEqual([]);
  });

  test('玩家的 HTML：預設不寫角度；答案太多時當場說；關掉「靠近時吸住」', async ({
    page,
    browser,
  }) => {
    const errors = await open(page);
    await drawShapes(page);
    await tab(page, '謎題');
    const answer = page.getByTestId('answer');
    await answer.fill('1\n2\n3\n4\n5\n6\n7');
    await expect(page.getByText('最多 5 個答案，後面 2 個不算。')).toBeVisible();
    await answer.fill('長'.repeat(200));
    await expect(page.getByText('答案欄滿了（200 字），後面的打不進去。')).toBeVisible();
    await answer.fill('長'.repeat(120));
    await expect(page.getByText(/^(最多 5 個答案|答案欄滿了)/)).toHaveCount(0);
    await answer.blur();
    await expect(page.getByRole('switch', { name: '顯示目前角度' })).not.toBeChecked();
    await expect(page.getByRole('switch', { name: '靠近時吸住' })).toBeChecked();

    const context = await browser.newContext({ offline: true });
    const play = async () => {
      const html = await exportFile(page, 'html');
      const file = join(mkdtempSync(join(tmpdir(), 'three-view-')), 'player.html');
      writeFileSync(file, html.bytes);
      const player = await context.newPage();
      await player.goto(`file://${file}`);
      await expect(player.locator('main[data-ready]')).toBeVisible();
      return { player, text: strFromU8(html.bytes) };
    };
    const { player, text } = await play();
    const main = player.locator('main');
    expect(text).not.toContain('"goals"');
    await player.locator('canvas').focus();
    await player.keyboard.press('ArrowRight');
    await expect(main).not.toHaveAttribute('data-yaw');
    await expect(main).not.toHaveAttribute('data-pitch');
    await expect(player.getByText(/平視|上 \d+°/)).toHaveCount(0);
    /* 長的答案打得完 */
    const box = player.getByRole('textbox', { name: '你看到了什麼？' });
    await box.fill('長'.repeat(120));
    await box.press('Enter');
    await expect(player.getByText(/^喀噠一聲/)).toBeVisible();

    await page.getByRole('switch', { name: '顯示目前角度' }).click();
    await page.getByRole('switch', { name: '靠近時吸住' }).click();
    await edit(page, "d.riddle.mode = 'own'; d.riddle.pose = { yaw: 7, pitch: 0 }");
    const free = (await play()).player;
    await free.locator('canvas').focus();
    await free.keyboard.press('ArrowLeft');
    await expect(free.locator('main')).toHaveAttribute('data-yaw', '2.00');
    /* 會吸住的話 0.26 秒就轉到 0；等一格一格的畫面過去再看一次 */
    await free.evaluate(
      () =>
        new Promise<void>((done) => {
          const from = performance.now();
          const next = (now: number) =>
            now - from > 400 ? done() : void requestAnimationFrame(next);
          requestAnimationFrame(next);
        }),
    );
    await expect(free.locator('main')).toHaveAttribute('data-yaw', '2.00');
    await context.close();
    expect(errors).toEqual([]);
  });
});

test.describe('存檔', () => {
  test('專案檔含圖片：存、全部重來、上次的作業、開啟', async ({ page }) => {
    const errors = await open(page);
    await page.getByRole('radio', { name: '圖片' }).click();
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles({
        name: '印章.png',
        mimeType: 'image/png',
        buffer: await pngFile(30, 30, (x, y) => (x < 20 || y < 9 ? [0, 0, 0, 255] : [0, 0, 0, 0])),
      });
    await expect(page.getByTestId('image-name')).toHaveText('印章.png');
    await ready(page);
    const saved = await doc(page);
    const blocks = (await session(page)).stats?.blocks;
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.keyboard.press('Control+s'),
    ]);
    expect(download.suggestedFilename()).toMatch(/^三視錯視立體_\d{8}\.zip$/);
    const file = join(mkdtempSync(join(tmpdir(), 'three-view-')), 'project.zip');
    await download.saveAs(file);

    const reset = async () => {
      await page.getByRole('button', { name: '專案' }).click();
      await page.getByRole('menuitem', { name: '全部重來…' }).click();
      await page.getByRole('alertdialog').getByRole('button').last().click();
      await expect(page.getByRole('heading', { name: '要藏什麼在立體裡？' })).toBeVisible();
    };
    await reset();
    await page.getByRole('button', { name: '回到上次的作業' }).click();
    await ready(page);
    expect(await doc(page)).toEqual(saved);
    expect((await session(page)).stats?.blocks).toBe(blocks);

    await reset();
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '開啟專案檔…' }).click();
    await (await chooser).setFiles(file);
    await page.getByRole('alertdialog').getByRole('button').last().click();
    await ready(page);
    expect(await doc(page)).toEqual(saved);
    expect((await session(page)).stats?.blocks).toBe(blocks);
    expect(errors).toEqual([]);
  });

  test('沒有 WebGL：說明原因，一致率照算，STL 還是能匯出', async ({ page }) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      // biome-ignore lint/suspicious/noExplicitAny: 測試裡拿掉 WebGL
      (HTMLCanvasElement.prototype as any).getContext = function (
        type: string,
        ...rest: unknown[]
      ) {
        // biome-ignore lint/suspicious/noExplicitAny: 同上
        return type.startsWith('webgl') ? null : (real as any).call(this, type, ...rest);
      };
    });
    await open(page);
    await expect(page.getByText(/這個瀏覽器沒有開 WebGL/)).toBeVisible();
    await expect(page.getByTestId('match-front')).toHaveText(/%$/);
    await expect(page.getByRole('button', { name: '播放' })).toBeDisabled();
    const stl = await exportFile(page, 'stl');
    expect(stl.bytes.length).toBeGreaterThan(1000);
  });
});

test.describe('版面', () => {
  const masks = (page: Page) => [
    page.getByTestId('solid-canvas'),
    page.getByRole('status').filter({ hasText: '自動儲存' }),
  ];
  async function prepare(page: Page) {
    /* 圖案換成手繪：不受系統字型影響；3D 停住 */
    await drawShapes(page);
    await call(page, '(h) => h.pause()');
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
  }

  test('視覺回歸：1280 寬', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1200 });
    const errors = await open(page);
    await prepare(page);
    await expect(page).toHaveScreenshot('three-view-1280.png', {
      fullPage: true,
      mask: masks(page),
    });
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });

  test('視覺回歸：390 寬（手機）', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await open(page);
    await prepare(page);
    await expect(page).toHaveScreenshot('three-view-390.png', {
      fullPage: true,
      mask: masks(page),
    });
    expect(errors).toEqual([]);
  });

  test('390、360、320 寬：每個分頁、每種圖案、每種格式都沒有橫向捲動', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await open(page, { sample: null });
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await noHorizontalScroll(page);
    }
    await page.getByRole('button', { name: /書房的紙鎮/ }).click();
    await ready(page);
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const t of ['立體', '外觀', '謎題', '圖案']) {
        await tab(page, t);
        await noHorizontalScroll(page);
      }
      for (const kind of ['符號', '圖片', '手繪', '文字']) {
        await page.getByRole('radio', { name: kind, exact: true }).first().click();
        await noHorizontalScroll(page);
      }
      for (const id of ['html', 'stl', 'apng'] as const) {
        await pickFormat(page, id);
        await noHorizontalScroll(page);
      }
    }
    expect(errors).toEqual([]);
  });
});
