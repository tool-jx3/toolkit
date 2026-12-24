/** 立體技能特效：挑、疊、圖層、鏡頭、試放、聲音、匯出、讀 TsubuNova 的檔案、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
/* 沒有顯示卡時畫一格要零點幾秒 */
const SLOW = { timeout: 20_000 };
const ID = 'fx-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const pick = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
const card = (page: Page, name: string) => page.locator('button', { hasText: name }).first();
async function choose(page: Page, label: string, option: string | RegExp) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page
    .getByRole('option', { name: option, exact: typeof option === 'string' })
    .first()
    .click();
}
const spin = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
async function setNumber(page: Page, name: string, value: number) {
  await spin(page, name).fill(String(value));
  await spin(page, name).blur();
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  /* 移開滑鼠，小圖就不會一直重畫 */
  if (await page.getByRole('radiogroup', { name: '按下去' }).count()) await page.mouse.move(640, 5);
  await expect.poll(() => canvasPrint(page, ID), SLOW).not.toBe(before);
}
/** 停在時間軸的幾分之幾 */
async function stopAt(page: Page, part: number) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const b = (await page.getByRole('slider', { name: '時間軸' }).boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
/** 停住、改小：沒有顯示卡的機器也畫得快 */
async function open(page: Page, at = 0.4, width = 240, height = 240) {
  const errors = await openTool(page, 'skill-fx');
  await stopAt(page, at);
  await tab(page, '畫面');
  await setNumber(page, '寬', width);
  await setNumber(page, '高', height);
  return errors;
}
/** 有東西的比例 */
const painted = (page: Page, id = ID) =>
  page.getByTestId(id).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]! > 8) n++;
    return (4 * n) / d.length;
  });
const undo = (page: Page) => page.getByRole('button', { name: '復原' }).first().click();
const layers = (page: Page) => page.locator('[data-layer-row]');

test('挑特效：四類、找、換上去、調整後加進來、放不下時說明', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await open(page);
  await expect.poll(() => painted(page)).toBeGreaterThan(0.05);
  expect(await painted(page)).toBeLessThan(0.98);
  await tab(page, '特效');
  await changes(page, () => card(page, '寒霜新星').click());
  await pick(page, '從哪裡挑', '零件');
  await page.getByRole('searchbox').or(page.getByLabel('找特效')).first().fill('閃電');
  const cards = page.getByRole('list', { name: '零件的特效' }).getByRole('button');
  await expect.poll(() => cards.count()).toBeGreaterThan(1);
  expect(await cards.count()).toBeLessThan(100);
  await changes(page, () => cards.first().click());
  await tab(page, '圖層');
  const before = await layers(page).count();
  await tab(page, '特效');
  await pick(page, '按下去', '加進來');
  await button(page, '加進來之前先調整').click();
  await setNumber(page, '大小', 0.5);
  await setNumber(page, '換色（轉色相）', 120);
  await pick(page, '從哪裡挑', '組合');
  const combos = page.getByRole('list', { name: '組合的特效' }).getByRole('button');
  await expect(combos).toHaveCount(88);
  await combos.nth(3).click();
  await tab(page, '圖層');
  await expect.poll(() => layers(page).count()).toBeGreaterThan(before);
  await nextStep(page);
  await undo(page);
  await expect(layers(page)).toHaveCount(before);
  await tab(page, '特效');
  await pick(page, '從哪裡挑', '精選');
  for (let i = 0; i < 4; i++) await card(page, '虛空之門').click();
  await expect(page.getByText('「虛空之門」放不下').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('圖層：加、複製、隱藏、換順序、拿掉、從頭做', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '圖層');
  const n = await layers(page).count();
  await changes(page, () => button(page, '加一層').click());
  await expect(layers(page)).toHaveCount(n + 1);
  await page.getByRole('textbox', { name: '名稱', exact: true }).fill('我的光點');
  await expect(layers(page).last()).toContainText('我的光點');
  await button(page, '複製這一層').click();
  await expect(layers(page)).toHaveCount(n + 2);
  await changes(page, () => layers(page).last().getByRole('button', { name: /隱藏/ }).click());
  await button(page, '拿掉：我的光點').last().click();
  await expect(layers(page)).toHaveCount(n + 1);
  await layers(page).last().focus();
  await button(page, '從一層開始做').click();
  await expect(layers(page)).toHaveCount(1);
  await expect(button(page, /^拿掉：/)).toBeDisabled();
  await nextStep(page);
  await undo(page);
  await expect(layers(page)).toHaveCount(n + 1);
  expect(errors).toEqual([]);
});

test('一層的設定：動作、樣子、顏色、數值、接在別層、變化、位置、路線、風', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await open(page);
  await tab(page, '圖層');
  await button(page, '從一層開始做').click();
  await changes(page, () => pick(page, '動作', '漩渦'));
  await changes(page, () => choose(page, '樣子', '星星'));
  await changes(page, async () => {
    const hex = page.getByRole('textbox', { name: '開始的顏色', exact: true });
    await hex.fill('#00ff40');
    await hex.press('Enter');
  });
  await changes(page, () => setNumber(page, '數量', 40));
  await changes(page, () => setNumber(page, '往外多遠', 200));
  /* 變化：整段都變暗 */
  await button(page, '變化').click();
  await page.getByRole('switch', { name: '亮度', exact: true }).click();
  await expect(
    page.getByText('亮度的變化').or(page.getByLabel('亮度的變化')).first(),
  ).toBeVisible();
  await page.getByRole('switch', { name: '亮度', exact: true }).click();
  await button(page, '位置與角度').click();
  await page.getByRole('switch', { name: '使用', exact: true }).first().click();
  await changes(page, () => setNumber(page, '往右', 80));
  await button(page, '移動的路線').click();
  await changes(page, () => page.getByRole('switch', { name: '使用', exact: true }).nth(1).click());
  await button(page, '風與地板').click();
  await changes(page, () => page.getByRole('switch', { name: '使用', exact: true }).nth(2).click());
  await page.getByRole('switch', { name: '有地板' }).click();
  await expect(spin(page, '彈多高')).toBeVisible();
  /* 接在前一層的後面 */
  await button(page, '加一層').click();
  await choose(page, '接在哪一層', /漩渦/);
  await choose(page, '什麼時候接', '它走到一半的時候');
  await setNumber(page, '它走到幾成', 50);
  await expect(page.getByText(/^第 .* 秒開始$/)).toHaveCount(0);
  await button(page, '時間').click();
  await expect(page.getByText(/^第 [1-9][\d.]* 秒開始$/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('光紋：現成的、自己寫（寫錯會說）、自己的圖；石頭用石紋', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await open(page);
  await tab(page, '圖層');
  await button(page, '從一層開始做').click();
  await pick(page, '動作', '光紋');
  await expect.poll(() => painted(page)).toBeGreaterThan(0);
  await changes(page, () => pick(page, '光紋', '空間皺褶'));
  await pick(page, '光紋的來源', '自己寫');
  const code = page.getByTestId('own-code');
  await code.fill('return vec4(rd,green,blue,0);');
  await expect(page.getByText('第 1 行：不認得「rd」。')).toBeVisible();
  await changes(page, () => code.fill('return vec4(red,green,blue,0);'));
  await pick(page, '光紋的來源', '自己的圖');
  const png = Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d')!;
      x.fillStyle = '#fff';
      x.fillRect(8, 8, 24, 48);
      return c.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );
  await changes(page, () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles({ name: '紋章.png', mimeType: 'image/png', buffer: png }),
  );
  await expect(page.getByText('紋章.png（64 × 64）')).toBeVisible();
  await expect.poll(() => painted(page)).toBeGreaterThan(0);
  await changes(page, () => setNumber(page, '排幾格', 4));
  await pick(page, '動作', '岩石');
  await expect(
    page.getByRole('radiogroup', { name: '石紋', exact: true }).getByRole('radio'),
  ).toHaveCount(9);
  expect(errors).toEqual([]);
});

test('鏡頭與畫面：拖曳、滾輪、鍵盤、角度、亮度、換色、循環的提醒', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await open(page);
  const pad = page.getByTestId('camera-pad');
  const b = (await pad.boundingBox())!;
  const at = [b.x + b.width / 2, b.y + b.height / 2] as const;
  const yaw = Number(await spin(page, '轉到哪裡').inputValue());
  await changes(page, async () => {
    await page.mouse.move(...at);
    await page.mouse.down();
    await page.mouse.move(at[0] + b.width / 4, at[1], { steps: 4 });
    await page.mouse.up();
  });
  const turned = Number(await spin(page, '轉到哪裡').inputValue());
  expect(turned).toBeGreaterThan(yaw + 30);
  await nextStep(page);
  await undo(page);
  await expect(spin(page, '轉到哪裡')).toHaveValue(String(yaw));
  await page.mouse.move(...at);
  await changes(page, () => page.mouse.wheel(0, -200));
  expect(Number(await spin(page, '放大').inputValue())).toBeGreaterThan(110);
  await pad.focus();
  await changes(page, () => page.keyboard.press('ArrowUp'));
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(at[0], at[1] - 40, { steps: 3 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  expect(Number(await spin(page, '往上移').inputValue())).toBeGreaterThan(5);
  await changes(page, () => button(page, '正上方').click());
  await changes(page, () => page.getByRole('switch', { name: '沒有遠近感' }).click());
  await setNumber(page, '播一次繞幾圈', 0.5);
  await expect(page.getByText(/接起來會跳一下/)).toBeVisible();
  await setNumber(page, '播一次繞幾圈', 1);
  await expect(page.getByText(/接起來會跳一下/)).toHaveCount(0);
  await page.getByRole('switch', { name: '慢慢移到另一個角度' }).click();
  await expect(page.getByText(/接起來會跳一下/)).toBeVisible();
  await button(page, '重設').click();
  await changes(page, () => setNumber(page, '整份換色（轉色相）', 150));
  await changes(page, () => setNumber(page, '光暈', 2));
  await changes(page, () => button(page, '換一種排法').click());
  await setNumber(page, '速度', 2);
  await expect(page.getByText(/\/3\.00|／3\.00/).first()).toBeVisible();
  await choose(page, '尺寸', '1280 × 720');
  await expect(spin(page, '寬')).toHaveValue('1280');
  expect(errors).toEqual([]);
});

test('試放：按住蓄力、放開發射、Esc 取消、存下那一發', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await open(page);
  await tab(page, '試放');
  await expect(page.getByText(/先挑一招才能試放/)).toBeVisible();
  await button(page, '熾陽彈').click();
  const pad = page.getByTestId('play-pad');
  const phase = (v: string) => expect(pad).toHaveAttribute('data-phase', v, { timeout: 40_000 });
  await phase('idle');
  const save = button(page, '用剛剛這一發做成動畫');
  await expect(save).toBeDisabled();
  /* 取消的不算一發 */
  await pad.focus();
  await page.keyboard.down(' ');
  await phase('charge');
  await page.keyboard.press('Escape');
  await phase('fly');
  await page.keyboard.up(' ');
  await phase('idle');
  await expect(save).toBeDisabled();
  await button(page, '打在地上').click();
  const b = (await pad.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.7);
  await page.mouse.down();
  await phase('charge');
  await page.waitForTimeout(600);
  await expect.poll(() => painted(page, 'play-canvas')).toBeGreaterThan(0.005);
  await page.mouse.up();
  await phase('fly');
  await phase('idle');
  await save.click();
  await expect(page.getByRole('radio', { name: '放一發' })).toBeChecked();
  await setNumber(page, '蓄力幾秒', 1);
  await tab(page, '匯出');
  /* 不在試放頁就回到播放列 */
  await stopAt(page, 0.2);
  await expect.poll(() => painted(page)).toBeGreaterThan(0.005);
  expect(errors).toEqual([]);
});

test('聲音：預覽、只聽一層、下載的檔案有聲音', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await open(page);
  const toggle = page.getByRole('switch', { name: '預覽時播放聲音' });
  await toggle.click();
  await expect(page.getByText('正在準備聲音。')).toHaveCount(0, { timeout: 30_000 });
  await tab(page, '聲音');
  await expect(page.getByRole('radiogroup', { name: '風格' }).getByRole('radio')).toHaveCount(3);
  const peaks = async () => {
    const d = await download(page, () => page.getByTestId('skill-audio').click());
    const wav = await bytesOf(d);
    expect(wav.subarray(0, 4).toString()).toBe('RIFF');
    let top = 0;
    for (let i = 60; i + 1 < wav.length; i += 2) top = Math.max(top, Math.abs(wav.readInt16LE(i)));
    return { name: d.suggestedFilename(), top, print: wav.subarray(44).toString('base64') };
  };
  await page.getByRole('radio', { name: 'WAV', exact: true }).click();
  const a = await peaks();
  expect(a.name).toBe('立體技能特效-虛空之門.wav');
  expect(a.top).toBeGreaterThan(1500);
  await button(page, '3').click();
  expect((await peaks()).print).not.toBe(a.print);
  await choose(page, '用什麼聲音', '打雷');
  await button(page, '只聽這一層').click();
  await expect(button(page, '只聽這一層')).toBeEnabled({ timeout: 20_000 });
  await choose(page, '用什麼聲音', '不要聲音');
  await expect(button(page, '只聽這一層')).toBeDisabled();
  await page.getByRole('switch', { name: '有聲音' }).click();
  await expect(page.getByText(/聲音關掉了/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('匯出：WebP、每一層分開、精靈圖、有聲音的影片', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await open(page, 0.4, 96, 96);
  await setNumber(page, '一共幾秒', 1);
  await tab(page, '匯出');
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await button(page, /匯出 WebP/).click();
  await expect(link).toHaveAttribute('download', '立體技能特效-虛空之門.webp', { timeout: 60_000 });
  const webp = await bytesOf(await download(page, () => link.click()));
  expect(webp.includes('ANMF')).toBe(true);
  await pick(page, '疊加的圖層', '每一層分開');
  await page.getByRole('radio', { name: 'PNG', exact: true }).click();
  await button(page, /匯出 PNG/).click();
  const zip = await download(page, () => button(page, '打包成 ZIP').click());
  const names = Object.keys(unzipSync(await bytesOf(zip)));
  expect(names.length).toBe(9);
  expect(names).toContain('立體技能特效-虛空之門-9-繞圈（星星）.png');

  await button(page, '精靈圖').click();
  await setNumber(page, '每一格的寬度', 48);
  const sheet = unzipSync(
    await bytesOf(await download(page, () => button(page, '下載精靈圖（PNG 與 JSON）').click())),
  );
  const info = JSON.parse(Buffer.from(sheet['立體技能特效-虛空之門.json']!).toString());
  expect(info).toMatchObject({ frameWidth: 48, frames: 20, fps: 20, loop: true });

  await pick(page, '要存成', '影片（有聲音）');
  await button(page, /匯出 WebM/).click();
  await expect(link).toHaveAttribute('download', /\.webm$/, { timeout: 60_000 });
  const webm = await bytesOf(await download(page, () => link.click()));
  expect(webm.includes('A_OPUS')).toBe(true);
  /* 透明的那一份 */
  expect(webm.includes(Buffer.from([0x53, 0xc0, 0x81, 0x01]))).toBe(true);
  expect(errors).toEqual([]);
});

test('開啟 TsubuNova 的專案檔', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '特效');
  await button(page, '開啟 TsubuNova 的專案檔').click();
  const file = (name: string, text: string) => ({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  const input = page.locator('input[type=file][accept*=json]').first();
  await input.setInputFiles(file('別的.json', '{"a":1}'));
  await expect(page.getByText('「別的.json」不是 TsubuNova 的專案檔').first()).toBeVisible();
  await changes(page, () =>
    input.setInputFiles(
      file(
        'demo.tsubunova.json',
        JSON.stringify({
          duration: 2,
          loop: true,
          layers: [{ motion: 'nova', life: 2, radius: 90, count: 200, size: 3, texture: 'x' }],
        }),
      ),
    ),
  );
  await expect(page.getByText('已開啟「demo」').first()).toBeVisible();
  await expect(page.getByText(/沒有帶過來：貼上去的圖/)).toBeVisible();
  await tab(page, '圖層');
  await expect(layers(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('skill-fx', (page) => stopAt(page, 0.3));
});
