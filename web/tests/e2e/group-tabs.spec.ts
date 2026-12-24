/**
 * 群組分頁（共用 GroupTabs）的端對端測試：
 * - 放不下時整列橫向捲動、開頁時目前的分頁捲進可見範圍；
 * - 還有分頁藏在某一端外時那一端淡出（data-fade-left／right＋mask-image），捲到底的那一端不淡出；放得下時不淡出。
 * 放不下的用 G3 立繪工作台；放得下的用工具最少的 G4 直播，只留前五個分頁（每個群組現在都放不下）。
 * - 開頁捲動時左端對齊到完整的分頁（2026-12-13 介面質感第二批）：左端淡出的範圍裡沒有字（不露出半個字），
 *   目前的分頁整個看得到；使用者自己捲過之後，版面改變也不再自動對齊。
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir, toolsInGroup } from '../../src/registry';

const url = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;
const G3 = toolsInGroup('G3');
const FIRST = G3[0]?.id ?? '';
const LAST = G3[G3.length - 1]?.id ?? '';

function tabs(page: Page): Locator {
  return page.getByRole('navigation', { name: '立繪工作台工具' });
}

async function scrollState(nav: Locator) {
  return nav.evaluate((el) => ({
    left: el.scrollLeft,
    max: el.scrollWidth - el.clientWidth,
    mask:
      getComputedStyle(el).maskImage || getComputedStyle(el).getPropertyValue('-webkit-mask-image'),
  }));
}

/** 每個分頁的字（外框扣掉左右內距）在分頁列可見範圍裡的位置，和淡出的寬度 */
async function textBoxes(nav: Locator) {
  return nav.evaluate((el) => {
    const base = el.getBoundingClientRect().left;
    const fade = 1.5 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const boxes = [...el.querySelectorAll('li > a')].map((a) => {
      const r = a.getBoundingClientRect();
      const cs = getComputedStyle(a);
      return {
        name: a.textContent,
        current: a.getAttribute('aria-current') === 'page',
        from: r.left - base + Number.parseFloat(cs.paddingLeft),
        to: r.right - base - Number.parseFloat(cs.paddingRight),
      };
    });
    return { boxes, fade, view: el.clientWidth, left: el.scrollLeft };
  });
}

/**
 * 左端淡出的範圍裡沒有字、目前的分頁整個看得到。
 * 用 toPass 等版面穩定：機器忙的時候可能剛好取樣到「頁首晚一格才改變、下一次對齊還沒跑」的那一格（約 2% 的機率）；
 * 停在錯的位置不會在 3 秒內變好，照樣失敗。
 */
async function expectAligned(nav: Locator) {
  await expect(async () => {
    const { boxes, fade, view, left } = await textBoxes(nav);
    expect(left).toBeGreaterThan(0);
    const half = boxes.filter((b) => b.to > 0.5 && b.from < fade - 0.5).map((b) => b.name);
    expect(half).toEqual([]);
    const cur = boxes.find((b) => b.current);
    expect(cur?.from).toBeGreaterThanOrEqual(0);
    expect(cur?.to).toBeLessThanOrEqual(view);
  }).toPass({ timeout: 3000 });
}

test.describe('390 寬（放不下）', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('第一個工具：捲在最左，只有右端淡出；捲到最右後只有左端淡出', async ({ page }) => {
    await page.goto(url(FIRST));
    const nav = tabs(page);
    await expect(nav).toBeVisible();
    const s = await scrollState(nav);
    expect(s.max).toBeGreaterThan(0);
    expect(s.left).toBe(0);
    await expect(nav).toHaveAttribute('data-fade-right', 'true');
    await expect(nav).not.toHaveAttribute('data-fade-left', /.*/);
    expect(s.mask).toContain('linear-gradient');

    await nav.evaluate((el) => {
      /* 先送一個滾輪事件，當成使用者自己捲：不然版面晚一點改變（ResizeObserver）時會再對齊一次（D18），把程式設的捲動位置拉回去 */
      el.dispatchEvent(new WheelEvent('wheel'));
      el.scrollLeft = el.scrollWidth;
    });
    await expect(nav).toHaveAttribute('data-fade-left', 'true');
    await expect(nav).not.toHaveAttribute('data-fade-right', /.*/);
  });

  test('最後一個工具：開頁時目前的分頁捲進可見範圍，只有左端淡出', async ({ page }) => {
    await page.goto(url(LAST));
    const nav = tabs(page);
    const current = nav.locator('[aria-current="page"]');
    await expect(current).toBeInViewport();
    await expect(nav).toHaveAttribute('data-fade-left', 'true');
    await expect(nav).not.toHaveAttribute('data-fade-right', /.*/);
  });

  test('最後一個工具：左端對齊到完整的分頁（淡出範圍裡沒有半個字）；使用者捲過之後版面改變也不再對齊', async ({
    page,
  }) => {
    await page.goto(url(LAST));
    const nav = tabs(page);
    await expect(nav.locator('[aria-current="page"]')).toBeInViewport();
    await expectAligned(nav);
    /* 滾輪捲回最左：之後視窗變窄（分頁列變窄），捲動位置不被拉回目前的分頁 */
    await nav.hover();
    await page.mouse.wheel(-5000, 0);
    await expect.poll(() => nav.evaluate((el) => el.scrollLeft)).toBe(0);
    await page.setViewportSize({ width: 360, height: 800 });
    await expect.poll(() => nav.evaluate((el) => el.clientWidth)).toBeLessThan(366);
    expect(await nav.evaluate((el) => el.scrollLeft)).toBe(0);
  });

  test('捲到中間時兩端都淡出', async ({ page }) => {
    await page.goto(url(FIRST));
    const nav = tabs(page);
    await nav.evaluate((el) => {
      /* 先送一個滾輪事件，當成使用者自己捲：不然版面晚一點改變（ResizeObserver）時會再對齊一次（D18），把程式設的捲動位置拉回去 */
      el.dispatchEvent(new WheelEvent('wheel'));
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    });
    await expect(nav).toHaveAttribute('data-fade-left', 'true');
    await expect(nav).toHaveAttribute('data-fade-right', 'true');
  });
});

test.describe('1920 寬（放得下）', () => {
  test.use({ viewport: { width: 1920, height: 800 } });

  test('不捲動、不淡出', async ({ page }) => {
    /* 頁首最寬 1600，工具最少的 G4 加到 9 個以後也放不下了：只留前五個分頁，看放得下時的樣子 */
    await page.goto(url(toolsInGroup('G4')[0]?.id ?? ''));
    const nav = page.getByRole('navigation', { name: 'OBS 疊加工具' });
    await expect(nav).toBeVisible();
    await page.addStyleTag({
      content: 'nav[aria-label="OBS 疊加工具"] li:nth-child(n + 6) { display: none }',
    });
    await expect(nav.locator('li:visible')).toHaveCount(5);
    const s = await scrollState(nav);
    expect(s.max).toBeLessThanOrEqual(0);
    await expect(nav).not.toHaveAttribute('data-fade-left', /.*/);
    await expect(nav).not.toHaveAttribute('data-fade-right', /.*/);
    expect(s.mask === 'none' || s.mask === '').toBe(true);
  });
});

/*
 * 研究報告指出的例子：room-layout（G5 的最後一個）開頁時左端露出前一個分頁的半個字。
 * card-print、skill-card（修正輪 2026-12-13）：頁首的自動儲存膠囊量放不放得下時，版面暫時變寬，分頁列的捲動位置被夾回去、露出半個字
 * （ProjectMenu 的 fitStatusPill 量完放回捲動位置）。era-map-puzzle：G6 的最後一個（2026-12-13 上線，排在 card-print 後面）。
 */
for (const id of ['room-layout', 'card-print', 'skill-card', 'era-map-puzzle']) {
  for (const width of [1280, 1024, 390, 320]) {
    test.describe(`${width} 寬：${id}`, () => {
      test.use({ viewport: { width, height: 800 } });

      test('開頁時左端對齊到完整的分頁、目前的分頁整個看得到', async ({ page }) => {
        await page.goto(url(id));
        const nav = page.getByRole('navigation', { name: /工具$/ });
        await expect(nav.locator('[aria-current="page"]')).toBeInViewport();
        /* 頁首的膠囊在下一格才量（requestAnimationFrame），等兩格再看 */
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        );
        const { left } = await textBoxes(nav);
        if (left > 0) await expectAligned(nav);
        /* 群組的最後一個分頁整個看得到時（捲到底）右端不淡出；後面還有看不到的分頁時照舊淡出 */
        const { boxes, view } = await textBoxes(nav);
        const last = boxes.at(-1);
        if (last && last.to <= view) await expect(nav).not.toHaveAttribute('data-fade-right', /.*/);
        else await expect(nav).toHaveAttribute('data-fade-right', 'true');
      });
    });
  }
}
