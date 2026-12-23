/**
 * Flash 播放與轉檔（建置產物 tools/flash-player/）的端對端測試。動畫都是測試自己寫出來的 SWF，不用別人的檔案。
 * 用很容易認的畫面：一個方塊每格往右 10 px，所以從畫面就知道是第幾格。
 */
import { readFileSync } from 'node:fs';
import { type Download, expect, type Page, test } from '@playwright/test';
import { strToU8, unzipSync, unzlibSync, zipSync, zlibSync } from 'fflate';
import { parseWebp } from '../../src/core/encode/webp';
import { getTool, outputDir } from '../../src/registry';
import { buildSwf, type SwfShape } from '../../src/tools/flash-player/swf/build';
import { ByteWriter } from '../../src/tools/flash-player/swf/bytes';
import { parseGif } from '../helpers/gif';
import { composeApng, decodePixels, parseApng, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('flash-player') ?? { id: 'flash-player', status: 'next' })}/`;

const square: SwfShape = {
  outlines: [
    [
      [0, 0],
      [20, 0],
      [20, 20],
      [0, 20],
    ],
  ],
  color: [255, 0, 0, 1],
};
/** 200 × 100、每秒 10 格、12 格：方塊從 x＝20 每格往右 10 px；第 6 格（0 起算 5）開始響 0.3 秒 */
const MOVE = buildSwf({
  width: 200,
  height: 100,
  fps: 10,
  background: [0, 0, 255],
  frames: Array.from({ length: 12 }, (_, i) => [{ shape: square, x: 20 + i * 10, y: 40 }]),
  sounds: [{ samples: Float32Array.from({ length: 6615 }, (_, i) => Math.sin(i / 4) * 0.8) }],
  cues: [{ frame: 5, sound: 0 }],
});

/** 載入另一個檔案到上一層的動畫：開頭多一段「loadMovie」 */
function loader(url: string): Buffer {
  const base = buildSwf({
    width: 200,
    height: 100,
    fps: 10,
    background: [0, 0, 255],
    frames: [[], []],
  });
  const w = new ByteWriter();
  const text = new ByteWriter();
  text.string(url);
  text.string('_level1');
  const t = text.done();
  w.u16((12 << 6) | 63);
  w.u32(t.length + 4);
  w.u8(0x83);
  w.u16(t.length);
  w.bytes(t);
  w.u8(0);
  return Buffer.from(withTag(base, w.done()));
}
/** 在最前面插進一個標籤 */
function withTag(swf: Uint8Array, tag: Uint8Array): Uint8Array {
  const body = unzlibSync(swf.subarray(8));
  /* RECT（200 × 100 px 要 5 + 4 × 13 個位元）、每秒格數、格數 */
  const at = Math.ceil((5 + 4 * ((body[0] as number) >> 3)) / 8) + 4;
  const out = new Uint8Array(8 + body.length + tag.length);
  out.set([0x46, 0x57, 0x53, 8]);
  new DataView(out.buffer).setUint32(4, out.length, true);
  out.set(body.subarray(0, at), 8);
  out.set(tag, 8 + at);
  out.set(body.subarray(at), 8 + at + tag.length);
  return out;
}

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
  await expect(page.getByRole('heading', { level: 1, name: 'Flash 播放與轉檔' })).toBeVisible();
  return errors;
}

interface Snap {
  status: string;
  playing: boolean;
  recording: unknown;
  missing: { name: string; outside: boolean }[];
  clip: { width: number; height: number; fps: number; frames: number[]; audio: unknown } | null;
  cut: { from: number; to: number } | null;
}
const session = (page: Page) =>
  page.evaluate(() => {
    const s = (window as unknown as { __flashPlayer: { session(): Snap } }).__flashPlayer.session();
    const { status, playing, recording, missing, clip, cut } = s;
    return {
      status,
      playing,
      recording,
      missing,
      cut,
      clip: clip && {
        width: clip.width,
        height: clip.height,
        fps: clip.fps,
        frames: clip.frames,
        audio: !!clip.audio,
      },
    } as Snap;
  });
const ready = (page: Page) =>
  expect.poll(async () => (await session(page)).status, { timeout: 40_000 }).toBe('ready');

async function openFile(page: Page, name: string, data: Uint8Array) {
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(data) });
  await ready(page);
}
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const setNumber = async (page: Page, label: string, value: number) => {
  const box = page.getByRole('spinbutton', { name: label }).first();
  await box.fill(String(value));
  await box.press('Enter');
};

/** 錄整部動畫（12 格） */
async function record(page: Page) {
  await tab(page, '錄製');
  await page.getByRole('button', { name: /^整部動畫/ }).click();
  await page.getByRole('button', { name: '錄下這一段' }).click();
  await expect(page.getByRole('tab', { name: '修剪', selected: true })).toBeVisible({
    timeout: 40_000,
  });
}
const bytesOf = async (d: Download) => new Uint8Array(readFileSync(await d.path()));
async function exportAs(page: Page, format: string) {
  const panel = page.getByRole('region', { name: '匯出', exact: true });
  await panel.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: new RegExp(`^${format}`) }).click();
  await panel.getByRole('button', { name: /^匯出/ }).click();
  const link = panel
    .getByRole('link', { name: /下載/ })
    .or(panel.getByRole('button', { name: /^下載/ }));
  await expect(link.first()).toBeVisible({ timeout: 40_000 });
  const [d] = await Promise.all([page.waitForEvent('download'), link.first().click()]);
  return { name: d.suggestedFilename(), data: await bytesOf(d) };
}
/** 單張的 PNG */
function readPng(data: Uint8Array) {
  const chunks = parseChunks(data);
  const { width, height, colorType } = readIhdr(chunks);
  const parts = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data);
  return { width, height, rgba: decodePixels(Buffer.concat(parts), width, height, colorType) };
}
/** 這一格的方塊從哪個 x 開始（紅色） */
function squareX(rgba: Uint8Array, width: number, y: number): number {
  for (let x = 0; x < width; x++) {
    const p = (y * width + x) * 4;
    if ((rgba[p] ?? 0) > 200 && (rgba[p + 2] ?? 0) < 60 && (rgba[p + 3] ?? 0) > 200) return x;
  }
  return -1;
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

test('開檔前：載入區與四個示範；不是 Flash 的檔案說清楚', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByText('把 Flash 動畫（.swf）拖到這裡')).toBeVisible();
  for (const name of ['召喚陣', '營火', '警報', '擲骰子'])
    await expect(page.getByRole('button', { name })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ruffle' })).toHaveAttribute(
    'href',
    'https://github.com/ruffle-rs/ruffle',
  );
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '筆記.txt', mimeType: 'text/plain', buffer: Buffer.from('不是動畫') });
  await expect(page.getByText('裡面沒有 Flash 動畫').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('播放：資訊、暫停、往前一格、從頭、靜音記住', async ({ page }) => {
  const errors = await open(page);
  await openFile(page, '方塊.swf', MOVE);
  await expect(page.getByTestId('movie-info')).toContainText('200 × 100');
  await expect(page.getByTestId('movie-info')).toContainText('10 格');
  await expect(page.getByTestId('movie-info')).toContainText('1.2 秒');
  await page.getByRole('button', { name: '暫停' }).click();
  expect((await session(page)).playing).toBe(false);

  const still = async () => {
    const [d] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: '存現在的畫面' }).click(),
    ]);
    return squareX(readPng(await bytesOf(d)).rgba, 200, 50);
  };
  const a = await still();
  expect((a - 20) % 10).toBe(0);
  await page.getByRole('button', { name: '往前一格' }).click();
  const b = await still();
  expect(b).toBe(a === 130 ? 20 : a + 10);

  await page.getByRole('button', { name: '靜音' }).click();
  await page.reload();
  await openFile(page, '方塊.swf', MOVE);
  await expect(page.getByRole('button', { name: '打開聲音' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('逐格錄製：每一格都對，存成 APNG、GIF、WebP、WAV', async ({ page }) => {
  const errors = await open(page);
  await openFile(page, '方塊.swf', MOVE);
  await record(page);
  const s = await session(page);
  expect(s.clip).toMatchObject({ width: 200, height: 100, fps: 10, audio: true });
  expect(s.clip?.frames).toHaveLength(12);

  const apng = await exportAs(page, 'APNG');
  expect(apng.name).toBe('方塊.png');
  const frames = composeApng(parseApng(apng.data));
  expect(frames.map((f) => squareX(f, 200, 50))).toEqual(
    Array.from({ length: 12 }, (_, i) => 20 + i * 10),
  );
  /* 沒開透明：底色是動畫的藍色 */
  expect([...(frames[0] as Uint8Array).slice(0, 4)]).toEqual([0, 0, 255, 255]);

  expect(parseGif((await exportAs(page, 'GIF')).data).frames).toHaveLength(12);
  expect(
    parseWebp((await exportAs(page, 'WebP')).data).filter((c) => c.fourcc === 'ANMF'),
  ).toHaveLength(12);

  const wav = await exportAs(page, 'WAV');
  const view = new DataView(wav.data.buffer, wav.data.byteOffset);
  const rate = view.getUint32(24, true);
  const loud = (seconds: number) => {
    let top = 0;
    const from = 44 + Math.round(seconds * rate) * 4;
    for (let i = from; i < from + rate * 0.05 * 4; i += 2)
      top = Math.max(top, Math.abs(view.getInt16(i, true)));
    return top;
  };
  expect((wav.data.length - 44) / 4 / rate).toBeCloseTo(1.2, 2);
  /* 第 6 格（0.5 秒）開始響，0.8 秒之後安靜 */
  expect(loud(0.3)).toBeLessThan(300);
  expect(loud(0.62)).toBeGreaterThan(8000);
  expect(loud(1.05)).toBeLessThan(300);
  expect(errors).toEqual([]);
});

test('背景透明、放大 2 倍、裁掉透明的邊、剪頭尾、減格', async ({ page }) => {
  const errors = await open(page);
  await openFile(page, '方塊.swf', MOVE);
  await page.getByRole('switch', { name: '背景透明' }).click();
  await ready(page);
  await tab(page, '錄製');
  await page.getByRole('combobox', { name: '大小' }).click();
  await page.getByRole('option', { name: /^2 倍（400 × 200）/ }).click();
  await record(page);
  await setNumber(page, '從第幾格', 3);
  await setNumber(page, '到第幾格', 6);
  await expect(page.getByTestId('cut-info')).toHaveText('留下 4 格，0.40 秒');
  await page.getByRole('radio', { name: '透明的邊' }).click();
  /* 方塊走過 x 40～300、y 80～120（2 倍），四周各留 2 px */
  await expect(page.getByTestId('crop-info')).toHaveText('264 × 44 px');
  const { data } = await exportAs(page, 'APNG');
  const frames = composeApng(parseApng(data));
  expect(frames.map((f) => squareX(f, 264, 22))).toEqual([42, 62, 82, 102]);
  expect((frames[0] as Uint8Array)[3]).toBe(0);

  await page.getByRole('radio', { name: '自己框' }).click();
  await expect(
    page.getByRole('slider', { name: '裁切範圍' }).or(page.getByLabel('裁切範圍')).first(),
  ).toBeVisible();
  await expect(page.getByTestId('crop-info')).toHaveText('320 × 160 px');
  const png = await exportAs(page, 'PNG');
  expect(readPng(png.data)).toMatchObject({ width: 320, height: 160 });
  expect(errors).toEqual([]);
});

test('影片：MP4 填底色、WebM 保留透明', async ({ page }) => {
  const errors = await open(page);
  await openFile(page, '方塊.swf', MOVE);
  await page.getByRole('switch', { name: '背景透明' }).click();
  await ready(page);
  await record(page);
  const probe = (data: Uint8Array, type: string) =>
    page.evaluate(
      async ([list, mime]) => {
        const v = document.createElement('video');
        v.muted = true;
        v.src = window.URL.createObjectURL(
          new Blob([Uint8Array.from(list as number[])], { type: mime as string }),
        );
        await new Promise((ok, bad) => {
          v.onloadeddata = ok;
          v.onerror = () => bad(new Error('影片打不開'));
        });
        /* 停在第一格的中間：剛載入時畫面可能還沒準備好 */
        await new Promise((ok) => {
          v.onseeked = ok;
          v.currentTime = 0.05;
        });
        const c = document.createElement('canvas');
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        const g = c.getContext('2d') as CanvasRenderingContext2D;
        g.drawImage(v, 0, 0);
        return {
          width: v.videoWidth,
          height: v.videoHeight,
          seconds: v.duration,
          corner: [...g.getImageData(4, 4, 1, 1).data],
          square: [...g.getImageData(30, 50, 1, 1).data],
        };
      },
      [[...data], type] as const,
    );
  const mp4 = await probe((await exportAs(page, 'MP4')).data, 'video/mp4');
  expect(mp4).toMatchObject({ width: 200, height: 100 });
  expect(mp4.seconds).toBeCloseTo(1.2, 1);
  expect(mp4.corner[2]).toBeGreaterThan(200);
  expect(mp4.corner[0]).toBeLessThan(60);
  const webm = await probe((await exportAs(page, 'WebM')).data, 'video/webm');
  expect(webm.corner[3]).toBeLessThan(20);
  expect(webm.square[3]).toBeGreaterThan(230);
  expect(webm.square[0]).toBeGreaterThan(180);
  expect(errors).toEqual([]);
});

test('從現在的畫面錄、先跳過幾秒、取消', async ({ page }) => {
  const errors = await open(page);
  await openFile(page, '方塊.swf', MOVE);
  await tab(page, '錄製');
  await setNumber(page, '先跳過', 0.5);
  await setNumber(page, '錄多久', 0.4);
  await page.getByRole('button', { name: '錄下這一段' }).click();
  await expect(page.getByTestId('cut-info')).toHaveText('留下 4 格，0.40 秒');
  const first = async () => {
    const { data } = await exportAs(page, 'APNG');
    return composeApng(parseApng(data)).map((f) => squareX(f, 200, 50));
  };
  expect(await first()).toEqual([70, 80, 90, 100]);
  /* 停在剛才那一段的結尾，接著錄 */
  await tab(page, '錄製');
  await page.getByRole('radio', { name: '現在的畫面' }).click();
  await page.getByRole('button', { name: '錄下這一段' }).click();
  await expect(page.getByTestId('cut-info')).toBeVisible();
  expect(await first()).toEqual([110, 120, 130, 20]);

  await tab(page, '錄製');
  await setNumber(page, '錄多久', 60);
  await page.getByRole('button', { name: '錄下這一段' }).click();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect.poll(async () => (await session(page)).recording).toBeNull();
  await expect(page.getByRole('tab', { name: '錄製', selected: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '錄下這一段' })).toBeEnabled();
  expect(errors).toEqual([]);
});

test('邊玩邊錄：點骰子之後畫面會變', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('button', { name: '擲骰子' }).click();
  await ready(page);
  await tab(page, '錄製');
  await page.getByRole('button', { name: '開始錄' }).click();
  await page.waitForTimeout(500);
  await page.getByTestId('flash-screen').click();
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: '停止' }).click();
  await expect(page.getByTestId('cut-info')).toBeVisible();
  const { clip } = await session(page);
  expect(clip?.frames.length).toBeGreaterThan(20);
  /* 點下去之前都是同一張 */
  expect(clip?.frames[3]).toBe(0);
  expect(new Set(clip?.frames).size).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});

test('分成好幾個檔：ZIP 一起讀；少了檔案時列出來，補上後就好', async ({ page }) => {
  await open(page);
  await openFile(page, 'main.swf', loader('data/part.swf'));
  await expect
    .poll(async () => (await session(page)).missing)
    .toEqual([{ name: 'data/part.swf', outside: false }]);
  await expect(page.getByText('data/part.swf')).toBeVisible();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: '加入檔案' }).click(),
  ]);
  await chooser.setFiles({
    name: 'part.swf',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(MOVE),
  });
  await expect(page.getByText('data/part.swf')).toBeHidden();
  await ready(page);
  await tab(page, '錄製');
  await setNumber(page, '錄多久', 1);
  await page.getByRole('button', { name: '錄下這一段' }).click();
  await expect(page.getByTestId('cut-info')).toBeVisible();
  const { data } = await exportAs(page, 'APNG');
  const seen = composeApng(parseApng(data)).map((f) => squareX(f, 200, 50));
  expect(Math.max(...seen)).toBeGreaterThan(20);

  const zip = zipSync({
    'game/main.swf': new Uint8Array(loader('data/part.swf')),
    'game/data/part.swf': MOVE,
    'game/readme.txt': strToU8('說明'),
  });
  await tab(page, '檔案');
  await openFile(page, 'game.zip', zip);
  await expect(page.getByRole('combobox', { name: '要播哪一個' })).toContainText('game/main.swf');
  await page.waitForTimeout(800);
  expect((await session(page)).missing).toEqual([]);
});

test('連到外面的網站一律擋下', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('example.net')) outside.push(r.url());
  });
  await open(page);
  await openFile(page, 'main.swf', loader('https://example.net/ad.swf'));
  await expect(page.getByText('這部動畫想連到外面的網站')).toBeVisible();
  expect(outside).toEqual([]);
});

test('壞掉的檔案說打不開，換一個就能繼續', async ({ page }) => {
  await open(page);
  const broken = MOVE.slice(0, 40);
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '壞.swf',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from(broken),
    });
  await expect(page.getByText('這個檔案打不開')).toBeVisible({ timeout: 40_000 });
  await openFile(page, '方塊.swf', MOVE);
  await expect(page.getByTestId('movie-info')).toContainText('200 × 100');
});

test('素材：聲音可以試聽，圖片與聲音打包下載', async ({ page }) => {
  const errors = await open(page);
  /* 一張 2 × 1、有透明度的點陣圖 */
  const image = [
    101,
    0,
    5,
    2,
    0,
    1,
    0,
    ...zlibSync(Uint8Array.from([128, 64, 0, 0, 255, 9, 8, 7])),
  ];
  const w = new ByteWriter();
  w.u16((36 << 6) | 63);
  w.u32(image.length);
  w.bytes(image);
  /* 兩張取了同一個名字 */
  const again = Uint8Array.from([102, ...image.slice(1)]);
  w.u16((36 << 6) | 63);
  w.u32(again.length);
  w.bytes(again);
  const name = [...strToU8('a:b/chest'), 0];
  w.u16((56 << 6) | (4 + name.length * 2 + 2));
  w.bytes([2, 0, 101, 0, ...name, 102, 0, ...name]);
  await openFile(page, '寶箱.swf', withTag(MOVE, w.done()));
  await tab(page, '素材');
  await expect(page.getByText('圖片（2）')).toBeVisible();
  await expect(page.getByText('聲音（1）')).toBeVisible();
  await expect(page.getByText('2 × 1').first()).toBeVisible();
  const [d] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '全部下載（ZIP）' }).click(),
  ]);
  expect(d.suggestedFilename()).toBe('寶箱.zip');
  const files = unzipSync(await bytesOf(d));
  const names = Object.keys(files).sort();
  expect(names).toEqual(['b_chest.png', 'b_chest_2.png', '聲音1.wav']);
  const png = readPng(files[names.find((n) => n.endsWith('.png')) ?? ''] as Uint8Array);
  expect([...png.rgba].slice(3)).toEqual([128, 9, 8, 7, 255]);
  expect(errors).toEqual([]);
});

for (const width of [1280, 390])
  test(`視覺基準：${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await noHorizontalScroll(page);
    await expect(page).toHaveScreenshot(`flash-player-${width}.png`, { fullPage: true });
    await page.getByRole('button', { name: '召喚陣' }).click();
    await ready(page);
    for (const name of ['檔案', '錄製', '素材']) {
      await tab(page, name);
      await noHorizontalScroll(page);
    }
    await record(page);
    await noHorizontalScroll(page);
  });
