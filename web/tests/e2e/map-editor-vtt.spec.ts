/**
 * 地圖編輯器：地圖圖片與 VTT 的牆與光源（2026-12-09，規格 1.20，F210～F227）：
 * - 從地圖圖片求格線（自己畫的測試圖：格寬 71.3、偏移 13.4／9.7）：自動偵測的誤差、重取樣後格線的位置、微調、一覽的「從地圖圖片」；
 * - 自動牆（自己畫的黑白地城：牆的數量與位置）、點房間、畫牆、門窗（切換、拖曳開門）、擦掉、光源、看視線（變暗的範圍）、找縫與補縫；
 * - 復原、存檔與重新開啟、匯出 JSON 帶 `vtt`；沒用新功能時地圖資料沒有 `vtt`；
 * - `.dd2vtt` 匯出（欄位、座標、門窗、光源、圖片）；六角格不能選；390 寬沒有橫向捲動。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';
import { waitForFileChooser } from '../helpers/fileChooser';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const TOOL_URL = `/${outputDir(getTool('map-editor') ?? { id: 'map-editor', status: 'next' })}/`;

interface Wall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'wall' | 'door' | 'window';
  open?: boolean;
}

type Hook = {
  __mapEditor: {
    engine: {
      worldToClient(x: number, y: number): { x: number; y: number };
      addImage(dataUrl: string): Promise<boolean>;
      serialize(): Record<string, unknown>;
      canvas: {
        getObjects(): {
          type: string;
          _layerName?: string;
          left: number;
          top: number;
          scaleX: number;
          width: number;
          height: number;
          getElement(): HTMLImageElement;
        }[];
        lowerCanvasEl: HTMLCanvasElement;
      };
      vtt: { walls: Wall[]; lights: { x: number; y: number; range: number; color: string }[] };
    };
    session: unknown;
  };
};

/* ---------- 共用 ---------- */

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

async function open(page: Page): Promise<string[]> {
  const errors = watchErrors(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(TOOL_URL);
  await expect(page.getByTestId('map-list')).toBeVisible();
  return errors;
}

async function ready(page: Page) {
  await expect(page.getByTestId('map-editor')).toBeVisible();
  await page.waitForFunction(() => !!(window as unknown as Hook).__mapEditor?.session);
}

async function createMap(page: Page, hex = false): Promise<void> {
  const dlg = page.getByTestId('new-map-dialog');
  await expect(page.getByTestId('map-list').getByText('讀取中…')).toHaveCount(0);
  if (!(await dlg.isVisible())) await page.getByRole('button', { name: '新增地圖' }).click();
  await expect(dlg).toBeVisible();
  if (hex) await dlg.getByRole('radio', { name: '六角格' }).click();
  await page.getByRole('button', { name: '建立並開啟' }).click();
  await ready(page);
}

async function toClient(page: Page, x: number, y: number) {
  return page.evaluate(
    ([wx, wy]) => (window as unknown as Hook).__mapEditor.engine.worldToClient(wx, wy),
    [x, y] as const,
  );
}

async function clickAt(page: Page, x: number, y: number, modifiers: 'Shift'[] = []) {
  const p = await toClient(page, x, y);
  for (const m of modifiers) await page.keyboard.down(m);
  await page.mouse.click(p.x, p.y);
  for (const m of modifiers) await page.keyboard.up(m);
}

async function dragWorld(page: Page, from: [number, number], to: [number, number], steps = 8) {
  const a = await toClient(page, ...from);
  const b = await toClient(page, ...to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps });
  await page.mouse.up();
}

const walls = (page: Page) =>
  page.evaluate(() => (window as unknown as Hook).__mapEditor.engine.vtt.walls);
const lights = (page: Page) =>
  page.evaluate(() => (window as unknown as Hook).__mapEditor.engine.vtt.lights);

/**
 * VTT 工具；檢視移到世界座標 (0, 0) 在畫布左上角往內 40 px（畫布下方中央的確定／取消列不會擋到要點的地方）
 */
async function vttTool(page: Page) {
  await page.locator('[data-testid="tool-rail"] [data-tool="vtt"]').click();
  await expect(page.getByTestId('vtt-panel')).toBeVisible();
  await page.evaluate(() => {
    const c = (
      window as unknown as {
        __mapEditor: { engine: { canvas: { setViewportTransform(v: number[]): void } } };
      }
    ).__mapEditor.engine.canvas;
    c.setViewportTransform([1, 0, 0, 1, 40, 40]);
  });
}

async function mode(page: Page, name: string) {
  await page.getByTestId('vtt-panel').getByRole('radio', { name, exact: true }).click();
}

function pngPixels(bytes: Buffer) {
  const chunks = parseChunks(bytes);
  const { width, height, colorType } = readIhdr(chunks);
  const z = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  return { width, height, data: decodePixels(z, width, height, colorType) };
}

const key = (b: Wall) => {
  const a = `${b.x1},${b.y1}`;
  const z = `${b.x2},${b.y2}`;
  return a < z ? `${a}-${z}` : `${z}-${a}`;
};

/* ---------- 自己畫的測試圖（在頁面的 canvas 上畫） ---------- */

/** 有格線的戰鬥地圖：格寬 cell、第一條線在 ox, oy（線寬 2，亞像素位置），一些家具 */
async function griddedPng(page: Page, w: number, h: number, cell: number, ox: number, oy: number) {
  return page.evaluate(
    ([W, H, C, OX, OY]) => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d') as CanvasRenderingContext2D;
      g.fillStyle = '#ded6c4';
      g.fillRect(0, 0, W, H);
      let s = 7;
      const rnd = () => {
        s = (s * 1103515245 + 12345) & 0x7fffffff;
        return s / 0x7fffffff;
      };
      g.fillStyle = '#966e46';
      for (let i = 0; i < 30; i++)
        g.fillRect(rnd() * W, rnd() * H, 10 + rnd() * 60, 10 + rnd() * 40);
      g.fillStyle = 'rgba(40,30,20,0.6)';
      for (let x = OX; x < W; x += C) g.fillRect(x - 1, 0, 2, H);
      for (let y = OY; y < H; y += C) g.fillRect(0, y - 1, W, 2);
      return c.toDataURL('image/png');
    },
    [w, h, cell, ox, oy] as const,
  );
}

/** 黑白地城（同單元測試）：暗底、三間房與走道、一根柱子 */
async function dungeonPng(page: Page) {
  return page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 540;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#141418';
    g.fillRect(0, 0, 720, 540);
    g.fillStyle = '#f0ece0';
    for (const [x0, y0, x1, y1] of [
      [72, 72, 288, 288],
      [288, 144, 432, 216],
      [432, 72, 648, 360],
      [180, 288, 252, 360],
      [144, 360, 360, 504],
    ])
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = '#141418';
    g.fillRect(504, 180, 72, 72);
    g.fillStyle = '#c8c0b4';
    for (let x = 50; x < 720; x += 72) g.fillRect(x, 0, 1, 540);
    return c.toDataURL('image/png');
  });
}

/** 彩色的房間：草地、木地板（木紋）、桌子、地毯 */
async function roomPng(page: Page) {
  return page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 600;
    c.height = 400;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#283c28';
    g.fillRect(0, 0, 600, 400);
    g.fillStyle = '#a8743f';
    g.fillRect(100, 80, 320, 240);
    g.fillStyle = '#8c6034';
    for (let y = 90; y < 320; y += 14) g.fillRect(100, y, 320, 1);
    g.fillStyle = '#5c3a1e';
    g.fillRect(200, 150, 100, 70);
    g.fillStyle = '#781e28';
    g.fillRect(330, 250, 30, 30);
    return c.toDataURL('image/png');
  });
}

async function addImage(page: Page, dataUrl: string) {
  await page.evaluate((u) => (window as unknown as Hook).__mapEditor.engine.addImage(u), dataUrl);
}

const b64 = (dataUrl: string) => Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');

/* ================= 從地圖圖片求格線 ================= */

test.describe('地圖圖片：求格線', () => {
  test('自動偵測（格寬 71.3、偏移 13.4／9.7）、重取樣成每格 100 px：格線落在 100 的倍數', async ({
    page,
  }) => {
    const errors = await open(page);
    await createMap(page);
    const png = await griddedPng(page, 1168, 875, 71.3, 13.4, 9.7);
    await vttTool(page);
    const chooser = await waitForFileChooser(page, () =>
      page.getByTestId('vtt-pick-image').click(),
    );
    await chooser.setFiles({ name: 'tavern.png', mimeType: 'image/png', buffer: b64(png) });
    const dlg = page.getByTestId('calib-dialog');
    await expect(dlg).toBeVisible();
    await expect(page.getByTestId('calib-message')).toContainText('找到格線');
    const info = (await page.getByTestId('calib-info').textContent()) ?? '';
    const m = /1 格＝([\d.]+) × ([\d.]+) px，第一條格線在 \(([\d.]+), ([\d.]+)\)/.exec(info);
    expect(m, info).not.toBeNull();
    const [cw, ch, ox, oy] = (m ?? []).slice(1).map(Number);
    expect(Math.abs(cw - 71.3)).toBeLessThan(0.03);
    expect(Math.abs(ch - 71.3)).toBeLessThan(0.03);
    expect(Math.abs(ox - 13.4)).toBeLessThan(0.2);
    expect(Math.abs(oy - 9.7)).toBeLessThan(0.2);
    /* 不重取樣時 20 格的偏移 */
    await expect(dlg).toContainText('20 格之後差');
    /* 微調：格寬打 71.3、偏移打 13.4／9.7（精確值） */
    const num = (label: string) => dlg.getByRole('spinbutton', { name: label, exact: true });
    await num('格寬').fill('71.3');
    await num('格寬').press('Enter');
    await num('偏移 X').fill('13.4');
    await num('偏移 X').press('Enter');
    await num('偏移 Y').fill('9.7');
    await num('偏移 Y').press('Enter');
    await expect(page.getByTestId('calib-info')).toContainText(
      '71.30 × 71.30 px，第一條格線在 (13.40, 9.70)',
    );
    await num('每格 px').fill('100');
    await num('每格 px').press('Enter');
    await expect(page.getByTestId('calib-out')).toHaveText(
      '重取樣：16 × 12 格，1600 × 1200 px（每格 100 px）',
    );
    await page.getByTestId('calib-confirm').click();
    await expect(dlg).toBeHidden();
    /* 放在最下層、左上角在原點、縮放 72 ÷ 100 */
    const img = await page.evaluate(() => {
      const o = (window as unknown as Hook).__mapEditor.engine.canvas.getObjects()[0];
      return {
        type: o.type,
        name: o._layerName,
        left: o.left,
        top: o.top,
        s: o.scaleX,
        w: o.width,
        h: o.height,
      };
    });
    expect(img).toEqual({
      type: 'image',
      name: '地圖圖片1',
      left: 0,
      top: 0,
      s: 0.72,
      w: 1600,
      h: 1200,
    });
    /* 重取樣後的格線：每一條都在 100 的倍數 ±0.6 px（暗線的重心） */
    const centers = await page.evaluate(() => {
      const o = (window as unknown as Hook).__mapEditor.engine.canvas.getObjects()[0];
      const el = o.getElement();
      const c = document.createElement('canvas');
      c.width = el.naturalWidth || (el as unknown as HTMLCanvasElement).width;
      c.height = el.naturalHeight || (el as unknown as HTMLCanvasElement).height;
      const g = c.getContext('2d') as CanvasRenderingContext2D;
      g.drawImage(el, 0, 0);
      const W = c.width;
      const H = c.height;
      const d = g.getImageData(0, 0, W, H).data;
      /* 每一欄的「暗度」（背景色 − 亮度，只算明顯變暗的），在 k × 100 ± 12 內取重心 */
      const col = new Float64Array(W);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const p = (y * W + x) * 4;
          col[x] += 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
        }
      const out: number[] = [];
      for (let k = 1; k < W / 100; k++) {
        let sum = 0;
        let wsum = 0;
        let max = 0;
        for (let x = k * 100 - 12; x <= k * 100 + 12; x++) max = Math.max(max, col[x]);
        for (let x = k * 100 - 12; x <= k * 100 + 12; x++) {
          const dark = Math.max(0, max - col[x] - H * 20);
          sum += dark * x;
          wsum += dark;
        }
        out.push(wsum ? sum / wsum : Number.NaN);
      }
      return out;
    });
    expect(centers).toHaveLength(15);
    centers.forEach((c, i) => {
      /* 線的中心在 k × 100（暗線畫在 x − 1～x＋1，像素中心是 x − 0.5） */
      expect(Math.abs(c - ((i + 1) * 100 - 0.5)), `第 ${i + 1} 條線`).toBeLessThan(0.6);
    });
    expect(errors).toEqual([]);
  });

  test('框一格、點一下移動參考點、太近時提示；一覽的「從地圖圖片」建立新地圖', async ({ page }) => {
    const errors = await open(page);
    await expect(page.getByTestId('map-list').getByText('讀取中…')).toHaveCount(0);
    if (await page.getByTestId('new-map-dialog').isVisible()) await page.keyboard.press('Escape');
    const png = await griddedPng(page, 700, 500, 50, 0, 0);
    const chooser = await waitForFileChooser(page, () =>
      page.getByTestId('list-from-image').click(),
    );
    await chooser.setFiles({ name: '酒館.png', mimeType: 'image/png', buffer: b64(png) });
    const dlg = page.getByTestId('calib-dialog');
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('textbox', { name: '地圖名稱' })).toHaveValue('酒館');
    await expect(page.getByTestId('calib-message')).toContainText('找到格線');
    /* 框一格：B 移到 A＋一格 */
    await dlg.getByRole('radio', { name: '框一格' }).click();
    const cellOf = async () => {
      const t = (await page.getByTestId('calib-info').textContent()) ?? '';
      return Number(/1 格＝([\d.]+) ×/.exec(t)?.[1]);
    };
    expect(Math.abs((await cellOf()) - 50)).toBeLessThan(0.05);
    await expect(page.getByTestId('calib-next')).toHaveText('下一下點：A');
    /* 在圖上點一下：A 移過去、下一個是 B */
    const vp = dlg.getByTestId('pan-zoom-viewport');
    const box = await vp.boundingBox();
    if (!box) throw new Error('no viewport');
    await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.6);
    await expect(page.getByTestId('calib-next')).toHaveText('下一下點：B');
    /* 偵測回來，建立並開啟 */
    await dlg.getByRole('button', { name: '自動偵測' }).click();
    await expect(dlg.getByRole('radio', { name: '兩個格子的角' })).toBeChecked();
    expect(Math.abs((await cellOf()) - 50)).toBeLessThan(0.05);
    await page.getByTestId('calib-confirm').click();
    await ready(page);
    await expect(page.getByTestId('map-name')).toHaveText('酒館');
    await expect
      .poll(() =>
        page.evaluate(() =>
          (window as unknown as Hook).__mapEditor.engine.canvas
            .getObjects()
            .map((o) => o._layerName),
        ),
      )
      .toEqual(['地圖圖片1']);
    expect(errors).toEqual([]);
  });
});

/* ================= 自動牆、點房間、畫牆、門窗 ================= */

test.describe('VTT 的牆', () => {
  test('黑白地城一鍵：24 段牆，位置剛好在牆的邊上；復原', async ({ page }) => {
    const errors = await open(page);
    await createMap(page);
    await addImage(page, await dungeonPng(page));
    await vttTool(page);
    await page.getByTestId('vtt-auto').click();
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 24 段・門 0・窗 0・光源 0');
    await expect(page.getByTestId('status-message')).toContainText('自動牆：24 段');
    const keys = new Set((await walls(page)).map(key));
    for (const w of [
      [72, 72, 288, 72],
      [288, 144, 432, 144],
      [648, 72, 648, 360],
      [252, 288, 252, 360],
      [504, 180, 576, 180],
    ] as const)
      expect(
        keys.has(key({ x1: w[0], y1: w[1], x2: w[2], y2: w[3], kind: 'wall' })),
        w.join(','),
      ).toBe(true);
    await expect(page.getByTestId('vtt-gaps')).toHaveText('沒有找到沒接上的縫');
    await page.keyboard.press('Control+z');
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 0 段・門 0・窗 0・光源 0');
    /* 圖片（物件）沒有因為復原而重新載入 */
    expect(
      await page.evaluate(
        () => (window as unknown as Hook).__mapEditor.engine.canvas.getObjects().length,
      ),
    ).toBe(1);
    expect(errors).toEqual([]);
  });

  test('點房間：木紋、桌子、地毯不影響，4 段牆；點在外面的草地不產生', async ({ page }) => {
    const errors = await open(page);
    await createMap(page);
    await addImage(page, await roomPng(page));
    await vttTool(page);
    await mode(page, '點房間');
    await clickAt(page, 150, 120);
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 4 段・門 0・窗 0・光源 0');
    const w = await walls(page);
    const xs = w.flatMap((b) => [b.x1, b.x2]);
    const ys = w.flatMap((b) => [b.y1, b.y2]);
    expect(Math.min(...xs)).toBeCloseTo(100, 0);
    expect(Math.max(...xs)).toBeCloseTo(420, 0);
    expect(Math.min(...ys)).toBeCloseTo(80, 0);
    expect(Math.max(...ys)).toBeCloseTo(320, 0);
    await clickAt(page, 20, 20);
    await expect(page.getByTestId('status-message')).toContainText('範圍太大');
    expect((await walls(page)).length).toBe(4);
    expect(errors).toEqual([]);
  });

  test('畫牆（吸附、封起來）、門窗（點一下切換、Shift 切開、拖曳開門）、擦掉', async ({ page }) => {
    const errors = await open(page);
    await createMap(page);
    await vttTool(page);
    /* 畫一個 3 × 3 格的房間：點回起點封起來 */
    await clickAt(page, 2, 3);
    await clickAt(page, 214, 1);
    await clickAt(page, 216, 218);
    await clickAt(page, 0, 216);
    await clickAt(page, 1, 1);
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 4 段・門 0・窗 0・光源 0');
    expect((await walls(page)).map(key).sort()).toEqual(
      ['0,0-216,0', '216,0-216,216', '0,216-216,216', '0,0-0,216'].sort(),
    );
    await expect(page.getByTestId('finish-bar')).toBeHidden();
    /* 一串的中途按 Enter 結束 */
    await clickAt(page, 288, 0);
    await clickAt(page, 360, 0);
    await expect(page.getByTestId('finish-bar')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('finish-bar')).toBeHidden();
    expect((await walls(page)).length).toBe(5);
    /* 門窗：點一下 → 門（關）→ 門（開）→ 窗 → 牆 */
    await mode(page, '門窗');
    const kindAt = async (i: number) => {
      const w = (await walls(page))[i];
      return `${w.kind}${w.open ? '+' : ''}`;
    };
    for (const want of ['door', 'door+', 'window', 'wall']) {
      await clickAt(page, 108, 2);
      await expect.poll(() => kindAt(0)).toBe(want);
    }
    await expect(page.getByTestId('status-message')).toContainText('改成牆');
    /* 沿著右邊的牆拖曳：開一扇門（中間 1 格） */
    await dragWorld(page, [216, 72], [216, 144]);
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 6 段・門 1・窗 0・光源 0');
    const door = (await walls(page)).find((b) => b.kind === 'door');
    expect(door).toMatchObject({ x1: 216, x2: 216 });
    expect(Math.abs((door?.y2 ?? 0) - (door?.y1 ?? 0))).toBeGreaterThan(60);
    /* Shift＋點：切開 */
    await clickAt(page, 108, 216, ['Shift']);
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 7 段・門 1・窗 0・光源 0');
    /* 擦掉 */
    await mode(page, '擦掉');
    await clickAt(page, 324, 1);
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 6 段・門 1・窗 0・光源 0');
    /* 復原 */
    await page.keyboard.press('Control+z');
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 7 段・門 1・窗 0・光源 0');
    expect(errors).toEqual([]);
  });

  test('找縫、補起來；光源（放、拖曳）、看視線：牆後面變暗、開門後亮起來', async ({ page }) => {
    const errors = await open(page);
    await createMap(page);
    await vttTool(page);
    /* 方形的房間，右下角留 6 px 的縫（吸附關掉才能留縫：Shift） */
    await page.keyboard.down('Shift');
    for (const [x, y] of [
      [0, 0],
      [216, 0],
      [216, 216],
      [6, 216],
    ] as const)
      await clickAt(page, x, y);
    await page.keyboard.up('Shift');
    await page.keyboard.press('Enter');
    await page.keyboard.down('Shift');
    await clickAt(page, 0, 216);
    await clickAt(page, 0, 0);
    await page.keyboard.up('Shift');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 4 段・門 0・窗 0・光源 0');
    await expect(page.getByTestId('vtt-gaps')).toContainText('可能漏光：1 處');
    await page.getByTestId('vtt-seal').click();
    await expect(page.getByTestId('vtt-gaps')).toHaveText('沒有找到沒接上的縫');
    /* 光源：點一下放、拖曳移動 */
    await mode(page, '光源');
    await clickAt(page, 108, 108);
    await expect.poll(async () => (await lights(page)).length).toBe(1);
    expect((await lights(page))[0]).toEqual({ x: 108, y: 108, range: 4, color: '#f5a623' });
    await dragWorld(page, [108, 108], [144, 72]);
    await expect.poll(async () => (await lights(page))[0]).toMatchObject({ x: 144, y: 72 });
    /* 看視線：試光放在房間裡；牆外（右邊 1 格）比房間裡暗 */
    await mode(page, '擦掉');
    await clickAt(page, 144, 72);
    await expect.poll(async () => (await lights(page)).length).toBe(0);
    await mode(page, '看視線');
    await dragWorld(page, [100, 100], [108, 108]);
    const lum = async (x: number, y: number) => {
      const p = await toClient(page, x, y);
      return page.evaluate(
        ([cx, cy]) => {
          const el = (window as unknown as Hook).__mapEditor.engine.canvas.lowerCanvasEl;
          const r = el.getBoundingClientRect();
          const k = el.width / r.width;
          const d = (el.getContext('2d') as CanvasRenderingContext2D).getImageData(
            Math.round((cx - r.left) * k),
            Math.round((cy - r.top) * k),
            1,
            1,
          ).data;
          return 0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2] + d[3] * 0;
        },
        [p.x, p.y] as const,
      );
    };
    /* 畫布底下是透明（棋盤格）：比較疊上去的暗幕的 alpha */
    const alpha = async (x: number, y: number) => {
      const p = await toClient(page, x, y);
      return page.evaluate(
        ([cx, cy]) => {
          const el = (window as unknown as Hook).__mapEditor.engine.canvas.lowerCanvasEl;
          const r = el.getBoundingClientRect();
          const k = el.width / r.width;
          return (el.getContext('2d') as CanvasRenderingContext2D).getImageData(
            Math.round((cx - r.left) * k),
            Math.round((cy - r.top) * k),
            1,
            1,
          ).data[3];
        },
        [p.x, p.y] as const,
      );
    };
    void lum;
    await expect.poll(() => alpha(260, 108)).toBeGreaterThan(150);
    expect(await alpha(150, 108)).toBeLessThan(80);
    /* 右邊的牆開一扇門、打開：牆外亮起來 */
    await mode(page, '門窗');
    await dragWorld(page, [216, 72], [216, 144]);
    await mode(page, '看視線');
    await clickAt(page, 216, 108);
    await expect
      .poll(async () => (await walls(page)).find((b) => b.kind === 'door')?.open)
      .toBe(true);
    await expect.poll(() => alpha(260, 108)).toBeLessThan(120);
    expect(errors).toEqual([]);
  });
});

/* ================= 存檔、既有資料、匯出 ================= */

test.describe('VTT：存檔與匯出', () => {
  test('沒用新功能時地圖資料沒有 vtt；畫了之後存檔、重新開啟、匯出 JSON 都帶著', async ({
    page,
  }) => {
    const errors = await open(page);
    await createMap(page);
    const before = await page.evaluate(() =>
      Object.keys((window as unknown as Hook).__mapEditor.engine.serialize()),
    );
    expect(before).not.toContain('vtt');
    await vttTool(page);
    await clickAt(page, 0, 0);
    await clickAt(page, 144, 0);
    await page.keyboard.press('Enter');
    await mode(page, '光源');
    await clickAt(page, 72, 72);
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 1 段・門 0・窗 0・光源 1');
    const data = await page.evaluate(() =>
      (window as unknown as Hook).__mapEditor.engine.serialize(),
    );
    expect(Object.keys(data).at(-1)).toBe('vtt');
    expect(data.vtt).toEqual({
      walls: [{ x1: 0, y1: 0, x2: 144, y2: 0, kind: 'wall' }],
      lights: [{ x: 72, y: 72, range: 4, color: '#f5a623' }],
    });
    await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved', {
      timeout: 8000,
    });
    await page.reload();
    await ready(page);
    await vttTool(page);
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 1 段・門 0・窗 0・光源 1');
    /* 一覽的匯出 JSON */
    await page.getByRole('button', { name: '地圖一覽' }).click();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('map-card').first().getByRole('button', { name: '匯出 JSON' }).click(),
    ]);
    const json = JSON.parse(readFileSync((await dl.path()) as string, 'utf8'));
    expect(json.vtt.walls).toHaveLength(1);
    expect(json.vtt.lights).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  test('.dd2vtt：欄位、座標（格）、門窗、光源、圖片', async ({ page }) => {
    const errors = await open(page);
    await createMap(page);
    await addImage(page, await dungeonPng(page));
    await vttTool(page);
    /* 牆：(72,72)→(288,72)→(288,288)；門在 (72,144)–(72,216)、窗在 (144,288)–(216,288) */
    await clickAt(page, 72, 72);
    await clickAt(page, 288, 72);
    await clickAt(page, 288, 288);
    await page.keyboard.press('Enter');
    await clickAt(page, 72, 144);
    await clickAt(page, 72, 216);
    await page.keyboard.press('Enter');
    await clickAt(page, 144, 288);
    await clickAt(page, 216, 288);
    await page.keyboard.press('Enter');
    await mode(page, '門窗');
    await clickAt(page, 72, 180);
    for (let i = 0; i < 3; i++) await clickAt(page, 180, 288);
    await mode(page, '光源');
    await clickAt(page, 180, 180);
    await expect(page.getByTestId('vtt-stats')).toHaveText('牆 2 段・門 1・窗 1・光源 1');
    /* 範圍 (72, 72)～(432, 360)：5 × 4 格 */
    await page.getByTestId('export-start').click();
    await clickAt(page, 72, 72);
    await clickAt(page, 432, 360);
    const dlg = page.getByTestId('export-dialog');
    await expect(dlg).toBeVisible();
    await dlg.getByRole('radio', { name: '.dd2vtt' }).click();
    await expect(page.getByTestId('export-dd2vtt-counts')).toHaveText(
      '牆 2 段・門窗 2 個・光源 1 個',
    );
    await dlg
      .getByRole('switch')
      .first()
      .click()
      .catch(() => undefined);
    const num = dlg.getByRole('spinbutton');
    await num.fill('100');
    await num.press('Enter');
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-download').click(),
    ]);
    expect(dl.suggestedFilename()).toBe('trpg-map_5x4.dd2vtt');
    const f = JSON.parse(readFileSync((await dl.path()) as string, 'utf8'));
    expect(f.format).toBe(0.3);
    expect(f.resolution).toEqual({
      map_origin: { x: 0, y: 0 },
      map_size: { x: 5, y: 4 },
      pixels_per_grid: 100,
    });
    expect(f.line_of_sight).toEqual([
      [
        { x: 0, y: 0 },
        { x: 3, y: 0 },
        { x: 3, y: 3 },
      ],
    ]);
    expect(f.objects_line_of_sight).toEqual([]);
    expect(f.portals).toEqual([
      {
        position: { x: 0, y: 1.5 },
        bounds: [
          { x: 0, y: 1 },
          { x: 0, y: 2 },
        ],
        rotation: 1.570796,
        closed: true,
        freestanding: false,
      },
      {
        position: { x: 1.5, y: 3 },
        bounds: [
          { x: 1, y: 3 },
          { x: 2, y: 3 },
        ],
        rotation: 0,
        closed: false,
        freestanding: false,
      },
    ]);
    expect(f.lights).toEqual([
      { position: { x: 1.5, y: 1.5 }, range: 4, intensity: 1, color: 'fff5a623', shadows: true },
    ]);
    expect(f.environment).toEqual({ baked_lighting: false, ambient_light: 'ffffffff' });
    const img = pngPixels(Buffer.from(f.image, 'base64'));
    expect([img.width, img.height]).toEqual([500, 400]);
    expect(errors).toEqual([]);
  });

  test('六角格：.dd2vtt 不能選、地圖圖片的按鈕停用；390 寬沒有橫向捲動', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      locale: 'zh-TW',
    });
    const page = await context.newPage();
    const errors = await open(page);
    await createMap(page, true);
    await vttTool(page);
    await expect(page.getByTestId('vtt-pick-image')).toBeDisabled();
    for (const m of ['畫牆', '門窗', '點房間', '光源', '看視線', '擦掉']) {
      await mode(page, m);
      const [sw, cw] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(sw, m).toBeLessThanOrEqual(cw);
    }
    await page.getByTestId('export-start').click();
    await clickAt(page, 0, 0);
    await clickAt(page, 216, 216);
    const dlg = page.getByTestId('export-dialog');
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('radio', { name: '.dd2vtt' })).toBeDisabled();
    await expect(page.getByTestId('export-dd2vtt-note')).toContainText('六角格');
    await context.close();
    expect(errors).toEqual([]);
  });

  test('390 寬：地圖圖片的對話框沒有橫向捲動', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      locale: 'zh-TW',
    });
    const page = await context.newPage();
    const errors = await open(page);
    await createMap(page);
    await vttTool(page);
    const png = await griddedPng(page, 800, 600, 64, 10, 20);
    const chooser = await waitForFileChooser(page, () =>
      page.getByTestId('vtt-pick-image').click(),
    );
    await chooser.setFiles({ name: 'm.png', mimeType: 'image/png', buffer: b64(png) });
    await expect(page.getByTestId('calib-dialog')).toBeVisible();
    await expect(page.getByTestId('calib-message')).toContainText('找到格線');
    const over = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]') as HTMLElement;
      return { sw: d.scrollWidth, cw: d.clientWidth, doc: document.documentElement.scrollWidth };
    });
    expect(over.sw).toBeLessThanOrEqual(over.cw);
    expect(over.doc).toBeLessThanOrEqual(390);
    await context.close();
    expect(errors).toEqual([]);
  });
});
