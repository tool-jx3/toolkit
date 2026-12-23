/** 蠟筆插圖：範本、角色的零件、在圖上拖曳、自己畫、背景、會動、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'crayon-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const group = (page: Page, name: string) => page.getByRole('radiogroup', { name, exact: true });
const choose = (page: Page, of: string, name: string) =>
  group(page, of).getByRole('radio', { name, exact: true }).click();
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const undo = (page: Page) => page.getByRole('button', { name: /^復原/ }).click();
const open = async (page: Page, name: RegExp) => {
  const b = page.getByRole('button', { name }).first();
  if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
};
const rows = (page: Page) => page.getByTestId('crayon-list').getByRole('listitem');
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
const alpha = (page: Page, x: number, y: number) =>
  page.getByTestId(ID).evaluate(
    (e, [u, v]) => {
      const c = e as HTMLCanvasElement;
      return c
        .getContext('2d')!
        .getImageData(Math.floor(c.width * u!), Math.floor(c.height * v!), 1, 1).data[3]!;
    },
    [x, y],
  );
/** 在圖上按著走過這些點（0～1） */
async function drag(page: Page, points: readonly (readonly [number, number])[]) {
  const r = (await page.getByTestId(ID).boundingBox())!;
  const at = ([x, y]: readonly [number, number]) =>
    [r.x + x * r.width, r.y + y * r.height] as const;
  await page.mouse.move(...at(points[0]!));
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...at(p), { steps: 3 });
  await page.mouse.up();
}
const ring = (x: number, y: number, r: number) =>
  Array.from({ length: 13 }, (_, i): [number, number] => {
    const a = (i / 12) * Math.PI * 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });

test('範本、現成的角色、隨機', async ({ page }) => {
  const errors = await openTool(page, 'crayon-art');
  await changes(page, () => choose(page, '整張的範本', '下雪天'));
  /* 滑過去時縮圖還在（滑過會一直重畫） */
  const thumb = group(page, '整張的範本').getByRole('radio', { name: '下雪天', exact: true });
  await expect
    .poll(() =>
      thumb.locator('canvas').evaluate((e) => {
        const c = e as HTMLCanvasElement;
        return c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data[3];
      }),
    )
    .toBe(255);
  await changes(page, () => undo(page));
  await changes(page, () => choose(page, '現成的角色', '企鵝'));
  await expect(rows(page)).toHaveCount(2);
  await tab(page, '範本');
  await changes(page, () => page.getByTestId('crayon-random').click());
  await expect(rows(page)).toHaveCount(3);
  await changes(page, () => page.getByTestId('crayon-reroll').click());
  expect(errors).toEqual([]);
});

test('角色的零件與顏色', async ({ page }) => {
  const errors = await openTool(page, 'crayon-art');
  await tab(page, '東西');
  await changes(page, () => choose(page, '身體', '圓球'));
  for (const [part, name] of [
    ['耳朵與角', '狐狸'],
    ['眼睛', '亮晶晶'],
    ['嘴巴', '張嘴笑'],
    ['鼻子', '鬍鬚'],
    ['腮紅', '斜線'],
    ['頭髮', '雙馬尾'],
    ['帽子與頭飾', '女巫帽'],
    ['脖子', '寶石項鍊'],
    ['衣服', '法師袍'],
    ['手上拿的', '魔法書'],
    ['手的姿勢', '揮手'],
    ['花紋', '虎斑'],
    ['尾巴', '狐狸'],
    ['背後', '妖精翅膀'],
  ] as const) {
    await open(page, new RegExp(`^${part}`));
    await changes(page, () => choose(page, part, name));
  }
  await page.getByRole('combobox', { name: '現成的配色', exact: true }).click();
  await changes(page, () => page.getByRole('option').nth(3).click());
  for (const name of ['身體', '花紋與角', '腮紅', '頭髮的顏色', '帽子的顏色', '衣服的顏色']) {
    const hex = page.getByRole('textbox', { name, exact: true });
    await changes(page, async () => {
      await hex.fill('#3a6f55');
      await hex.blur();
    });
  }
  expect(errors).toEqual([]);
});

test('小物、塗鴉、文字；搬動、縮放、再一個、順序、隱藏、刪除', async ({ page }) => {
  const errors = await openTool(page, 'crayon-art');
  await tab(page, '東西');
  await changes(page, () => press(page, '小物'));
  await changes(page, () => choose(page, '小物', '二十面骰'));
  await changes(page, () => press(page, '塗鴉'));
  await changes(page, () => choose(page, '塗鴉', '蝙蝠'));
  await changes(page, () => press(page, '文字'));
  await changes(page, () => page.getByTestId('crayon-text').fill('你好\n再見'));
  await changes(page, () => page.getByRole('switch', { name: '排得歪歪的' }).click());
  await changes(page, () => page.getByRole('switch', { name: '加白邊' }).click());
  await expect(rows(page)).toHaveCount(4);
  await changes(page, () => press(page, '再一個'));
  await expect(rows(page)).toHaveCount(5);
  await changes(page, () => press(page, '左右相反'));
  await changes(page, () => page.getByRole('slider', { name: '旋轉', exact: true }).press('End'));
  await changes(page, () => page.getByRole('switch', { name: '隱藏', exact: true }).click());

  /* 直接在圖上拖曳兔子，再按 Delete */
  await changes(page, () =>
    drag(page, [
      [0.42, 0.72],
      [0.2, 0.8],
    ]),
  );
  await changes(page, () => page.keyboard.press('Delete'));
  await expect(rows(page)).toHaveCount(4);
  await changes(page, () => undo(page));
  await expect(rows(page)).toHaveCount(5);
  expect(errors).toEqual([]);
});

test('自己畫：六種筆、接著畫、開新的、補白、清掉', async ({ page }) => {
  const errors = await openTool(page, 'crayon-art');
  await tab(page, '自己畫');
  await changes(page, async () => {
    await choose(page, '筆的種類', '圈起來塗色');
    await page.getByRole('button', { name: '用 #7f93c9 畫', exact: true }).click();
    await drag(page, ring(0.2, 0.7, 0.08));
  });
  const target = page.getByTestId('crayon-target');
  await expect(target).toContainText('1 筆');
  /* 圈裡面真的塗上藍色 */
  const [r, , b] = await page.getByTestId(ID).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    return [...c.getContext('2d')!.getImageData(c.width * 0.2, c.height * 0.7, 1, 1).data];
  });
  expect(b! - r!).toBeGreaterThan(30);
  for (const [i, brush] of ['蠟筆', '水彩', '腮紅', '白筆', '橡皮擦'].entries()) {
    await choose(page, '筆的種類', brush);
    await changes(page, () =>
      drag(page, [
        [0.14, 0.66 + i * 0.02],
        [0.26, 0.66 + i * 0.02],
      ]),
    );
  }
  await expect(target).toContainText('6 筆');
  await press(page, '開一張新的');
  await choose(page, '筆的種類', '蠟筆');
  await changes(page, () => drag(page, ring(0.8, 0.25, 0.06)));
  await changes(page, () => page.getByRole('switch', { name: '圍起來的地方補白' }).click());
  await tab(page, '東西');
  await expect(rows(page)).toHaveCount(3);
  await tab(page, '自己畫');
  await expect(target).toContainText('1 筆');
  await changes(page, () => press(page, '清掉這一張'));
  await tab(page, '東西');
  await expect(rows(page)).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('背景：框、花紋、地面、散落、筆觸、尺寸', async ({ page }) => {
  const errors = await openTool(page, 'crayon-art');
  await tab(page, '背景');
  expect(await alpha(page, 0.005, 0.005)).toBe(255);
  await changes(page, () => choose(page, '框的外面', '透明'));
  expect(await alpha(page, 0.005, 0.005)).toBe(0);
  await changes(page, () => choose(page, '框', '雲朵框'));
  await changes(page, () => choose(page, '花紋', '格紋'));
  await changes(page, () => choose(page, '地面', '小山丘'));
  await changes(page, () => page.getByTestId('crayon-shuffle').click());
  await changes(page, () => page.getByRole('button', { name: '愛心', exact: true }).click());
  await changes(page, () => page.getByRole('slider', { name: '多少', exact: true }).press('End'));
  for (const name of ['線的粗細', '粗糙的程度', '水彩的深淺', '貼紙白邊', '毛邊'])
    await changes(page, () => page.getByRole('slider', { name, exact: true }).press('Home'));
  await page.getByRole('combobox', { name: '尺寸', exact: true }).click();
  await changes(page, () => page.getByRole('option', { name: /橫式/ }).click());
  await expect(page.getByTestId('crayon-below')).toContainText('1600 × 900 px');
  await changes(page, () => choose(page, '框', '透明'));
  await changes(page, () => page.getByRole('switch', { name: '散落小塗鴉' }).click());
  expect(await alpha(page, 0.05, 0.5)).toBe(0);
  expect(await alpha(page, 0.5, 0.6)).toBe(255);
  expect(errors).toEqual([]);
});

test('會動：線條會抖，存成 GIF', async ({ page }) => {
  const errors = await openTool(page, 'crayon-art');
  await page.getByRole('radio', { name: '會動', exact: true }).click();
  const at = () => canvasPrint(page, 'crayon-motion');
  const first = await at();
  await expect.poll(at).not.toBe(first);
  await tab(page, '匯出');
  await choose(page, '格式', 'GIF');
  await page.getByRole('button', { name: '匯出 GIF', exact: true }).click();
  const save = page.getByRole('link', { name: '下載', exact: true });
  await expect(save).toBeVisible({ timeout: 20_000 });
  const d = await download(page, () => save.click());
  expect(d.suggestedFilename()).toMatch(/\.gif$/);
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  /* 選單的縮圖是一次畫幾張：等全部畫完再拍 */
  visualTests('crayon-art', (page) =>
    expect
      .poll(
        () =>
          page.getByRole('radio').evaluateAll(
            (list) =>
              list
                .flatMap((e) => [...e.querySelectorAll('canvas')])
                .filter((c) => {
                  const { data } = c
                    .getContext('2d')!
                    .getImageData(c.width / 2, c.height / 2, 1, 1);
                  return data[3] === 0;
                }).length,
          ),
        { timeout: 20_000 },
      )
      .toBe(0),
  );
});
