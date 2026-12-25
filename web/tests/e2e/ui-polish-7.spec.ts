/**
 * 介面質感第七批（2026-12-14；紀錄 docs/refactor/internal/2026-12-ui-polish.md 第七批）：「逐個看」的 4 個工具改成工作台。
 * - bg-remover、line-boil、variant-manager、ccfolia-cropper（依角色高度、臉部對齊兩種模式）放了圖之後，預覽是工作台：
 *   點格的桌面、作品只有兩層陰影、預覽背景只鋪在作品上；疊在作品上的東西（筆刷層、裁切框、臉部的操作層與導引）在作品的範圍裡；
 * - ccfolia-cropper ≥ 1280 px 上下的桌面 12 px（規格 7.1「預覽區的大小」：顯示比例和以前相同）；
 * - 1280／390／360／320 × 深淺色：沒有橫向捲動、作品沒有被裁掉、舞台區域在畫面裡、沒有主控台錯誤；
 * - 維持素色的逐個看的 4 個（anime-rig、table-buttons、map-fx、screenshot-fx）照舊：舞台區域 p-3、內容沒有陰影。
 */
import { expect, type Page, test } from '@playwright/test';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';

/** 併進別的工具的（ccfolia-cropper、variant-manager）從舊網址進去，會轉到那個部分 */
const url = (id: string) => {
  const t = getTool(id);
  return t && t.id !== id ? `/tools/${id}/` : `/${outputDir(t ?? { id, status: 'next' })}/`;
};

/** 每一頁的錯誤（同一個 page 換頁也記在同一份）；Google Fonts 改成空樣式（離線也能跑） */
const watched = new WeakMap<Page, string[]>();
async function open(page: Page, id: string) {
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
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  return errors;
}

const frames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** 透明底的立繪（w × h）：頭（橢圓）與身體（梯形），四周透明 */
async function figurePng(w = 300, h = 450): Promise<Buffer> {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const head = ((x - w / 2) / (w * 0.18)) ** 2 + ((y - h * 0.25) / (h * 0.15)) ** 2 <= 1;
      const half = w * (0.15 + (0.12 * (y - h * 0.42)) / (h * 0.58));
      const body = y >= h * 0.42 && Math.abs(x - w / 2) <= half;
      if (head) px.set([242, 200, 166, 255], (y * w + x) * 4);
      else if (body) px.set([58, 102, 200, 255], (y * w + x) * 4);
    }
  return Buffer.from(await encodePng(px, w, h));
}
const file = async (name: string) => ({
  name,
  mimeType: 'image/png',
  buffer: await figurePng(),
});

interface Case {
  /** 案例名稱 */
  name: string;
  id: string;
  /** 放進內容、等預覽畫好 */
  setup: (page: Page) => Promise<void>;
  /** 疊在作品上、要在作品範圍裡的元素 */
  overlays: string[];
}

const CASES: Case[] = [
  {
    name: 'bg-remover',
    id: 'bg-remover',
    setup: async (page) => {
      await page.getByRole('radio', { name: '純色背景' }).click();
      await page.getByRole('button', { name: '放入範例圖' }).click();
      await expect(page.getByTestId('preview-canvas')).toHaveAttribute('data-phase', 'ready', {
        timeout: 60_000,
      });
    },
    overlays: ['[data-testid="preview-canvas"]', '[data-testid="brush-layer"]'],
  },
  {
    name: 'line-boil',
    id: 'line-boil',
    setup: async (page) => {
      await page.getByRole('button', { name: '用範例圖' }).first().click();
      /* 作業圖分析完才有預覽（機器忙時要好幾秒） */
      await expect(page.getByTestId('boil-canvas')).toBeVisible({ timeout: 30_000 });
      await page.getByRole('switch', { name: '在預覽上塗' }).click();
      await expect(page.getByTestId('brush-layer')).toBeVisible();
    },
    overlays: [
      '[data-testid="boil-canvas"]',
      '[data-testid="mask-overlay"]',
      '[data-testid="brush-layer"]',
    ],
  },
  {
    name: 'variant-manager',
    id: 'variant-manager',
    setup: async (page) => {
      await page
        .getByRole('group', { name: '把差分圖拖到這裡，或點一下選擇檔案' })
        .locator('input[type=file]')
        .setInputFiles([await file('alice_smile.png'), await file('alice_angry.png')]);
      await expect(page.getByTestId('preview-image')).toBeVisible();
    },
    overlays: ['[data-testid="preview-image"]'],
  },
  {
    name: 'ccfolia-cropper',
    id: 'ccfolia-cropper',
    setup: async (page) => {
      await page
        .getByRole('group', { name: '把 PNG／WebP 立繪拖到這裡' })
        .locator('input[type=file]')
        .setInputFiles(await file('A.png'));
      await expect(page.getByTestId('crop-frame')).toBeVisible();
    },
    overlays: ['[data-testid="preview-canvas"]', '[data-testid="crop-frame-layer"]'],
  },
  {
    name: 'ccfolia-cropper（臉部對齊）',
    id: 'ccfolia-cropper',
    setup: async (page) => {
      await page.getByRole('radio', { name: '臉部對齊' }).click();
      await page
        .getByRole('group', { name: '把 PNG／WebP 立繪拖到這裡' })
        .locator('input[type=file]')
        .setInputFiles(await file('A.png'));
      await expect(page.getByTestId('face-layer')).toBeVisible();
    },
    overlays: [
      '[data-testid="preview-canvas"]',
      '[data-testid="face-guide"]',
      '[data-testid="face-layer"]',
    ],
  },
];

/** box-shadow 的層數（逗號分開，括號裡的逗號不算） */
const layerCount = (shadow: string) =>
  shadow === 'none' ? 0 : shadow.split(/,(?![^(]*\))/).length;

/** 預覽的舞台：工作台、作品的陰影與位置、疊在作品上的元素在作品的範圍裡 */
function stageOf(page: Page, overlays: string[]) {
  return page
    .locator('section[data-zoom]')
    .first()
    .evaluate((region, sels) => {
      const content = region.firstElementChild as HTMLElement;
      const a = content.getBoundingClientRect();
      const b = region.getBoundingClientRect();
      const cs = getComputedStyle(region);
      const inA = (r: DOMRect) =>
        r.left >= a.left - 0.5 &&
        r.right <= a.right + 0.5 &&
        r.top >= a.top - 0.5 &&
        r.bottom <= a.bottom + 0.5;
      return {
        desk: region.classList.contains('tk-desk'),
        sheet: content.hasAttribute('data-stage-sheet'),
        shadow: getComputedStyle(content).boxShadow,
        background: content.dataset.stageBackground ?? null,
        padding: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft],
        /* 作品的左右在舞台區域裡（沒有被裁掉）、舞台區域在畫面裡 */
        inside: a.left >= b.left - 0.5 && a.right <= b.right + 0.5,
        regionInView: b.left >= -0.5 && b.right <= innerWidth + 0.5,
        overlays: sels.map((s) => {
          const el = region.querySelector(s);
          return [s, !!el && inA(el.getBoundingClientRect())] as const;
        }),
      };
    }, overlays);
}

async function noHorizontalScroll(page: Page, label: string) {
  const w = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(w.scroll, `${label}：沒有橫向捲動`).toBeLessThanOrEqual(w.client);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const scheme of ['dark', 'light'] as const)
  test.describe(scheme === 'dark' ? '深色' : '淺色', () => {
    test.use({ colorScheme: scheme });

    for (const c of CASES)
      test(`${c.name}（1280）：預覽是工作台、作品兩層陰影、疊在作品上的東西在作品裡；背景只鋪在作品上`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        const errors = await open(page, c.id);
        await c.setup(page);
        await frames(page);
        const s = await stageOf(page, c.overlays);
        expect(s.desk, '工作台').toBe(true);
        expect(s.sheet, '作品').toBe(true);
        expect(layerCount(s.shadow), '作品的陰影').toBe(2);
        /* ccfolia-cropper ≥ 1280 px：上下 12 px（D91），其他工具四周 24 px */
        expect(s.padding, '四周的桌面').toEqual(
          c.id === 'ccfolia-cropper'
            ? ['12px', '24px', '12px', '24px']
            : ['24px', '24px', '24px', '24px'],
        );
        expect(s.inside, '作品在舞台區域裡').toBe(true);
        for (const [sel, ok] of s.overlays) expect(ok, `${sel} 在作品的範圍裡`).toBe(true);
        expect(s.background, '背景鋪在作品上').toBe('checker');
        /* 預覽背景換黑：只有作品變黑，舞台區域照舊是工作台 */
        await page.getByRole('radio', { name: '黑色背景', exact: true }).click();
        const dark = await stageOf(page, []);
        expect(dark.background).toBe('dark');
        expect(dark.desk).toBe(true);
        await noHorizontalScroll(page, c.name);
        expect(errors).toEqual([]);
      });
  });

test.describe('窄畫面：沒有橫向捲動、作品沒有被裁掉、四周 16 px 的桌面', () => {
  for (const scheme of ['dark', 'light'] as const)
    for (const width of [390, 360, 320])
      test(`${width} px・${scheme === 'dark' ? '深色' : '淺色'}`, async ({ page }) => {
        test.setTimeout(180_000);
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 844 });
        for (const c of CASES) {
          const errors = await open(page, c.id);
          await c.setup(page);
          await frames(page);
          await noHorizontalScroll(page, c.name);
          const s = await stageOf(page, c.overlays);
          expect(s.desk, `${c.name}：工作台`).toBe(true);
          expect(s.padding, `${c.name}：四周的桌面`).toEqual(['16px', '16px', '16px', '16px']);
          expect(s.regionInView, `${c.name}：舞台區域在畫面裡`).toBe(true);
          expect(s.inside, `${c.name}：作品沒有被裁掉`).toBe(true);
          for (const [sel, ok] of s.overlays)
            expect(ok, `${c.name}：${sel} 在作品的範圍裡`).toBe(true);
          expect(errors, c.name).toEqual([]);
        }
      });
});

test('維持素色的逐個看的 4 個：舞台區域 p-3、不是工作台、內容沒有陰影', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  const tab = (name: string) => page.getByRole('tab', { name, exact: true });
  const PLAIN: [string, (() => Promise<void>) | null][] = [
    ['anime-rig', null],
    [
      'table-buttons',
      async () => {
        await tab('隨機表').click();
        await page.getByRole('button', { name: '載入範例', exact: true }).click();
        await tab('按鈕圖').click();
      },
    ],
    ['map-fx', () => page.getByRole('button', { name: '範例地圖', exact: true }).first().click()],
    [
      'screenshot-fx',
      () => page.getByRole('button', { name: '範例圖', exact: true }).first().click(),
    ],
  ];
  for (const [id, run] of PLAIN) {
    const errors = await open(page, id);
    if (run) await run();
    await expect(page.locator('section[data-zoom]').first(), id).toBeAttached();
    await frames(page);
    const s = await stageOf(page, []);
    expect(s.desk, `${id}：不是工作台`).toBe(false);
    expect(s.sheet, `${id}：沒有作品的標記`).toBe(false);
    expect(s.shadow, `${id}：內容沒有陰影`).toBe('none');
    expect(s.padding, `${id}：p-3`).toEqual(['12px', '12px', '12px', '12px']);
    expect(errors, id).toEqual([]);
  }
});
