/** 立體芭菲調製：菜單、角色特調、AI 配方、夾層、配料（拖曳、畫巧克力）、圖卡、展示架、圖片與動畫、3D 檔、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'parfait-maker';
test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: 'reduce' } });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

interface Top {
  id: string;
  kind: string;
  angle: number;
  reach: number;
  text: string;
  strokes: number[][];
}
interface Doc {
  recipe: { name: string; cup: string; layers: { kind: string }[]; tops: Top[] };
  shelf: unknown[];
  aspect: string;
  move: string;
  seconds: number;
}
interface Parfait {
  now(): Doc;
  edit(f: (d: Doc) => void): void;
  view(): { top: string | null; look: { yaw: number; zoom: number } };
  stage(): {
    pick(x: number, y: number): string | null;
    shoot(ctx: CanvasRenderingContext2D, w: number, h: number): void;
  } | null;
}
type Win = { __parfait: Parfait };
const now = (page: Page) => page.evaluate(() => (window as unknown as Win).__parfait.now());
const view = (page: Page) => page.evaluate(() => (window as unknown as Win).__parfait.view());
async function open(page: Page) {
  const errors = await openTool(page, ID);
  await page.waitForFunction(() => Boolean((window as unknown as Win).__parfait?.stage()));
  return errors;
}
async function save(page: Page, format: string) {
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('菜單、隨機、角色特調、AI 的配方；可以復原', async ({ page }) => {
  const errors = await open(page);
  await button(page, '骰運女神').click();
  expect((await now(page)).recipe.name).toBe('骰運女神');
  await page.waitForTimeout(450);
  await radio(page, '怪奇');
  await expect(button(page, '骰運女神')).toHaveCount(0);
  await page.getByRole('textbox', { name: '角色的名字' }).fill('艾琳');
  await radio(page, '黑暗');
  await button(page, '調一杯').click();
  expect((await now(page)).recipe.name).toBe('艾琳特調');
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect.poll(async () => (await now(page)).recipe.name).toBe('骰運女神');
  await button(page, '隨機一杯').click();
  expect((await now(page)).recipe.layers.length).toBeGreaterThan(2);

  await page.getByRole('button', { name: '請聊天 AI 想配方' }).click();
  await page.getByTestId('parfait-answer').fill('我想想');
  await button(page, '照這份配方調').click();
  await expect(page.getByText('找不到 { … } 這一段')).toBeVisible();
  await page
    .getByTestId('parfait-answer')
    .fill(
      '```json\n{"name":"午夜的契約","cup":"聖杯","layers":[{"kind":"jelly","flavor":"藍莓","thick":30},{"kind":"岩漿"}],"tops":[{"kind":"cherry"}],}\n```',
    );
  await button(page, '照這份配方調').click();
  await expect(page.getByText('沒有「岩漿」這種夾層')).toBeVisible();
  expect((await now(page)).recipe).toMatchObject({ name: '午夜的契約', cup: 'chalice' });
  expect(errors).toEqual([]);
});

test('夾層與配料：換杯子、加一層、放配料、畫巧克力、拖曳搬位置', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '夾層');
  await button(page, '圓底燒瓶').click();
  expect((await now(page)).recipe.cup).toBe('flask');
  await button(page, '加一層').click();
  await page.getByRole('combobox', { name: '種類' }).click();
  await page.getByRole('option', { name: '布朗尼' }).click();
  expect((await now(page)).recipe.layers).toHaveLength(6);
  expect((await now(page)).recipe.layers.at(-1)?.kind).toBe('brownie');

  await tab(page, '配料');
  const before = (await now(page)).recipe.tops.length;
  await radio(page, '跑團');
  await button(page, '墓碑餅乾').click();
  await page.getByTestId('parfait-text').fill('長眠於此');
  expect((await now(page)).recipe.tops.at(-1)).toMatchObject({ kind: 'tomb', text: '長眠於此' });
  await radio(page, '巧克力');
  await button(page, '自己畫的巧克力').first().click();
  const pad = page.getByTestId('parfait-pad');
  await pad.scrollIntoViewIfNeeded();
  const b = (await pad.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.9);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.3, { steps: 6 });
  await page.mouse.move(b.x + b.width * 0.8, b.y + b.height * 0.3, { steps: 6 });
  await page.mouse.up();
  let { tops } = (await now(page)).recipe;
  expect(tops).toHaveLength(before + 2);
  expect(tops.at(-1)?.strokes[0]?.length).toBeGreaterThan(8);

  /* 在 3D 畫面上找到草莓切片，往右拖 */
  const found = await page.evaluate(() => {
    const g = (window as unknown as Win).__parfait;
    const t = g.now().recipe.tops.find((v) => v.kind === 'strawberryHalf') as Top;
    const r = document.querySelector('[data-testid=parfait-canvas]')?.getBoundingClientRect();
    if (!r) return null;
    for (let y = r.top; y < r.bottom; y += 5)
      for (let x = r.left; x < r.right; x += 5)
        if (g.stage()?.pick(x, y) === t.id && g.stage()?.pick(x + 5, y + 5) === t.id)
          return { x: x + 4, y: y + 4, id: t.id, angle: t.angle };
    return null;
  });
  expect(found).not.toBeNull();
  const at = found as NonNullable<typeof found>;
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + 50, at.y, { steps: 5 });
  await page.mouse.up();
  tops = (await now(page)).recipe.tops;
  expect(tops.find((v) => v.id === at.id)?.angle).toBeGreaterThan(at.angle + 10);
  expect((await view(page)).top).toBe(at.id);
  expect(errors).toEqual([]);
});

test('轉動、縮放、光線與場景：畫面真的變了', async ({ page }) => {
  const errors = await open(page);
  const canvas = page.getByTestId('parfait-canvas');
  await canvas.focus();
  const a = (await view(page)).look;
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('+');
  const b = (await view(page)).look;
  expect(b.yaw).not.toBe(a.yaw);
  expect(b.zoom).toBeGreaterThan(a.zoom);
  await button(page, '回到原本的角度').click();
  expect((await view(page)).look.yaw).toBe(0);
  await tab(page, '光線');
  const print = () =>
    page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 90;
      c.height = 120;
      const ctx = c.getContext('2d') as CanvasRenderingContext2D;
      (window as unknown as Win).__parfait.stage()?.shoot(ctx, 90, 120);
      return c.toDataURL();
    });
  let last = await print();
  for (const name of ['燭光', '霓虹', '星空', '魔法陣', '透明']) {
    await radio(page, name);
    await expect.poll(print).not.toBe(last);
    last = await print();
  }
  expect(errors).toEqual([]);
});

test('圖卡與展示架：五種圖卡、收進來、拿出來、三種架子', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '圖卡');
  await page.getByTestId('parfait-name').fill('給未來的我');
  const seen = new Set<string>();
  for (const name of ['圖解', '菜單', '手寫信', '夜色', '道具卡']) {
    await radio(page, name);
    await page.waitForTimeout(1200);
    seen.add(await canvasPrint(page, 'parfait-card'));
  }
  expect(seen.size).toBe(5);
  await tab(page, '展示架');
  await button(page, '收進「給未來的我」').click();
  await button(page, '從菜單擺六杯').click();
  expect((await now(page)).shelf).toHaveLength(7);
  await expect(page.getByText('正在擺上架子')).toHaveCount(0, { timeout: 60_000 });
  const shelf = new Set<string>();
  for (const name of ['玻璃櫃', '木架', '白牆']) {
    await radio(page, name);
    await page.waitForTimeout(300);
    shelf.add(await canvasPrint(page, 'parfait-shelf'));
  }
  expect(shelf.size).toBe(3);
  await page.getByTestId('parfait-cups').getByText('給未來的我', { exact: true }).click();
  /* 換成現在這杯：架上的那一杯換成調到一半的 */
  await page.evaluate(() =>
    (window as unknown as Win).__parfait.edit((d) => {
      d.recipe.name = '改過的這杯';
    }),
  );
  await button(page, '換成現在這杯').click();
  expect((await now(page)).shelf).toHaveLength(7);
  await expect(
    page.getByTestId('parfait-cups').getByText('改過的這杯', { exact: true }),
  ).toBeVisible();
  await button(page, '拿出來改').click();
  await expect(page.getByRole('tab', { name: '配料' })).toHaveAttribute('aria-selected', 'true');
  expect(errors).toEqual([]);
});

test('匯出：透明的 PNG、調製過程的 GIF、圖卡、GLB', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '透明背景' }).click();
  const png = await save(page, 'PNG');
  expect(png.name).toBe('第一次的委託.png');
  const alpha = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d') as CanvasRenderingContext2D;
    x.drawImage(img, 0, 0);
    const at = (u: number, v: number) =>
      x.getImageData(Math.floor(u * c.width), Math.floor(v * c.height), 1, 1).data[3];
    return [c.width, c.height, at(0.01, 0.01), at(0.5, 0.45)];
  }, png.bytes.toString('base64'));
  expect(alpha).toEqual([1200, 1600, 0, 255]);

  await page.evaluate(() =>
    (window as unknown as Win).__parfait.edit((d) => {
      d.move = 'build';
      d.seconds = 2;
    }),
  );
  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: 'GIF' }).click();
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option').first().click();
  const gif = await save(page, 'GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');

  await radio(page, '圖卡');
  const card = await save(page, 'PNG');
  expect(card.name).toContain('圖卡');
  await radio(page, '3D 檔');
  const glb = await save(page, 'GLB');
  expect(glb.name).toBe('第一次的委託.glb');
  expect(glb.bytes.subarray(0, 4).toString()).toBe('glTF');
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await page.waitForFunction(() => Boolean((window as unknown as Win).__parfait?.stage()));
  await tab(page, '光線');
  await page.waitForTimeout(1500);
});
