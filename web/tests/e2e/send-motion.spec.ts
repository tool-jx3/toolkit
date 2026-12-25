/** 立體角色與動作互通：整段動作送到立體捏角色、立體捏角色的動作庫、捏好的角色送到別的工具 */
import { expect, type Page, test } from '@playwright/test';
import { openTool } from './docToolHelpers';

test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: 'reduce' } });
test.describe.configure({ timeout: 150_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const ready = (page: Page) =>
  expect(page.getByTestId('avatar-canvas')).toHaveAttribute('data-ready', 'true', {
    timeout: 60_000,
  });
interface Seen {
  motion: string;
  name: string;
  seconds: number;
}
const seen = (page: Page) =>
  page.evaluate(() => {
    const d = (
      window as unknown as {
        __avatar: { now(): { motion: string; track: { name: string } | null; seconds: number } };
      }
    ).__avatar.now();
    return { motion: d.motion, name: d.track?.name ?? '', seconds: d.seconds } as Seen;
  });
/** 這一刻的左腳踝與手在哪（看身體有沒有動） */
const pose = (page: Page) =>
  page.evaluate(() => {
    const s = (
      window as unknown as {
        __avatar: {
          studio(): { stand: { place: Record<string, { p: { toArray(): number[] } }> } };
        };
      }
    ).__avatar.studio();
    return ['handL', 'footL', 'head'].flatMap((k) => s.stand.place[k]!.p.toArray());
  });
const moved = async (page: Page) => {
  const from = await pose(page);
  await expect
    .poll(async () => Math.max(...(await pose(page)).map((v, i) => Math.abs(v - from[i]!))), {
      timeout: 20_000,
    })
    .toBeGreaterThan(8);
};
const shoot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};

for (const { from, open } of [
  { from: 'gym-motion', open: '給 AI、別的工具' },
  { from: 'motion-capture', open: '動作檔與姿勢' },
])
  test(`${from} 的整段動作送到立體捏角色`, async ({ page, context }) => {
    const errors = await openTool(page, from);
    await tab(page, '匯出');
    await radio(page, open);
    const [next] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('button', { name: '送到立體捏角色', exact: true }).click(),
    ]);
    await expect(next.getByText(/^收到動作「/).first()).toBeVisible({ timeout: 60_000 });
    await ready(next);
    await expect.poll(async () => (await seen(next)).motion).toBe('own');
    const got = await seen(next);
    expect(got.name).not.toBe('');
    await expect(next.getByRole('combobox', { name: '怎麼動' })).toContainText(got.name);
    await moved(next);
    await shoot(next, `track-${from}`);
    /* 重新整理還在、還會動 */
    await next.waitForTimeout(600);
    await next.reload();
    await ready(next);
    expect(await seen(next)).toEqual(got);
    await tab(next, '匯出');
    await radio(next, '動圖');
    await expect(next.getByText('送來的動作不見了')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

test('立體捏角色：姿勢庫的動作會動、存成 GIF @serial', async ({ page }) => {
  const errors = await openTool(page, 'avatar-studio');
  await ready(page);
  await tab(page, '匯出');
  await radio(page, '動圖');
  await page.getByRole('combobox', { name: '怎麼動' }).click();
  await page.getByRole('option', { name: '走路', exact: true }).click();
  expect((await seen(page)).motion).toMatch(/^doll:/);
  await radio(page, 'GIF');
  await page.getByRole('button', { name: '匯出 GIF', exact: true }).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  expect(await link.getAttribute('download')).toBe('立體角色_走路.gif');
  await shoot(page, 'walk');
  expect(errors).toEqual([]);
});

for (const { to, seenBy } of [
  { to: 'figure-viewer', seenBy: '3D 角色檢視器' },
  { to: 'motion-capture', seenBy: '影片動作捕捉' },
])
  test(`捏好的角色送到 ${to}`, async ({ page, context }) => {
    const errors = await openTool(page, 'avatar-studio');
    await ready(page);
    await tab(page, '匯出');
    await radio(page, '3D 檔');
    await page.getByRole('textbox', { name: '名字' }).fill('小夜');
    const [next] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('button', { name: `送到${seenBy}`, exact: true }).click(),
    ]);
    await expect(next.getByText('收到角色「小夜」了').first()).toBeVisible({ timeout: 90_000 });
    await expect(next.getByText(/小夜/).filter({ visible: true }).last()).toBeVisible();
    await next.waitForTimeout(4000);
    await shoot(next, `who-${to}`);
    expect(errors).toEqual([]);
  });
