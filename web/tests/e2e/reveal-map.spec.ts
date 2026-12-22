/**
 * 地圖揭露台（建置產物 next/reveal-map/）的端對端測試：
 * - 開頁沒有錯誤、頁尾只有靈感來源；範例；放進圖片；
 * - 揭開與蓋住（格子、圓刷、方塊、多邊形、房間、整張）、Alt 反過來、復原與重做、隊伍自動揭開、標記、量距離、對齊格子；
 * - 玩家視窗：收到的資料裡沒有未揭開的像素、備註、沒公開的名字、檔名（逐像素比對）；重新整理、關掉再開、GM 重新整理都接得回來；
 *   黑畫面、換地圖、停在哪裡；被擋住時的說明；
 * - 兩個 GM 分頁；自動儲存、專案檔 ZIP；匯出 PNG（玩家看到的、遮罩）；從室內平面圖產生器送過來；
 * - 390／360／320 寬沒有橫向捲動；1280／390 視覺基準。
 */
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { getTool, outputDir } from '../../src/registry';

const URL = `/${outputDir(getTool('reveal-map') ?? { id: 'reveal-map', status: 'next' })}/`;
const KEY = 'trpg-toolkit:reveal-map';
const CHANNEL = 'trpg-toolkit:mirror:reveal-map';

async function routeFonts(target: Page | BrowserContext) {
  await target.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
}

function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

async function open(page: Page) {
  const errors = watch(page);
  await routeFonts(page.context());
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '地圖揭露台' })).toBeVisible();
  return errors;
}

const ready = (page: Page) => expect(page.getByTestId('ratio')).toContainText('已揭開');

async function openSample(page: Page) {
  const errors = await open(page);
  await page.getByTestId('start-sample').click();
  await ready(page);
  return errors;
}

/** 測試用的圖：每一點的顏色都不一樣，而且沒有黑的（漏出一點點都看得出來） */
async function picture(page: Page, w: number, h: number, seed = 1): Promise<Buffer> {
  const b64 = await page.evaluate(
    async ([w, h, seed]) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d') as CanvasRenderingContext2D;
      const img = ctx.createImageData(w, h);
      let s = seed * 7919 + 1;
      for (let i = 0; i < img.data.length; i += 4) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        img.data[i] = 60 + (s % 190);
        img.data[i + 1] = 60 + ((s >>> 8) % 190);
        img.data[i + 2] = 60 + ((s >>> 16) % 190);
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b as Blob), 'image/png'));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let out = '';
      for (let i = 0; i < bytes.length; i += 0x8000)
        out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(out);
    },
    [w, h, seed] as const,
  );
  return Buffer.from(b64, 'base64');
}

const addImage = (page: Page, name: string, buffer: Buffer) =>
  page
    .locator('input[type="file"][accept*="image/avif"]')
    .first()
    .setInputFiles({ name, mimeType: 'image/png', buffer });

interface Saved {
  maps: {
    id: string;
    name: string;
    fog: string;
    image: { id: string; width: number; height: number };
    grid: { kind: string; size: number; x: number; y: number };
    party: { x: number; y: number } | null;
    marks: { x: number; y: number; name: string; note: string; show: string }[];
    rooms: { name: string }[];
    frame: { x: number; y: number; width: number; height: number } | null;
  }[];
  play: Record<string, unknown>;
}
const saved = (page: Page): Promise<Saved> =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}')?.state?.data, KEY);

/** 作業裡的揭開範圍 → 每一點 0／1（測試自己解，不用工具的程式） */
function readFog(text: string, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h);
  if (!text) return out;
  const runs = inflateRawSync(Buffer.from(text, 'base64'));
  let at = 0;
  let on = 0;
  for (let i = 0; i < runs.length; ) {
    let n = 0;
    let shift = 1;
    let b: number;
    do {
      b = runs[i++];
      n += (b & 127) * shift;
      shift *= 128;
    } while (b & 128);
    if (on) out.fill(1, at, at + n);
    at += n;
    on ^= 1;
  }
  expect(at).toBe(w * h);
  return out;
}

/** 目前這張地圖的揭開範圍（遮罩和圖一樣大的小圖才用） */
async function fogOf(page: Page, i = 0) {
  const m = (await saved(page)).maps[i];
  const { width: w, height: h } = m.image;
  const mask = readFog(m.fog, w, h);
  return { at: (x: number, y: number) => mask[Math.floor(y) * w + Math.floor(x)], mask, w, h };
}
const total = (m: Uint8Array) => m.reduce((n, v) => n + v, 0);

/** 圖上的位置 → 畫面上的位置（沒有放大時圖在正中間） */
async function spot(page: Page, x: number, y: number) {
  const board = page.getByTestId('board');
  await board.scrollIntoViewIfNeeded();
  await expect(board).toHaveAttribute('data-scale', /./);
  const box = await board.boundingBox();
  const k = Number(await board.getAttribute('data-scale'));
  const id = await board.getAttribute('data-map');
  const map = (await saved(page)).maps.find((m) => m.id === id);
  if (!box || !map) throw new Error('沒有畫面');
  const { width, height } = map.image;
  return {
    x: box.x + box.width / 2 + (x - width / 2) * k,
    y: box.y + box.height / 2 + (y - height / 2) * k,
  };
}
async function drag(page: Page, points: [number, number][], alt = false) {
  const at = await Promise.all(points.map(([x, y]) => spot(page, x, y)));
  await page.mouse.move(at[0].x, at[0].y);
  if (alt) await page.keyboard.down('Alt');
  await page.mouse.down();
  for (const p of at.slice(1)) await page.mouse.move(p.x, p.y, { steps: 8 });
  await page.mouse.up();
  if (alt) await page.keyboard.up('Alt');
}
async function tap(page: Page, x: number, y: number) {
  const p = await spot(page, x, y);
  await page.mouse.click(p.x, p.y);
}
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const tool = (page: Page, id: string) => page.getByTestId(`tool-${id}`).click();

/** 玩家視窗（分頁）：開之前先裝一個同一個頻道的監聽，留下收到的每一則 */
async function openPlayer(page: Page) {
  const pv = await page.context().newPage();
  const errors = watch(pv);
  await pv.addInitScript((name) => {
    const log: unknown[] = [];
    (window as unknown as { __log: unknown[] }).__log = log;
    new BroadcastChannel(name).addEventListener('message', (e) => log.push(e.data));
  }, CHANNEL);
  await pv.goto(`${URL}#player`);
  return { pv, errors };
}
const showing = (pv: Page, status: 'map' | 'black' | 'waiting') =>
  expect(pv.getByTestId('player-view')).toHaveAttribute('data-status', status);

/** 把收到的小塊拼成整張，和「哪裡揭開了」逐像素比對；回傳文字的部分 */
async function audit(pv: Page, mask: Uint8Array, mw: number, mh: number) {
  return pv.evaluate(
    async ([b64, mw, mh]) => {
      const bin = atob(b64);
      const mask = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) mask[i] = bin.charCodeAt(i);
      interface Patch {
        x: number;
        y: number;
        w: number;
        h: number;
        rgba: ArrayBuffer | null;
      }
      type Msg = {
        type: string;
        data?: { kind: string; sheet?: { width: number; height: number }; list?: Patch[] };
      };
      const log = (window as unknown as { __log: Msg[] }).__log;
      let w = 0;
      let h = 0;
      let px = new Uint8Array(0);
      const texts: string[] = [];
      for (const m of log) {
        const d = m.data;
        if (!d) continue;
        texts.push(
          JSON.stringify(d, (_k, v) => (v instanceof ArrayBuffer ? `<${v.byteLength}>` : v)),
        );
        if (d.kind === 'scene' && d.sheet) {
          w = d.sheet.width;
          h = d.sheet.height;
          px = new Uint8Array(w * h * 4);
        }
        for (const t of d.list ?? []) {
          const from = t.rgba ? new Uint8Array(t.rgba) : new Uint8Array(t.w * t.h * 4);
          for (let y = 0; y < t.h; y++)
            px.set(from.subarray(y * t.w * 4, (y + 1) * t.w * 4), ((t.y + y) * w + t.x) * 4);
        }
      }
      let leaked = 0;
      let clear = 0;
      let hidden = 0;
      const colors: number[] = [];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4;
          /* 這個像素碰到的遮罩格（放大時一個像素可能跨兩格：兩格都蓋著才一定要是空的） */
          const x0 = Math.floor((x * mw) / w);
          const y0 = Math.floor((y * mh) / h);
          const x1 = Math.min(mw - 1, Math.floor(((x + 0.999) * mw) / w));
          const y1 = Math.min(mh - 1, Math.floor(((y + 0.999) * mh) / h));
          if (
            mask[y0 * mw + x0] ||
            mask[y0 * mw + x1] ||
            mask[y1 * mw + x0] ||
            mask[y1 * mw + x1]
          ) {
            if (px[p + 3] === 255) clear++;
            if (colors.length < 4000 && px[p + 3] === 255)
              colors.push(x, y, px[p], px[p + 1], px[p + 2]);
            continue;
          }
          hidden++;
          if (px[p] || px[p + 1] || px[p + 2] || px[p + 3]) leaked++;
        }
      return {
        w,
        h,
        leaked,
        hidden,
        clear,
        text: texts.join('\n'),
        colors,
      };
    },
    [Buffer.from(mask).toString('base64'), mw, mh] as const,
  );
}

/** 等玩家視窗收到最後一批：從現在起連續 700 ms 沒有新的訊息 */
async function quiet(pv: Page) {
  await pv.evaluate(() => {
    (window as unknown as { __t: number }).__t = performance.now();
  });
  await pv.waitForFunction(
    () => {
      const w = window as unknown as { __log: unknown[]; __n?: number; __t: number };
      if (w.__log.length !== w.__n) {
        w.__n = w.__log.length;
        w.__t = performance.now();
      }
      return performance.now() - w.__t > 700;
    },
    undefined,
    { polling: 50 },
  );
}

test.describe('地圖揭露台', () => {
  test('開頁：沒有錯誤、放進地圖的畫面、頁尾的靈感來源；放進圖片變成地圖', async ({ page }) => {
    const errors = await open(page);
    await expect(page.getByTestId('start')).toBeVisible();
    await expect(page.locator('footer')).toHaveText(/靈感來源：jkfrydendahl\/Hex-Atlas/);
    await addImage(page, '一樓.png', await picture(page, 480, 320));
    await ready(page);
    const d = await saved(page);
    expect(d.maps[0]).toMatchObject({
      name: '一樓',
      fog: '',
      image: { width: 480, height: 320 },
      grid: { kind: 'square', size: 20, x: 0, y: 0 },
    });
    await expect(page.getByTestId('ratio')).toHaveText('已揭開 0%');
    expect(errors).toEqual([]);
  });

  test('揭開與蓋住：格子、圓刷、方塊、多邊形、Alt 反過來、整張；復原與重做', async ({ page }) => {
    const errors = await open(page);
    await addImage(page, 'm.png', await picture(page, 960, 640));
    await ready(page);
    /* 格子（40 px）：點一下，周圍再一圈＝3 × 3 格 */
    await tap(page, 420, 300);
    let f = await fogOf(page);
    expect(total(f.mask)).toBe(120 * 120);
    expect([f.at(361, 241), f.at(479, 359), f.at(359, 300), f.at(481, 300)]).toEqual([1, 1, 0, 0]);
    /* 拖曳：經過的格子都揭開；一次拖曳一步復原 */
    await drag(page, [
      [100, 100],
      [500, 100],
    ]);
    f = await fogOf(page);
    expect([f.at(100, 100), f.at(300, 100), f.at(500, 130)]).toEqual([1, 1, 1]);
    await page.keyboard.press('Control+z');
    f = await fogOf(page);
    expect(total(f.mask)).toBe(120 * 120);
    await page.keyboard.press('Control+y');
    expect((await fogOf(page)).at(300, 100)).toBe(1);
    /* 圓刷：直徑 2 格＝80 px；按住 Alt 蓋回去 */
    await tool(page, 'brush');
    await tap(page, 800, 500);
    f = await fogOf(page);
    expect([f.at(800, 500), f.at(836, 500), f.at(844, 500)]).toEqual([1, 1, 0]);
    await drag(
      page,
      [
        [780, 500],
        [820, 500],
      ],
      true,
    );
    expect((await fogOf(page)).at(800, 500)).toBe(0);
    /* 方塊：貼齊格線的交點 */
    await tool(page, 'rect');
    await drag(page, [
      [603, 37],
      [718, 205],
    ]);
    f = await fogOf(page);
    expect([f.at(601, 41), f.at(719, 199), f.at(598, 100), f.at(721, 100), f.at(650, 201)]).toEqual(
      [1, 1, 0, 0, 0],
    );
    /* 蓋住：X 換過去 */
    await page.keyboard.press('x');
    await drag(page, [
      [640, 80],
      [680, 120],
    ]);
    expect((await fogOf(page)).at(660, 100)).toBe(0);
    await page.keyboard.press('x');
    /* 多邊形：三點，點回起點完成；不貼齊 */
    await page.keyboard.press('s');
    await tool(page, 'poly');
    await tap(page, 100, 400);
    await tap(page, 300, 400);
    await tap(page, 200, 600);
    await expect(page.getByTestId('hint')).toContainText('已經點了 3 點');
    await tap(page, 101, 401);
    f = await fogOf(page);
    expect([f.at(200, 450), f.at(110, 500), f.at(290, 500)]).toEqual([1, 0, 0]);
    /* 圈到一半按 Esc 取消 */
    const before = (await saved(page)).maps[0].fog;
    await tap(page, 500, 450);
    await tap(page, 600, 450);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('hint')).not.toContainText('已經點了');
    expect((await saved(page)).maps[0].fog).toBe(before);
    /* 整張：揭開要確認、蓋住不用 */
    await tab(page, '揭開');
    await page.getByTestId('reveal-all').click();
    await page.getByRole('button', { name: '全部揭開', exact: true }).last().click();
    await expect(page.getByTestId('ratio')).toHaveText('已揭開 100%');
    await page.getByTestId('hide-all').click();
    await expect(page.getByTestId('ratio')).toHaveText('已揭開 0%');
    expect((await saved(page)).maps[0].fog).toBe('');
    await page.keyboard.press('Control+z');
    await expect(page.getByTestId('ratio')).toHaveText('已揭開 100%');
    expect(errors).toEqual([]);
  });

  test('隊伍：點、拖曳（經過的地方也揭開）、方向鍵；關掉自動揭開；同一步復原', async ({ page }) => {
    const errors = await open(page);
    await addImage(page, 'm.png', await picture(page, 960, 640));
    await ready(page);
    await tool(page, 'party');
    await tap(page, 95, 95);
    let d = await saved(page);
    expect(d.maps[0].party).toEqual({ x: 100, y: 100 });
    /* 看得到周圍 2 格：21 格 */
    let f = await fogOf(page);
    expect(total(f.mask)).toBe(21 * 1600);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    d = await saved(page);
    expect(d.maps[0].party).toEqual({ x: 140, y: 140 });
    await page.keyboard.press('Control+z');
    d = await saved(page);
    expect(d.maps[0].party).toEqual({ x: 140, y: 100 });
    /* 拖曳：中間也揭開 */
    await drag(page, [
      [140, 100],
      [700, 100],
    ]);
    f = await fogOf(page);
    expect([f.at(400, 100), f.at(700, 100), f.at(400, 260)]).toEqual([1, 1, 0]);
    expect((await saved(page)).maps[0].party).toEqual({ x: 700, y: 100 });
    await page.keyboard.press('Control+z');
    f = await fogOf(page);
    expect(f.at(400, 100)).toBe(0);
    expect((await saved(page)).maps[0].party).toEqual({ x: 140, y: 100 });
    /* 關掉自動揭開 */
    await tab(page, '標記');
    await page.getByRole('switch', { name: '移動時自動揭開' }).click();
    const fog = (await saved(page)).maps[0].fog;
    await tap(page, 500, 500);
    d = await saved(page);
    expect(d.maps[0].party).toEqual({ x: 500, y: 500 });
    expect(d.maps[0].fog).toBe(fog);
    expect(errors).toEqual([]);
  });

  test('標記：放、改名字與備註、拖曳、刪掉；格子的鍵盤游標；量距離', async ({ page }) => {
    const errors = await open(page);
    await addImage(page, 'm.png', await picture(page, 960, 640));
    await ready(page);
    await tool(page, 'mark');
    await tap(page, 300, 300);
    await page.getByTestId('mark-name').fill('井');
    await page.getByTestId('mark-note').fill('井底有鑰匙');
    await page.getByRole('radio', { name: '只有圖示' }).click();
    let d = await saved(page);
    expect(d.maps[0].marks[0]).toMatchObject({
      x: 300,
      y: 300,
      name: '井',
      note: '井底有鑰匙',
      show: 'icon',
    });
    await drag(page, [
      [300, 300],
      [460, 380],
    ]);
    d = await saved(page);
    expect(d.maps[0].marks[0]).toMatchObject({ x: 460, y: 380 });
    /* 滑鼠移上去看得到備註 */
    const p = await spot(page, 460, 380);
    await page.mouse.move(p.x + 60, p.y);
    await page.mouse.move(p.x, p.y);
    await expect(page.getByTestId('viewport-tooltip')).toHaveText('井：井底有鑰匙');
    await page.getByTestId('mark-remove').click();
    expect((await saved(page)).maps[0].marks).toEqual([]);
    /* 鍵盤：格子工具的游標從中央開始，Enter 揭開 */
    await page.getByTestId('board').focus();
    await page.keyboard.press('g');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    const f = await fogOf(page);
    expect(total(f.mask)).toBe(9 * 1600);
    expect(f.at(540, 340)).toBe(1);
    /* 量距離：畫面上有「N 格」 */
    await tool(page, 'measure');
    await drag(page, [
      [100, 100],
      [500, 220],
    ]);
    await expect(page.getByTestId('hint')).toContainText('距離 10 格');
    expect(errors).toEqual([]);
  });

  test('格子：種類、大小、橫向幾格、拖曳格線、框格子對齊', async ({ page }) => {
    const errors = await open(page);
    await addImage(page, 'm.png', await picture(page, 960, 640));
    await ready(page);
    const across = page.getByRole('spinbutton', { name: '橫向幾格' });
    await across.fill('32');
    await across.press('Enter');
    expect((await saved(page)).maps[0].grid.size).toBe(30);
    await tool(page, 'align');
    await drag(page, [
      [200, 200],
      [212, 207],
    ]);
    let g = (await saved(page)).maps[0].grid;
    expect(Math.abs(g.x - 12)).toBeLessThan(1.6);
    expect(Math.abs(g.y - 7)).toBeLessThan(1.6);
    /* 框 5 × 5 格＝250 px → 1 格 50 px、起點 (10, 20) */
    await page.getByTestId('tool-box').click();
    await drag(page, [
      [110, 120],
      [360, 370],
    ]);
    g = (await saved(page)).maps[0].grid;
    expect(Math.abs(g.size - 50)).toBeLessThan(0.6);
    expect(Math.abs(g.x - 10)).toBeLessThan(3);
    expect(Math.abs(g.y - 20)).toBeLessThan(3);
    await page.keyboard.press('Escape');
    await page.getByRole('radio', { name: '六角格（尖頂）' }).click();
    expect((await saved(page)).maps[0].grid.kind).toBe('hex-pointy');
    await tool(page, 'cells');
    await tap(page, 480, 320);
    const f = await fogOf(page);
    /* 7 個六角格的面積（兩條平行邊的距離 g.size） */
    const area = 7 * g.size * g.size * (Math.sqrt(3) / 2);
    expect(Math.abs(total(f.mask) - area) / area).toBeLessThan(0.02);
    expect(errors).toEqual([]);
  });

  test('玩家視窗收到的資料：沒有未揭開的像素、備註、沒公開的名字、檔名（逐像素）', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const errors = await open(page);
    await addImage(page, '魔王城的祕密通道.png', await picture(page, 1600, 1000, 3));
    await ready(page);
    await page.getByTestId('map-name').fill('魔王城一樓');
    const { pv, errors: pvErrors } = await openPlayer(page);
    await showing(pv, 'map');
    await page.bringToFront();
    /* 三個標記：揭開的（名字公開）、揭開的（只有圖示）、沒揭開的 */
    await tool(page, 'mark');
    for (const [x, y, name, note, show] of [
      [500, 300, '旅店', '老闆是兇手', ''],
      [700, 300, '流沙', '掉下去 2D6', '只有圖示'],
      [1400, 800, '寶物庫', '鑰匙在旅店', ''],
    ] as const) {
      await tap(page, x, y);
      await page.getByTestId('mark-name').fill(name);
      await page.getByTestId('mark-note').fill(note);
      if (show) await page.getByRole('radio', { name: show }).click();
    }
    await tool(page, 'brush');
    await drag(page, [
      [300, 300],
      [900, 320],
      [820, 600],
    ]);
    await tool(page, 'cells');
    await tap(page, 200, 800);
    await tool(page, 'rect');
    await drag(page, [
      [1000, 100],
      [1300, 420],
    ]);
    /* 蓋回去一部分 */
    await page.keyboard.press('x');
    await drag(page, [
      [600, 250],
      [660, 400],
    ]);
    await page.keyboard.press('x');
    await quiet(pv);
    const f = await fogOf(page);
    const r = await audit(pv, f.mask, f.w, f.h);
    expect([r.w, r.h]).toEqual([1600, 1000]);
    expect(r.leaked).toBe(0);
    expect(r.hidden).toBeGreaterThan(1_000_000);
    expect(r.clear).toBeGreaterThan(150_000);
    /* 揭開的地方是原圖的顏色 */
    const same = await page.evaluate(
      async ([b64, colors]) => {
        const bin = atob(b64);
        const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const c = document.createElement('canvas');
        c.width = bmp.width;
        c.height = bmp.height;
        const ctx = c.getContext('2d') as CanvasRenderingContext2D;
        ctx.drawImage(bmp, 0, 0);
        const px = ctx.getImageData(0, 0, c.width, c.height).data;
        let bad = 0;
        for (let i = 0; i < colors.length; i += 5) {
          const p = (colors[i + 1] * c.width + colors[i]) * 4;
          if (px[p] !== colors[i + 2] || px[p + 1] !== colors[i + 3]) bad++;
        }
        return bad;
      },
      [(await picture(page, 1600, 1000, 3)).toString('base64'), r.colors] as const,
    );
    expect(same).toBe(0);
    /* 文字：公開的名字有，其他都沒有 */
    expect(r.text).toContain('旅店');
    const id = (await saved(page)).maps[0].image.id;
    for (const secret of ['兇手', '流沙', '2D6', '寶物庫', '鑰匙', '魔王城', '祕密', id])
      expect(r.text, secret).not.toContain(secret);
    const dom = await pv.content();
    for (const secret of ['兇手', '流沙', '寶物庫', '魔王城', id])
      expect(dom, secret).not.toContain(secret);
    expect(errors).toEqual([]);
    expect(pvErrors).toEqual([]);
  });

  test('遮罩比圖小的大圖、六角格、柔化：放大之後也不會透出去', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = await open(page);
    await addImage(page, 'big.png', await picture(page, 3000, 2000, 5));
    await ready(page);
    await page.getByRole('radio', { name: '六角格（平頂）' }).click();
    const { pv } = await openPlayer(page);
    await showing(pv, 'map');
    await page.bringToFront();
    await tap(page, 900, 900);
    await tool(page, 'brush');
    await drag(page, [
      [1500, 500],
      [2300, 1500],
    ]);
    for (const soft of ['0', '0.4']) {
      await tab(page, '揭開');
      const slider = page.getByRole('spinbutton', { name: '邊緣柔化' });
      await slider.fill(soft);
      await slider.press('Enter');
      await quiet(pv);
      const m = (await saved(page)).maps[0];
      /* 3000 × 2000 → 2048 × 1365 */
      const mask = readFog(m.fog, 2048, 1365);
      const r = await audit(pv, mask, 2048, 1365);
      expect([r.w, r.h]).toEqual([3000, 2000]);
      expect(r.leaked, `柔化 ${soft}`).toBe(0);
      expect(r.clear).toBeGreaterThan(20_000);
    }
    expect(errors).toEqual([]);
  });

  test('玩家視窗：重新整理、關掉再開、GM 重新整理都接回來；黑畫面；換地圖', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = await open(page);
    await addImage(page, 'a.png', await picture(page, 640, 480, 1));
    await ready(page);
    await tap(page, 320, 240);
    const first = await openPlayer(page);
    let { pv } = first;
    await showing(pv, 'map');
    const check = async (i: number) => {
      await quiet(pv);
      const f = await fogOf(page, i);
      const r = await audit(pv, f.mask, f.w, f.h);
      expect(r.leaked).toBe(0);
      expect(r.clear).toBeGreaterThan(1000);
    };
    await check(0);
    await pv.reload();
    await showing(pv, 'map');
    await check(0);
    await pv.close();
    ({ pv } = await openPlayer(page));
    await showing(pv, 'map');
    await check(0);
    /* GM 重新整理：玩家視窗一直有畫面，之後的變更也收得到 */
    await page.reload();
    await ready(page);
    await showing(pv, 'map');
    await page.bringToFront();
    await tap(page, 100, 100);
    await check(0);
    /* 換地圖時先切到黑畫面 */
    await addImage(page, 'b.png', await picture(page, 800, 480, 2));
    await expect(page.getByTestId('map-open')).toHaveCount(2);
    await ready(page);
    await tab(page, '玩家視窗');
    await page.getByRole('switch', { name: '換地圖時先切到黑畫面' }).click();
    await tab(page, '地圖');
    await page.getByTestId('map-open').first().click();
    await showing(pv, 'black');
    await expect(page.getByTestId('black-on')).toBeVisible();
    await ready(page);
    /* 黑畫面的時候改的不送 */
    const n = await pv.evaluate(() => (window as unknown as { __log: unknown[] }).__log.length);
    await tap(page, 500, 400);
    await quiet(pv);
    const later = await pv.evaluate(
      (n) =>
        (window as unknown as { __log: { data?: { kind: string } }[] }).__log
          .slice(n)
          .filter((m) => m.data && m.data.kind !== 'black').length,
      n,
    );
    expect(later).toBe(0);
    await page.keyboard.press('k');
    await showing(pv, 'map');
    await check(0);
    /* GM 關掉：畫面留著，過一會兒說一聲 */
    await page.close();
    await expect(pv.getByTestId('player-closed')).toBeVisible({ timeout: 15_000 });
    await showing(pv, 'map');
    expect(errors).toEqual([]);
    expect(first.errors).toEqual([]);
  });

  test('玩家視窗停在哪裡：跟著 GM、框起來的範圍、自己移動', async ({ page }) => {
    const errors = await open(page);
    await addImage(page, 'a.png', await picture(page, 960, 640, 1));
    await ready(page);
    const { pv } = await openPlayer(page);
    await showing(pv, 'map');
    await page.bringToFront();
    const camera = () =>
      pv.evaluate(() => {
        const log = (window as unknown as { __log: { data?: { state?: { camera: unknown } } }[] })
          .__log;
        return log.filter((m) => m.data?.state).at(-1)?.data?.state?.camera;
      });
    await expect.poll(camera).toBe('all');
    await tab(page, '玩家視窗');
    const pick = async (name: string) => {
      await page.getByTestId('player-view-select').click();
      await page.getByRole('option', { name }).click();
    };
    await pick('跟著 GM 的畫面');
    await expect.poll(async () => typeof (await camera())).toBe('object');
    const wide = (await camera()) as { width: number };
    await page.getByRole('button', { name: /^放大/ }).click();
    await page.getByRole('button', { name: /^放大/ }).click();
    await expect
      .poll(async () => ((await camera()) as { width: number }).width)
      .toBeLessThan(wide.width * 0.7);
    await page.getByRole('button', { name: /^看整張地圖/ }).click();
    await pick('框起來的範圍');
    await page.getByTestId('tool-frame').click();
    await drag(page, [
      [100, 100],
      [500, 400],
    ]);
    await expect
      .poll(async () => {
        const c = (await camera()) as { x: number; y: number; width: number; height: number };
        return typeof c === 'object' && Math.abs(c.x - 100) < 3 && Math.abs(c.width - 400) < 4;
      })
      .toBe(true);
    await pick('玩家視窗自己移動');
    await expect.poll(camera).toBe('free');
    await pv.bringToFront();
    await pv.mouse.move(400, 300);
    await expect(pv.getByRole('button', { name: '看整張地圖' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('開啟玩家視窗：獨立的視窗、拿不到 GM 的視窗；被擋住、不支援時有說明', async ({
    page,
    context,
  }) => {
    await openSample(page);
    const [pv] = await Promise.all([
      context.waitForEvent('page'),
      page.getByTestId('open-player').click(),
    ]);
    await showing(pv, 'map');
    expect(await pv.evaluate(() => window.opener)).toBeNull();
    /* GM 的程式、作業不會在玩家視窗裡執行：沒有 GM 的標題與設定欄 */
    await expect(pv.getByRole('tab')).toHaveCount(0);
    await pv.close();
    await page.evaluate(() => {
      window.open = () => null;
    });
    await page.getByTestId('open-player').click();
    await expect(page.getByTestId('player-blocked')).toContainText('瀏覽器擋住了新視窗');
    const [tabbed] = await Promise.all([
      context.waitForEvent('page'),
      page.getByTestId('open-player-tab').click(),
    ]);
    await showing(tabbed, 'map');
    expect(await tabbed.evaluate(() => window.opener)).toBeNull();
    await tabbed.close();
    const old = await context.newPage();
    await old.addInitScript(() => {
      // @ts-expect-error 模擬沒有 BroadcastChannel 的瀏覽器
      delete window.BroadcastChannel;
    });
    await old.goto(URL);
    await ready(old);
    await expect(old.getByTestId('open-player')).toBeDisabled();
    await expect(old.getByText('玩家視窗收不到地圖')).toBeVisible();
    await old.goto('about:blank');
    await old.goto(`${URL}#player`);
    await expect(old.getByTestId('player-waiting')).toContainText('請換新版的瀏覽器');
  });

  test('兩個 GM 分頁：互相跟著更新、不會蓋掉；玩家視窗聽最後操作的那一個', async ({
    page,
    context,
  }) => {
    test.setTimeout(150_000);
    const errors = await open(page);
    await addImage(page, 'a.png', await picture(page, 960, 640, 1));
    await ready(page);
    await tap(page, 100, 100);
    const other = await context.newPage();
    const otherErrors = watch(other);
    await other.goto(URL);
    await ready(other);
    await other.bringToFront();
    await tap(other, 500, 300);
    /* 第一個分頁跟著更新，再改也不會把第二個分頁改的蓋掉 */
    await expect(page.getByTestId('ratio')).toHaveText('已揭開 5%');
    const { pv } = await openPlayer(page);
    await showing(pv, 'map');
    await page.bringToFront();
    await tap(page, 800, 500);
    await expect(other.getByTestId('ratio')).toHaveText('已揭開 7%');
    const f = await fogOf(page);
    expect([f.at(100, 100), f.at(500, 300), f.at(800, 500)]).toEqual([1, 1, 1]);
    await quiet(pv);
    const r = await audit(pv, f.mask, f.w, f.h);
    expect(r.leaked).toBe(0);
    /* 關掉一個，另一個接手；不會說「GM 的分頁關掉了」 */
    await page.close();
    await other.bringToFront();
    await tap(other, 800, 100);
    await quiet(pv);
    const g = await fogOf(other);
    expect(total(g.mask)).toBeGreaterThan(total(f.mask));
    const s = await audit(pv, g.mask, g.w, g.h);
    expect(s.leaked).toBe(0);
    expect(s.clear).toBeGreaterThan(r.clear);
    /* 「關掉了」之後又有新的畫面送來 */
    const kinds = await pv.evaluate(() =>
      (window as unknown as { __log: { type: string }[] }).__log.map((m) => m.type),
    );
    expect(kinds.lastIndexOf('state')).toBeGreaterThan(kinds.lastIndexOf('bye'));
    await expect(pv.getByTestId('player-closed')).toHaveCount(0);
    expect(errors).toEqual([]);
    expect(otherErrors).toEqual([]);
  });

  test('自動儲存、專案檔 ZIP（含圖）來回；清空可以復原；別的工具的檔不收', async ({ page }) => {
    const errors = await openSample(page);
    await tool(page, 'rooms');
    await tap(page, 800, 600);
    const before = await saved(page);
    expect(before.maps[0].fog).not.toBe('');
    await page.reload();
    await ready(page);
    expect(await saved(page)).toEqual(before);
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.keyboard.press('Control+s'),
    ]);
    expect(dl.suggestedFilename()).toMatch(/^地圖揭露台_\d{8}\.zip$/);
    const zip = readFileSync((await dl.path()) as string);
    const files = unzipSync(new Uint8Array(zip));
    expect(Object.keys(files).sort()).toEqual(
      [`files/${before.maps[0].image.id}.png`, 'project.json'].sort(),
    );
    const project = JSON.parse(new TextDecoder().decode(files['project.json']));
    expect(project).toMatchObject({ tool: 'reveal-map', version: 1 });
    expect(project.data).toEqual(before);
    /* 清空 */
    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: /全部重來|清空|重設/ }).click();
    await page.getByRole('button', { name: '清空', exact: true }).click();
    await expect(page.getByTestId('start')).toBeVisible();
    /* 開啟 */
    const pick = async (name: string, buffer: Buffer) => {
      await page.getByRole('button', { name: '專案' }).click();
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.getByRole('menuitem', { name: '開啟專案檔' }).click(),
      ]);
      await chooser.setFiles({ name, mimeType: 'application/zip', buffer });
    };
    const accept = () =>
      page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
    await pick('p.zip', zip);
    await accept();
    await ready(page);
    expect(await saved(page)).toEqual(before);
    await pick(
      'x.json',
      Buffer.from('{"format":"trpg-toolkit-project","tool":"map-fx","data":{}}'),
    );
    await expect(page.getByText('這是其他工具（map-fx）的專案檔').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('匯出：玩家看到的（黑、透明）、遮罩（黑幕、黑白），逐像素對照', async ({ page }) => {
    const errors = await open(page);
    await addImage(page, '地下室.png', await picture(page, 640, 480, 4));
    await ready(page);
    await tap(page, 320, 240);
    const f = await fogOf(page);
    const run = async () => {
      await page.getByRole('button', { name: /^匯出 / }).click();
      const link = page
        .getByRole('link', { name: /下載/ })
        .or(page.getByRole('button', { name: /^下載/ }));
      const [dl] = await Promise.all([page.waitForEvent('download'), link.first().click()]);
      const b64 = readFileSync((await dl.path()) as string).toString('base64');
      return {
        name: dl.suggestedFilename(),
        ...(await page.evaluate(
          async ([b64, mask64]) => {
            const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
            const bmp = await createImageBitmap(new Blob([bytes(b64)], { type: 'image/png' }));
            const c = document.createElement('canvas');
            c.width = bmp.width;
            c.height = bmp.height;
            const ctx = c.getContext('2d') as CanvasRenderingContext2D;
            ctx.drawImage(bmp, 0, 0);
            const px = ctx.getImageData(0, 0, c.width, c.height).data;
            const mask = bytes(mask64);
            const out = { w: c.width, h: c.height, hidden: new Set<string>(), deep: '' };
            for (let i = 0; i < mask.length; i++)
              if (!mask[i]) out.hidden.add([...px.slice(i * 4, i * 4 + 4)].join());
            const p = (240 * c.width + 320) * 4;
            out.deep = [...px.slice(p, p + 4)].join();
            return { ...out, hidden: [...out.hidden] };
          },
          [b64, Buffer.from(f.mask).toString('base64')] as const,
        )),
      };
    };
    let r = await run();
    expect(r.name).toBe('揭露地圖_地下室.png');
    expect([r.w, r.h]).toEqual([640, 480]);
    expect(r.hidden).toEqual(['0,0,0,255']);
    const color = r.deep;
    expect(color).not.toBe('0,0,0,255');
    await page.getByRole('switch', { name: '沒揭開的地方透明' }).click();
    r = await run();
    expect(r.hidden).toEqual(['0,0,0,0']);
    expect(r.deep).toBe(color);
    await page.getByRole('radio', { name: '只有遮罩（PNG）' }).click();
    r = await run();
    expect(r.name).toBe('揭露遮罩_地下室.png');
    expect(r.hidden).toEqual(['0,0,0,255']);
    expect(r.deep).toBe('0,0,0,0');
    await page.getByRole('radio', { name: '黑白（白＝揭開）' }).click();
    r = await run();
    expect(r.hidden).toEqual(['0,0,0,255']);
    expect(r.deep).toBe('255,255,255,255');
    expect(errors).toEqual([]);
  });

  test('從室內平面圖產生器送過來：格子對齊、房間一間一間揭開', async ({ page, context }) => {
    test.setTimeout(150_000);
    const plan = getTool('floor-plan');
    await routeFonts(context);
    await page.goto(`/${outputDir(plan ?? { id: 'floor-plan', status: 'live' })}/`);
    await page.getByRole('button', { name: /^匯出/ }).first().click();
    await expect(page.getByTestId('export-dialog')).toBeVisible();
    const [rv] = await Promise.all([
      context.waitForEvent('page'),
      page.getByTestId('export-send-reveal').click(),
    ]);
    const errors = watch(rv);
    await ready(rv);
    const d = await saved(rv);
    const m = d.maps[0];
    expect(m.rooms.length).toBeGreaterThan(2);
    expect(m.grid.kind).toBe('square');
    expect(rv.url()).not.toContain('handoff');
    /* 送過來之後工具是「房間」、分頁是「揭開」：清單上揭開第一間 */
    await expect(rv.getByTestId('board')).toHaveAttribute('data-tool', 'rooms');
    const row = rv.getByTestId('rooms').locator('li').first();
    await expect(row).toHaveAttribute('data-shown', 'false');
    await row.getByRole('button').click();
    await expect(row).toHaveAttribute('data-shown', 'true');
    await expect(rv.getByTestId('rooms').locator('li[data-shown="true"]')).toHaveCount(1);
    await row.getByRole('button').click();
    await expect(rv.getByTestId('rooms').locator('li[data-shown="true"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('室內平面圖送的東西和送給地圖演出產生器的完全一樣；分頁被擋住時之後會問', async ({
    page,
    context,
  }) => {
    test.setTimeout(150_000);
    await routeFonts(context);
    const plan = getTool('floor-plan') ?? { id: 'floor-plan', status: 'live' as const };
    await page.goto(`/${outputDir(plan)}/`);
    await page.evaluate(() => {
      window.open = () => null;
    });
    await page.getByRole('button', { name: /^匯出/ }).first().click();
    await page.getByTestId('export-send-fx').click();
    await expect(page.getByText('瀏覽器擋住了新分頁').first()).toBeVisible();
    await expect(page.getByTestId('export-send-reveal')).toBeEnabled();
    await page.getByTestId('export-send-reveal').click();
    await expect(page.getByText('請自己打開地圖揭露台').first()).toBeVisible();
    const sent = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((ok, no) => {
        const r = indexedDB.open('trpg-toolkit:handoff');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error);
      });
      const get = (key: string) =>
        new Promise<Record<string, unknown>>((ok) => {
          const r = db.transaction('kv').objectStore('kv').get(key);
          r.onsuccess = () => ok(r.result);
        });
      const out = [];
      for (const key of ['map-fx', 'reveal-map']) {
        const { blob, id, createdAt, to, ...rest } = await get(key);
        const hash = await crypto.subtle.digest('SHA-256', await (blob as Blob).arrayBuffer());
        out.push({ to, text: JSON.stringify(rest), hash: [...new Uint8Array(hash)].join() });
      }
      db.close();
      return out;
    });
    expect(sent.map((x) => x.to)).toEqual(['map-fx', 'reveal-map']);
    expect(sent[1].text).toBe(sent[0].text);
    expect(sent[1].hash).toBe(sent[0].hash);
    expect(sent[1].text).toContain('"rooms"');
    /* 自己打開：問要不要加入 */
    await page.goto(URL);
    const ask = page.getByRole('alertdialog');
    await expect(ask).toContainText('加入從室內平面圖產生器送來的地圖？');
    await ask.getByRole('button', { name: '加入', exact: true }).click();
    await ready(page);
    expect((await saved(page)).maps).toHaveLength(1);
    await page.reload();
    await ready(page);
    await expect(ask).toHaveCount(0);
  });

  test('觸控：一指塗、兩指縮放時取消塗到一半的', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      locale: 'zh-TW',
    });
    const page = await context.newPage();
    const errors = await open(page);
    await addImage(page, 'm.png', await picture(page, 640, 480));
    await ready(page);
    await tool(page, 'brush');
    const cdp = await context.newCDPSession(page);
    const touch = (type: string, touchPoints: { x: number; y: number; id: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints } as never);
    const a = await spot(page, 200, 200);
    const b = await spot(page, 400, 200);
    await touch('touchStart', [{ ...a, id: 1 }]);
    for (let i = 1; i <= 6; i++)
      await touch('touchMove', [{ x: a.x + ((b.x - a.x) * i) / 6, y: a.y, id: 1 }]);
    await touch('touchEnd', []);
    await expect.poll(async () => (await fogOf(page)).at(300, 200)).toBe(1);
    const before = (await saved(page)).maps[0].fog;
    const scale = Number(await page.getByTestId('board').getAttribute('data-scale'));
    const c = await spot(page, 320, 380);
    await touch('touchStart', [{ ...c, id: 1 }]);
    await touch('touchMove', [{ x: c.x + 8, y: c.y, id: 1 }]);
    await touch('touchStart', [
      { x: c.x + 8, y: c.y, id: 1 },
      { x: c.x + 60, y: c.y - 40, id: 2 },
    ]);
    for (let i = 1; i <= 5; i++)
      await touch('touchMove', [
        { x: c.x + 8 - i * 10, y: c.y, id: 1 },
        { x: c.x + 60 + i * 10, y: c.y - 40, id: 2 },
      ]);
    await touch('touchEnd', []);
    await expect
      .poll(async () => Number(await page.getByTestId('board').getAttribute('data-scale')))
      .toBeGreaterThan(scale * 1.3);
    expect((await saved(page)).maps[0].fog).toBe(before);
    await expect(page.getByTestId('hint')).toContainText('兩指縮放與平移');
    expect(errors).toEqual([]);
    await context.close();
  });

  for (const width of [390, 360, 320])
    test(`${width} 寬：每個分頁都沒有橫向捲動`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const errors = await openSample(page);
      for (const name of ['地圖', '揭開', '標記', '玩家視窗']) {
        await tab(page, name);
        if (name === '標記') await page.getByTestId('mark-row').first().click();
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(over, name).toBe(0);
      }
      expect(errors).toEqual([]);
    });

  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const)
    test(`視覺基準 ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openSample(page);
      await tool(page, 'rooms');
      await tap(page, 800, 600);
      await expect(page.getByTestId('ratio')).toHaveText(/已揭開 1\d%/);
      await tab(page, '標記');
      await page.reload();
      await ready(page);
      await page.evaluate(() => document.fonts.ready);
      await page.mouse.move(2, 2);
      await expect(page).toHaveScreenshot(`reveal-map-${width}.png`, {
        fullPage: true,
        mask: [page.getByText(/已自動儲存/)],
      });
    });

  test('視覺基準：玩家視窗', async ({ page }) => {
    await openSample(page);
    await tool(page, 'rooms');
    await tap(page, 800, 600);
    const { pv } = await openPlayer(page);
    await pv.setViewportSize({ width: 960, height: 640 });
    await showing(pv, 'map');
    await quiet(pv);
    /* 按鈕藏起來、淡入結束 */
    await expect(pv.getByRole('button').first().locator('..')).toHaveCSS('opacity', '0');
    await expect(pv).toHaveScreenshot('reveal-map-player.png');
  });
});
