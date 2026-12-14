/**
 * 介面質感第三批（2026-12-13；紀錄 docs/refactor/internal/2026-12-ui-polish.md 第三批）：工作台與作品陰影。
 * - Stage 的 surface="desk"：舞台區域是工作台（--desk＋點格），作品沒有外框線、只有兩層陰影，棋盤格只在作品裡；不給時照舊；
 * - PanZoomViewport 的 surface="desk"＋sheet：陰影和畫布同一格搬到作品的位置（平移、縮放後仍貼齊畫好的作品）；
 * - 高對比（prefers-contrast: more）不畫點格、作品的邊用輸入框邊框的顏色；強制色彩模式不畫點格、作品有外框；
 * - 減少動態時沒有動畫；
 * - 試用的三個工具：handout-maker（Stage）、room-layout（工作台「跟著介面」是新的預設，存過的值意思不變）、world-map（自己的畫布）；
 * - 窄畫面 390／360／320 × 深淺色沒有橫向捲動、作品沒有被裁掉；
 * - 視覺基準：元件展示頁的工作台示範（深色、淺色）。
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const url = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;

const T = {
  dark: {
    desk: 'rgb(20, 19, 24)',
    dot: 'rgb(48, 45, 56)',
    borderStrong: 'rgb(119, 114, 127)',
  },
  light: {
    desk: 'rgb(236, 232, 225)',
    dot: 'rgb(205, 198, 186)',
    borderStrong: 'rgb(138, 132, 122)',
  },
} as const;

/** 每一頁的錯誤（同一個 page 換頁也記在同一份）；Google Fonts 改成空樣式（離線也能跑） */
const watched = new WeakMap<Page, string[]>();
async function open(page: Page, id: string, heading: string) {
  let errors = watched.get(page);
  if (!errors) {
    const list: string[] = [];
    errors = list;
    watched.set(page, list);
    page.on('pageerror', (e) => list.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') list.push(`console: ${m.text()}`);
    });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
      r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
    );
  }
  await page.goto(url(id));
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  return errors;
}

/** 等兩格（畫布在 requestAnimationFrame 裡重畫） */
const frames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function openDeskDemo(page: Page) {
  const errors = await open(page, '_gallery', '元件展示');
  await page.getByRole('tab', { name: '圖片' }).click();
  await expect(page.getByTestId('gallery-desk')).toBeVisible();
  return errors;
}

function look(loc: Locator) {
  return loc.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      bg: cs.backgroundColor,
      image: cs.backgroundImage,
      shadow: cs.boxShadow,
      border: cs.borderTopWidth,
      outline: `${cs.outlineStyle} ${cs.outlineWidth}`,
      transition: cs.transitionDuration,
    };
  });
}

/** box-shadow 的各層（逗號分開，括號裡的逗號不算） */
const layers = (shadow: string) => shadow.split(/,(?![^(]*\))/).map((x) => x.trim());
/** box-shadow 的層數（計算值的顏色都寫成 rgb()／rgba()） */
const layerCount = (shadow: string) => (shadow === 'none' ? 0 : layers(shadow).length);

/**
 * 陰影的元素和畫布上畫好的作品貼齊：作品四邊往內 3 px 是不透明的、往外 3 px 是透明的
 * （只看落在畫布裡的點；作品放大到畫布外的邊不看）
 */
async function expectSheetOnArt(sheet: Locator, canvas: Locator) {
  const rect = await sheet.evaluate((el) => el.getBoundingClientRect().toJSON());
  const res = await canvas.evaluate(
    (c: HTMLCanvasElement, s: { left: number; right: number; top: number; bottom: number }) => {
      const r = c.getBoundingClientRect();
      const k = c.width / r.width;
      const ctx = c.getContext('2d') as CanvasRenderingContext2D;
      const inC = (x: number, y: number) =>
        x > r.left + 1 && x < r.right - 1 && y > r.top + 1 && y < r.bottom - 1;
      const alpha = (x: number, y: number) =>
        inC(x, y)
          ? ctx.getImageData(Math.floor((x - r.left) * k), Math.floor((y - r.top) * k), 1, 1)
              .data[3]
          : null;
      const midX = Math.min(Math.max((s.left + s.right) / 2, r.left + 4), r.right - 4);
      const midY = Math.min(Math.max((s.top + s.bottom) / 2, r.top + 4), r.bottom - 4);
      return [
        { at: 'left', inside: alpha(s.left + 3, midY), outside: alpha(s.left - 3, midY) },
        { at: 'right', inside: alpha(s.right - 3, midY), outside: alpha(s.right + 3, midY) },
        { at: 'top', inside: alpha(midX, s.top + 3), outside: alpha(midX, s.top - 3) },
        { at: 'bottom', inside: alpha(midX, s.bottom - 3), outside: alpha(midX, s.bottom + 3) },
      ];
    },
    rect,
  );
  const seen = res.flatMap((p) => [p.inside, p.outside]).filter((a) => a !== null);
  expect(seen.length, '至少兩個點落在畫布裡').toBeGreaterThanOrEqual(2);
  for (const p of res) {
    if (p.inside !== null) expect(p.inside, `${p.at} 往內`).toBe(255);
    if (p.outside !== null) expect(p.outside, `${p.at} 往外`).toBe(0);
  }
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

/** 作品沒有被裁掉：作品的左右在外框裡 */
async function within(inner: Locator, outer: Locator, label: string) {
  const a = (await inner.boundingBox()) as { x: number; y: number; width: number };
  const b = (await outer.boundingBox()) as { x: number; y: number; width: number };
  expect(a.x, `${label}：左邊`).toBeGreaterThanOrEqual(b.x - 0.5);
  expect(a.x + a.width, `${label}：右邊`).toBeLessThanOrEqual(b.x + b.width + 0.5);
}

for (const scheme of ['dark', 'light'] as const) {
  test.describe(scheme === 'dark' ? '深色' : '淺色', () => {
    test.use({ colorScheme: scheme });
    const C = T[scheme];

    test('Stage 的工作台：點格的桌面、作品只有兩層陰影、棋盤格只在作品裡；surface="plain" 時照舊', async ({
      page,
    }) => {
      const errors = await openDeskDemo(page);
      const region = page.getByRole('region', { name: '工作台示範', exact: true });
      const sheet = region.locator('[data-stage-sheet]');
      const r = await look(region);
      expect(r.bg).toBe(C.desk);
      expect(r.image).toContain('radial-gradient');
      expect(r.image).toContain(C.dot);
      expect(r.image).not.toContain('conic-gradient');
      const s = await look(sheet);
      expect(layerCount(s.shadow)).toBe(2);
      expect(s.border).toBe('0px');
      expect(s.image).toContain('conic-gradient');
      /* 作品放得下時四周有桌面 */
      await within(sheet, region, '作品');
      /* 黑色背景只在作品上，桌面照舊 */
      await page
        .getByTestId('gallery-desk')
        .getByRole('radiogroup', { name: '預覽背景' })
        .getByRole('radio', { name: '黑色背景' })
        .click();
      await expect(sheet).toHaveCSS('background-color', 'rgb(0, 0, 0)');
      expect((await look(region)).bg).toBe(C.desk);
      /* surface="plain"（2026-12-14 以前不給時的樣子）：背景鋪滿舞台區域、內容沒有陰影 */
      await page.getByRole('radio', { name: '素色（原本）' }).click();
      await expect(region.locator('[data-stage-sheet]')).toHaveCount(0);
      await expect(region).toHaveCSS('background-color', 'rgb(0, 0, 0)');
      const plain = region.locator(':scope > div').first();
      expect((await look(plain)).shadow).toBe('none');
      expect(errors).toEqual([]);
    });

    test('PanZoomViewport 的工作台：陰影貼齊畫好的作品，縮放、平移後也是', async ({ page }) => {
      const errors = await openDeskDemo(page);
      const root = page
        .getByTestId('pan-zoom-viewport')
        .filter({ has: page.getByRole('region', { name: '工作台示範的盤面' }) });
      const sheet = root.getByTestId('pan-zoom-sheet');
      const canvas = root.locator('canvas');
      const r = await look(root);
      expect(r.bg).toBe(C.desk);
      expect(r.image).toContain('radial-gradient');
      expect(layerCount((await look(sheet)).shadow)).toBe(2);
      await root.scrollIntoViewIfNeeded();
      await expect
        .poll(() => sheet.evaluate((el) => el.getBoundingClientRect().width))
        .toBeGreaterThan(50);
      await expectSheetOnArt(sheet, canvas);
      /* 以游標為中心放大 */
      const box = (await root.boundingBox()) as {
        x: number;
        y: number;
        width: number;
        height: number;
      };
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.wheel(0, -100);
      await expect
        .poll(async () => Number(await root.getAttribute('data-zoom')))
        .toBeGreaterThan(110);
      await frames(page);
      await expectSheetOnArt(sheet, canvas);
      /* 拖曳平移（作品比畫面大時才捲得動） */
      const before = await sheet.evaluate((el) => el.getBoundingClientRect().left);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 15, box.y + box.height / 2 + 10, { steps: 4 });
      await page.mouse.up();
      await frames(page);
      expect(await sheet.evaluate((el) => el.getBoundingClientRect().left)).toBeGreaterThan(before);
      await expectSheetOnArt(sheet, canvas);
      expect(errors).toEqual([]);
    });

    test('高對比：不畫點格、作品的邊用輸入框邊框的顏色；文字與控制項的顏色不變', async ({
      page,
    }) => {
      const errors = await openDeskDemo(page);
      const region = page.getByRole('region', { name: '工作台示範', exact: true });
      const sheet = region.locator('[data-stage-sheet]');
      const label = page.getByText('舞台的底', { exact: true });
      const radio = page.getByRole('radio', { name: '工作台', exact: true });
      const before = {
        label: await label.evaluate((el) => getComputedStyle(el).color),
        radio: await look(radio),
        radioColor: await radio.evaluate((el) => getComputedStyle(el).color),
      };
      const normal = await look(sheet);
      expect(normal.shadow.startsWith(`${C.borderStrong} `)).toBe(false);
      await page.emulateMedia({ contrast: 'more' });
      const r = await look(region);
      expect(r.bg).toBe(C.desk);
      expect(r.image).not.toContain(C.dot);
      expect(r.image).toContain('rgba(0, 0, 0, 0)');
      const s = await look(sheet);
      expect(s.shadow.startsWith(`${C.borderStrong} 0px 0px 0px 1px`)).toBe(true);
      expect(layerCount(s.shadow)).toBe(2);
      /* 大的那一層照舊 */
      expect(layers(s.shadow)[1]).toBe(layers(normal.shadow)[1]);
      expect(layers(s.shadow)[1]).toMatch(/px -8px$/);
      expect(await label.evaluate((el) => getComputedStyle(el).color)).toBe(before.label);
      expect(await radio.evaluate((el) => getComputedStyle(el).color)).toBe(before.radioColor);
      expect((await look(radio)).bg).toBe(before.radio.bg);
      expect(errors).toEqual([]);
    });

    test('強制色彩模式：不畫點格、作品有 1 px 的外框', async ({ page }) => {
      const errors = await openDeskDemo(page);
      await page.emulateMedia({ forcedColors: 'active' });
      const region = page.getByRole('region', { name: '工作台示範', exact: true });
      expect((await look(region)).image).toBe('none');
      expect((await look(region.locator('[data-stage-sheet]'))).outline).toBe('solid 1px');
      const root = page
        .getByTestId('pan-zoom-viewport')
        .filter({ has: page.getByRole('region', { name: '工作台示範的盤面' }) });
      expect((await look(root)).image).toBe('none');
      expect((await look(root.getByTestId('pan-zoom-sheet'))).outline).toBe('solid 1px');
      expect(errors).toEqual([]);
    });
  });
}

test.describe('減少動態', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('工作台與作品沒有動畫、沒有轉場（切換、縮放之後也是）', async ({ page }) => {
    const errors = await openDeskDemo(page);
    const demo = page.getByTestId('gallery-desk');
    await page.getByRole('radio', { name: '素色（原本）' }).click();
    await page.getByRole('radio', { name: '工作台', exact: true }).click();
    await demo.getByRole('button', { name: '放大' }).click();
    const region = page.getByRole('region', { name: '工作台示範', exact: true });
    const root = page
      .getByTestId('pan-zoom-viewport')
      .filter({ has: page.getByRole('region', { name: '工作台示範的盤面' }) });
    for (const loc of [
      region,
      region.locator('[data-stage-sheet]'),
      root,
      root.getByTestId('pan-zoom-sheet'),
    ])
      expect((await look(loc)).transition).toBe('0s');
    expect(await demo.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('試用的三個工具', () => {
  test('handout-maker：資料像放在桌上的紙（棋盤格只在資料裡），手形平移時陰影跟著資料', async ({
    page,
  }) => {
    const errors = await open(page, 'handout-maker', '線索道具產生器');
    const stage = page.getByRole('region', { name: '線索道具的預覽' });
    const sheet = stage.locator('[data-stage-sheet]');
    await expect(sheet).toHaveCount(1);
    expect((await look(stage)).bg).toBe(T.dark.desk);
    expect((await look(stage)).image).toContain('radial-gradient');
    expect((await look(sheet)).image).toContain('conic-gradient');
    expect(layerCount((await look(sheet)).shadow)).toBe(2);
    await expect(sheet.getByTestId('handout-canvas')).toBeVisible();
    await within(sheet, stage, '資料');
    /* 手形平移：陰影在同一個元素上，跟著資料走 */
    await page.getByTestId('hand-tool').click();
    const b0 = (await sheet.boundingBox()) as { x: number; y: number };
    const sb = (await stage.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await page.mouse.move(sb.x + 8, sb.y + 8);
    await page.mouse.down();
    await page.mouse.move(sb.x + 48, sb.y + 28, { steps: 4 });
    await page.mouse.up();
    const b1 = (await sheet.boundingBox()) as { x: number; y: number };
    expect(Math.round(b1.x - b0.x)).toBe(40);
    expect(Math.round(b1.y - b0.y)).toBe(20);
    expect((await look(stage)).bg).toBe(T.dark.desk);
    expect(errors).toEqual([]);
  });

  test('room-layout：工作台「跟著介面」是新的預設——點格的桌面、房間帶陰影、格線只在房間上；改成深色時照舊', async ({
    page,
  }) => {
    const errors = await open(page, 'room-layout', '房間版面設計');
    const root = page.getByTestId('room-board').getByTestId('pan-zoom-viewport');
    const canvas = root.locator('canvas');
    const sheet = root.getByTestId('pan-zoom-sheet');
    await expect(page.getByRole('combobox', { name: '工作台' })).toHaveText(/工作台：跟著介面/);
    const r = await look(root);
    expect(r.bg).toBe(T.dark.desk);
    expect(r.image).toContain('radial-gradient');
    await expect
      .poll(() => sheet.evaluate((el) => el.getBoundingClientRect().width))
      .toBeGreaterThan(50);
    /* 房間四邊往外 3 px 是透明的（沒有鋪工作台、沒有格線），往內是不透明的房間 */
    await expectSheetOnArt(sheet, canvas);
    /* 放大、平移後陰影仍貼齊 */
    await page.getByRole('button', { name: '放大' }).click();
    await frames(page);
    await expectSheetOnArt(sheet, canvas);
    /* 改成深色：照舊整個畫布鋪 #15181e、沒有陰影 */
    await page.getByRole('combobox', { name: '工作台' }).click();
    await page.getByRole('option', { name: '工作台：深色' }).click();
    await expect(sheet).toHaveCount(0);
    await expect(root).toHaveCSS('background-color', 'rgb(21, 24, 30)');
    expect((await look(root)).image).toBe('none');
    const corner = await canvas.evaluate((c: HTMLCanvasElement) =>
      Array.from((c.getContext('2d') as CanvasRenderingContext2D).getImageData(2, 2, 1, 1).data),
    );
    expect(corner).toEqual([21, 24, 30, 255]);
    /* 再換回跟著介面：新的陰影元素也放到房間的位置（位置與寬高的快取要重來） */
    await page.getByRole('combobox', { name: '工作台' }).click();
    await page.getByRole('option', { name: '工作台：跟著介面' }).click();
    await expect(sheet).toHaveCount(1);
    await expect
      .poll(() => sheet.evaluate((el) => el.getBoundingClientRect().width))
      .toBeGreaterThan(50);
    await frames(page);
    await expectSheetOnArt(sheet, canvas);
    expect(errors).toEqual([]);
  });

  for (const [stored, shown] of [
    ['dark', '深色'],
    ['blueprint', '藍圖'],
    ['not-a-desk', '深色'],
  ] as const) {
    test(`room-layout：已經存的工作台（${stored}）意思不變`, async ({ page }) => {
      await page.addInitScript(
        (desk) =>
          localStorage.setItem(
            'trpg-toolkit:room-layout:preview',
            JSON.stringify({ state: { data: { desk, grid: true } }, version: 1 }),
          ),
        stored,
      );
      const errors = await open(page, 'room-layout', '房間版面設計');
      await expect(page.getByRole('combobox', { name: '工作台' })).toHaveText(`工作台：${shown}`);
      const root = page.getByTestId('room-board').getByTestId('pan-zoom-viewport');
      await expect(root.getByTestId('pan-zoom-sheet')).toHaveCount(0);
      expect((await look(root)).image).toBe('none');
      expect(errors).toEqual([]);
    });
  }

  test('world-map：地圖四周是工作台，地圖的陰影貼齊地圖（縮放、平移後也是）', async ({ page }) => {
    const errors = await open(page, 'world-map', '世界地圖產生器');
    await page.waitForFunction(() => !!(window as unknown as { __worldMap?: unknown }).__worldMap);
    const sheet = page.getByTestId('map-sheet');
    const wrap = sheet.locator('xpath=..');
    const r = await look(wrap);
    expect(r.bg).toBe(T.dark.desk);
    expect(r.image).toContain('radial-gradient');
    expect(layerCount((await look(sheet)).shadow)).toBe(2);
    const aligned = async () => {
      await frames(page);
      const want = await page.evaluate(() => {
        const h = (
          window as unknown as {
            __worldMap: {
              useDoc: { getState: () => { data: { cols: number; rows: number } } };
              toClient: (x: number, y: number) => { x: number; y: number };
            };
          }
        ).__worldMap;
        const d = h.useDoc.getState().data;
        const a = h.toClient(0, 0);
        /* 一格 12 px（CELL） */
        const b = h.toClient(d.cols * 12, d.rows * 12);
        return { x: a.x, y: a.y, right: b.x, bottom: b.y };
      });
      const got = (await sheet.evaluate((el) => el.getBoundingClientRect().toJSON())) as {
        x: number;
        y: number;
        right: number;
        bottom: number;
      };
      for (const k of ['x', 'y', 'right', 'bottom'] as const)
        expect(Math.abs(got[k] - want[k]), k).toBeLessThan(0.6);
      await expect(sheet).toHaveCSS('visibility', 'visible');
    };
    await aligned();
    await page.getByRole('button', { name: '放大', exact: true }).click();
    await aligned();
    /* 移動畫面（手形）拖曳 */
    await page.getByRole('button', { name: /移動畫面/ }).click();
    const cb = (await page.getByTestId('map-canvas').boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await page.mouse.down();
    await page.mouse.move(cb.x + cb.width / 2 + 50, cb.y + cb.height / 2 + 30, { steps: 4 });
    await page.mouse.up();
    await aligned();
    expect(errors).toEqual([]);
  });
});

for (const width of [390, 360, 320]) {
  for (const scheme of ['dark', 'light'] as const) {
    test(`窄畫面 ${width}（${scheme === 'dark' ? '深色' : '淺色'}）：沒有橫向捲動、作品沒有被裁掉`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 800 });
      const errors = await openDeskDemo(page);
      await noHorizontalScroll(page);
      const region = page.getByRole('region', { name: '工作台示範', exact: true });
      await within(region.locator('[data-stage-sheet]'), region, '元件展示頁');

      await open(page, 'handout-maker', '線索道具產生器');
      await noHorizontalScroll(page);
      const stage = page.getByRole('region', { name: '線索道具的預覽' });
      await within(stage.locator('[data-stage-sheet]'), stage, 'handout-maker');

      await open(page, 'room-layout', '房間版面設計');
      await noHorizontalScroll(page);
      const root = page.getByTestId('room-board').getByTestId('pan-zoom-viewport');
      const sheet = root.getByTestId('pan-zoom-sheet');
      await expect
        .poll(() => sheet.evaluate((el) => el.getBoundingClientRect().width))
        .toBeGreaterThan(20);
      await within(sheet, root, 'room-layout');

      await open(page, 'world-map', '世界地圖產生器');
      await noHorizontalScroll(page);
      const map = page.getByTestId('map-sheet');
      await expect(map).toHaveCSS('visibility', 'visible');
      await within(map, map.locator('xpath=..'), 'world-map');
      expect(errors).toEqual([]);
    });
  }
}

test.describe('視覺回歸', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('元件展示頁的工作台示範：1280 寬（深色、淺色）', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const errors = await openDeskDemo(page);
    const demo = page.getByTestId('gallery-desk');
    const shoot = async (name: string) => {
      await demo.evaluate((el) =>
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120),
      );
      await page.mouse.move(0, 0);
      await expect(demo).toHaveScreenshot(name);
    };
    await shoot('gallery-desk-dark.png');
    await page.getByRole('button', { name: '切換成淺色' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await shoot('gallery-desk-light.png');
    expect(errors).toEqual([]);
  });
});
