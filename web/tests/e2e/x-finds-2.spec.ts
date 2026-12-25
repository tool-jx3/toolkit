/** 2026-12-23 第二次搜尋找到的十個新工具與字型：畫面上做得到的事、玩家的 HTML 真的玩一次、動畫與各種檔案、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { encodePng } from '../../src/core/encode/png';
import {
  bytesOf,
  canvasPrint,
  download,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const spin = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
const flip = (page: Page, name: string) => page.getByRole('switch', { name, exact: true }).click();
const choose = async (page: Page, label: string, option: string) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
};
const pick = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
const template = (page: Page, list: string, name: string) =>
  page
    .getByRole('list', { name: list, exact: true })
    .getByRole('button', { name, exact: true })
    .click();
async function fill(page: Page, name: string, value: string) {
  await spin(page, name).fill(value);
  await spin(page, name).blur();
}
/** 點了之後畫布會變 */
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(async () => (await canvasPrint(page, id)) !== before, id).toBe(true);
}
/** 選格式（6 種以上是下拉選單）、匯出、下載 */
async function save(page: Page, format: string, limit = 60_000): Promise<Buffer> {
  const list = page.getByRole('combobox', { name: '格式', exact: true });
  if (await list.count()) await choose(page, '格式', format);
  else await radio(page, format);
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: limit });
  return bytesOf(await download(page, () => link.click()));
}
const isGif = (b: Buffer) => expect(b.subarray(0, 6).toString()).toBe('GIF89a');
const pngSize = (b: Buffer) => {
  expect(b.subarray(1, 4).toString()).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
const png = async (
  w: number,
  h: number,
  at: (x: number, y: number) => readonly [number, number, number, number],
) => {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(at(x, y), (y * w + x) * 4);
  return Buffer.from(await encodePng(px, w, h));
};
const file = (name: string, buffer: Buffer, mimeType = 'image/png') => ({ name, mimeType, buffer });
/** 去背的「立繪」 */
const figure = () =>
  png(300, 600, (x, y) =>
    Math.hypot(x - 150, y - 130) < 90 || (y > 200 && Math.abs(x - 150) < 100)
      ? [240, 190, 160, 255]
      : [0, 0, 0, 0],
  );

/* ---------- 配樂產生器 ---------- */
test('配樂產生器：換氣氛、只換旋律、編號、樂器；播放、收藏', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'bgm-maker');
  const number = box(page, '編號');
  const roll = () =>
    page.getByTestId('bgm-roll').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  const first = await number.inputValue();
  const print = await roll();
  await page.getByTestId('bgm-new').click();
  await expect(number).not.toHaveValue(first);
  await expect.poll(roll).not.toBe(print);
  /* 打回原本的編號＝同一首 */
  await number.fill(first);
  await number.press('Enter');
  await expect.poll(roll).toBe(print);
  await tab(page, '曲子');
  await pick(page, '氣氛', '恐怖 廢墟、半夜');
  await expect.poll(roll).not.toBe(print);
  await tab(page, '樂器');
  await page.getByRole('switch', { name: '鼓：開', exact: true }).click();
  /* 「作一首新的」會自己開始播；換設定時接著播 */
  const play = page.getByTestId('bgm-play');
  await expect(play).toHaveText('暫停', { timeout: 60_000 });
  await play.click();
  await expect(play).toHaveText('播放');
  await expect(page.getByTestId('bgm-status')).not.toContainText('鼓');
  await button(page, '收藏這一首').click();
  await tab(page, '收藏');
  await expect(box(page, '第 1 首的名稱')).toBeVisible();
  expect(errors).toEqual([]);
});

test('配樂產生器：短曲存成 WAV 與 MIDI；循環的 WAV 有循環點', async ({ page }) => {
  test.slow();
  await openTool(page, 'bgm-maker');
  await fill(page, '長度', '15');
  await tab(page, '匯出');
  const wav = await saveAudio(page, 'WAV');
  expect(wav.subarray(0, 4).toString()).toBe('RIFF');
  expect(wav.includes(Buffer.from('smpl'))).toBe(true);
  await tab(page, '曲子');
  await radio(page, '短曲');
  await tab(page, '匯出');
  expect((await saveAudio(page, 'WAV')).includes(Buffer.from('smpl'))).toBe(false);
  const midi = await bytesOf(await download(page, () => page.getByTestId('bgm-midi').click()));
  expect(midi.subarray(0, 4).toString()).toBe('MThd');
});
async function saveAudio(page: Page, format: string) {
  await radio(page, format);
  const [d] = await Promise.all([
    page.waitForEvent('download', { timeout: 90_000 }),
    page.getByTestId('bgm-audio').click(),
  ]);
  return bytesOf(d);
}

/* ---------- 手寫動畫 ---------- */
test('手寫動畫：改字、換墨與紙、方向；手寫板寫自己的筆跡；匯出 GIF', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'hand-writing');
  const id = 'hand-canvas';
  await changes(page, id, () => box(page, '要寫的字').fill('不要回頭'));
  await changes(page, id, () => radio(page, '直書'));
  await tab(page, '墨與紙');
  await changes(page, id, () => pick(page, '墨的種類', '血'));
  await changes(page, id, () => pick(page, '寫在哪裡', '黑板'));
  await tab(page, '寫字');
  await radio(page, '自己寫');
  const pad = page.getByTestId('hand-pad');
  await pad.scrollIntoViewIfNeeded();
  const at = (await pad.boundingBox())!;
  await page.mouse.move(at.x + 40, at.y + 40);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(at.x + 40 + i * 8, at.y + 40 + (i % 4) * 9);
  await page.mouse.up();
  await tab(page, '時間');
  await expect(page.getByTestId('hand-facts')).toContainText('1 筆');
  await tab(page, '匯出');
  isGif(await save(page, 'GIF', 120_000));
  expect(errors).toEqual([]);
});

/* 本站字型選了才下載：下載完之前先用備用字型畫，下載完要自己換上（2026-12-25 使用者回報選了沒有用） */
for (const [id, canvas, toFont] of [
  ['hand-writing', 'hand-canvas', null],
  ['number-fx', 'number-canvas', '樣子'],
] as const)
  test(`本站字型下載得慢：下載完自己換上（${id}）`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let release = () => {};
    const held = new Promise<void>((r) => {
      release = r;
    });
    await page.route(/TKIgyou1.*\.woff2/, async (r) => {
      await held;
      await r.continue();
    });
    await openTool(page, id);
    if (toFont) await tab(page, toFont);
    const slider = page.getByRole('slider', { name: '時間軸', exact: true });
    await slider.press('End');
    await page.locator('button[aria-haspopup=dialog]').filter({ hasText: 'Google' }).click();
    await tab(page, '本站字型');
    await page.getByRole('radio', { name: /TK Igyou 1/ }).click();
    await button(page, '完成').click();
    await expect(page.getByText('正在下載「異形明朝（認不得）」')).toBeVisible();
    await slider.press('End');
    await page.waitForTimeout(500);
    const before = await canvasPrint(page, canvas);
    release();
    await expect.poll(async () => (await canvasPrint(page, canvas)) !== before).toBe(true);
    await expect(page.getByText('正在下載「異形明朝（認不得）」')).toHaveCount(0);
  });

/* ---------- 彩繪玻璃 ---------- */
test('彩繪玻璃：換窗、切法、配色；點一片換顏色；房間裡的動圖', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'stained-glass');
  const id = 'stained-glass-canvas';
  await changes(page, id, () => pick(page, '形狀', '圓窗'));
  await changes(page, id, () => pick(page, '怎麼切', '魚鱗'));
  await changes(page, id, () => page.getByTestId('glass-reseed').click());
  await tab(page, '顏色');
  await page.getByTestId('stained-glass-pick').click();
  await expect(button(page, '不選了')).toBeVisible();
  await changes(page, id, () =>
    page.getByRole('tabpanel').getByRole('textbox', { name: '選到的這一片' }).fill('#12ff88'),
  );
  await button(page, '不選了').click();
  await expect(button(page, '不選了')).toHaveCount(0);
  await radio(page, '光在移動');
  await expect(page.getByTestId('stained-glass-motion')).toBeVisible();
  await tab(page, '匯出');
  isGif(await save(page, 'GIF', 120_000));
  expect(errors).toEqual([]);
});

/* ---------- 塗鴉牆 ---------- */
test('塗鴉牆：換牆、加塗鴉；暗號的答案與找不到的字', async ({ page }) => {
  const errors = await openTool(page, 'graffiti-wall');
  const id = 'graffiti-wall-canvas';
  await changes(page, id, () => page.getByTestId('graffiti-text').fill('午夜的貓'));
  await changes(page, id, () => pick(page, '樣式', '往下流'));
  await tab(page, '牆');
  await changes(page, id, () => choose(page, '牆的種類', '鐵捲門'));
  await tab(page, '暗號');
  await page.getByTestId('graffiti-clue').fill('午貓');
  await changes(page, id, () => radio(page, '暗號的答案'));
  await page.getByTestId('graffiti-clue').fill('午鱷');
  await expect(page.getByRole('tabpanel')).toContainText('鱷');
  expect(errors).toEqual([]);
});

/* ---------- 會動的字元畫 ---------- */
test('會動的字元畫：內建畫面、文字、圖片；字的種類；純文字與真文字的網頁', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'glyph-anime');
  const id = 'glyph-canvas';
  /* 停住，畫布才不會自己變 */
  await button(page, '暫停').click();
  await changes(page, id, () => choose(page, '來源', '文字'));
  await changes(page, id, () => page.getByTestId('glyph-text').fill('深淵'));
  await changes(page, id, () => choose(page, '來源', '圖片或影片'));
  await changes(page, id, async () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles(file('a.png', await figure())),
  );
  await tab(page, '樣子');
  await changes(page, id, () => radio(page, '點字（最細）'));
  await tab(page, '匯出');
  const html = await openPlayerHtml(page, 'glyph-html');
  expect(html).toMatch(/[⠁-⣿]/);
  await expect(page.locator('pre, canvas').first()).toBeVisible();
  expect(errors).toEqual([]);
});

/* ---------- 角色檔案劇場 ---------- */
test('角色檔案劇場：改名字與資料、換樣式；玩家選角色、說話、看故事', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'chara-theater');
  const id = 'theater-canvas';
  await radio(page, '緋村 茜');
  await changes(page, id, () => page.getByTestId('theater-name').fill('測試的人'));
  await tab(page, '內容');
  await changes(page, id, () => page.getByTestId('theater-facts').fill('生日：二月三十日'));
  await tab(page, '畫面');
  await changes(page, id, () => choose(page, '畫面樣式', '舊書頁'));
  await page.getByTestId('theater-title').fill('失蹤者名冊');
  await openPlayerHtml(page, 'theater-html');
  const root = page.locator('.ct');
  await expect(root.locator('.ct-title')).toHaveText('失蹤者名冊');
  await button(page, '測試的人').click();
  await expect(root.locator('.ct-name')).toHaveText('測試的人');
  await expect(root).toContainText('二月三十日');
  const words = root.locator('.ct-words');
  await button(page, '和測試的人說話').click({ force: true });
  await expect(words).not.toBeEmpty();
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

/* ---------- 立繪加手與道具 ---------- */
test('立繪加手與道具：放立繪、加道具、換手勢、取膚色、擦掉；只存手與道具', async ({ page }) => {
  const errors = await openTool(page, 'hand-prop');
  const id = 'hand-prop-canvas';
  await changes(page, id, async () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles(file('a.png', await figure())),
  );
  await changes(page, id, () =>
    page.getByTestId('hand-prop-list').getByRole('button').first().click(),
  );
  await changes(page, id, () =>
    choose(page, '種類', '武器與法器').then(() =>
      page.getByTestId('hand-prop-list').getByRole('button').nth(2).click(),
    ),
  );
  await tab(page, '選到的');
  await changes(page, id, () => pick(page, '手勢', '比 YA'));
  await changes(page, id, () => flip(page, '左右相反（換另一隻手）'));
  await radio(page, '取膚色');
  await changes(page, id, () => page.getByTestId('hand-prop-skin').click());
  await radio(page, '擦掉');
  await changes(page, id, async () => {
    const at = (await page.getByTestId('hand-prop-erase').boundingBox())!;
    await page.mouse.move(at.x + at.width * 0.35, at.y + at.height * 0.62);
    await page.mouse.down();
    await page.mouse.move(at.x + at.width * 0.65, at.y + at.height * 0.62, { steps: 10 });
    await page.mouse.up();
  });
  await radio(page, '移動');
  await changes(page, id, () => radio(page, '只有手與道具'));
  await tab(page, '匯出');
  pngSize(await save(page, 'PNG'));
  expect(errors).toEqual([]);
});

/* ---------- 日誌對話劇 ---------- */
const avatar = async () => (await png(60, 90, () => [180, 60, 80, 255])).toString('base64');
const message = (channel: string, who: string, text: string, face = '') =>
  `<article class="message" data-channel="${channel}"><div class="avatar ${face}"></div><span class="speaker" style="--speaker-color:#b03050">${who}</span><time datetime="2026-12-01T10:00:00Z"></time><div class="message-text">${text}</div></article>`;
test('日誌對話劇：讀 CCFOLIA 的日誌、改台本；播放、回顧、章節、記住位置', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'log-theater');
  const html = `<html><head><title>雨夜 [全部]</title><style>.avatar-image-0{background-image:url(data:image/png;base64,${await avatar()})}</style></head><body><h1 class="log-title">雨夜 [全部]</h1>${message('main', 'GM', '雨下了三天。')}${message('main', '佐藤', '有人在嗎？', 'avatar-image-0')}${message('other', '佐藤', '我去倒水')}${message('main', '佐藤', '門沒鎖。', 'avatar-image-0')}</body></html>`;
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(file('log.html', Buffer.from(html), 'text/html'));
  await page.getByTestId('log-theater-make').click();
  const script = page.getByTestId('log-theater-script');
  await expect(script).toHaveValue(/有人在嗎？/);
  await expect(script).not.toHaveValue(/倒水/);
  const text = await script.inputValue();
  await script.fill(`@章節 開門\n${text}\n@跳舞 佐藤`);
  await expect(page.getByRole('tabpanel')).toContainText('跳舞');
  await script.fill(`@章節 開門\n${text}`);
  const made = await openPlayerHtml(page, 'log-theater-html');
  expect(made).not.toContain('倒水');
  const root = page.locator('.lt');
  await root.getByRole('button', { name: /開始/ }).click();
  await expect(root.locator('.lt-words')).toContainText('雨下了三天。', { timeout: 15_000 });
  for (let i = 0; i < 8; i++) {
    if ((await root.locator('.lt-words').textContent())?.includes('門沒鎖')) break;
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
  }
  await expect(root.locator('.lt-words')).toContainText('門沒鎖');
  await expect(root.locator('.lt-one img').first()).toBeVisible();
  await root.getByRole('button', { name: /回顧/ }).click();
  await expect(root.locator('.lt-sheet')).toContainText('有人在嗎？');
  expect(errors).toEqual([]);
});

/* ---------- 微縮房間 ---------- */
const print3d = (page: Page, id: string) =>
  page
    .getByTestId(id)
    .screenshot()
    .then((b) => b.toString('base64'));
async function changes3d(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await print3d(page, id);
  await act();
  await expect
    .poll(async () => (await print3d(page, id)) !== before, { timeout: 20_000 })
    .toBe(true);
}
test('微縮房間：範本、放東西、搬東西、光線；俯視地圖與 3D 檔', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await openTool(page, 'mini-room');
  const id = 'mini-room-canvas';
  await changes3d(page, id, () => template(page, '範本', '地牢'));
  await tab(page, '東西');
  const things = page.getByRole('list', { name: '放好的東西', exact: true }).getByRole('listitem');
  const n = await things.count();
  await page.getByRole('button', { name: /^放「/ }).click();
  await expect(things).toHaveCount(n + 1);
  await changes3d(page, id, () => fill(page, '大小', '260'));
  await tab(page, '光線');
  await changes3d(page, id, () => radio(page, '白天'));
  await tab(page, '匯出');
  await radio(page, '俯視地圖');
  pngSize(await save(page, 'PNG', 90_000));
  await radio(page, '3D 檔');
  await button(page, '匯出 GLB').last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const glb = await bytesOf(await download(page, () => link.click()));
  expect(glb.subarray(0, 4).toString()).toBe('glTF');
  expect(glb.readUInt32LE(8)).toBe(glb.length);
  expect(errors).toEqual([]);
});

/* ---------- 會轉身的像素小人 ---------- */
test('像素小人：現成的角色、隊伍、零件、動作；拖曳轉身；動圖與走路圖', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'voxel-walker');
  const id = 'voxel-walker-canvas';
  const look = () =>
    page.evaluate(() =>
      JSON.stringify((window as unknown as { __walker?: { doc: () => unknown } }).__walker?.doc()),
    );
  const before = await look();
  await page.getByRole('list', { name: '隊伍', exact: true }).getByRole('button').first().click();
  await expect.poll(look).not.toBe(before);
  await tab(page, '零件');
  await pick(page, '頭髮', '雙馬尾');
  await expect.poll(look).toContain('"twin"');
  await tab(page, '動作');
  await pick(page, '動作', '跳舞');
  await expect.poll(look).toContain('"dance"');
  const at = (await page.getByTestId(id).boundingBox())!;
  const turned = await look();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2 + 90, at.y + at.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect.poll(look).not.toBe(turned);
  await tab(page, '匯出');
  isGif(await save(page, 'GIF', 90_000));
  await radio(page, '走路圖');
  await expect(page.getByTestId('voxel-walker-sheet')).toBeVisible();
  const [w, h] = pngSize(await save(page, 'PNG'));
  expect(w! % 8 === 0 && h! % 2 === 0).toBe(true);
  expect(errors).toEqual([]);
});

/* ---------- 視覺回歸 ---------- */
/** 會動的預覽停在第一格 */
const still = async (page: Page) => {
  await button(page, '暫停').first().click();
  await button(page, '回到開頭').first().click();
};
for (const [id, prepare] of [
  /* 聲音算好了才拍 */
  ['bgm-maker', (page) => expect(page.getByTestId('bgm-play')).toBeEnabled({ timeout: 30_000 })],
  ['hand-writing', still],
  ['stained-glass'],
  ['graffiti-wall'],
  ['glyph-anime', still],
  ['chara-theater'],
  ['hand-prop'],
  [
    'log-theater',
    async (page) => {
      await expect(page.locator('.lt').getByRole('button', { name: '開始' })).toBeVisible();
      await page.waitForTimeout(600);
    },
  ],
  /* 3D 的畫面每台機器畫出來差一點，只比介面 */
  [
    'mini-room',
    (page) =>
      page.addStyleTag({ content: '[data-testid="mini-room-canvas"] { visibility: hidden }' }),
  ],
  /* 系統設定「減少動態效果」時一開始就是停住的 */
  [
    'voxel-walker',
    async (page) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.reload();
      await expect(button(page, '播放')).toBeVisible();
    },
  ],
] as [string, ((page: Page) => Promise<unknown>)?][])
  test.describe(id, () => visualTests(id, prepare));
