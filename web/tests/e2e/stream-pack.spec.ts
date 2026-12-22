/**
 * 直播畫面包產生器（建置產物 tools/stream-pack/）的端對端測試：
 * - 開頁沒有錯誤、範例 1、頁尾只有靈感來源；改內容預覽跟著變、復原重做、重新整理還在；
 * - 名單（加、排序、刪、上限）、場景（勾選、倒數、鏡頭框、話題與時鐘）、風格與主色、範例；
 * - 畫面頁（scene.html）：只載入自己的程式、透明背景、倒數、換網址重畫、壞的網址、網址裡的 HTML 只當文字、
 *   系統設定減少動態時畫面照樣會動（預覽靜止並說明）；排版掃描在 stream-pack-layout.spec.ts；
 * - 匯出：OBS 場景群組、離線包（擋掉所有網路用 file:// 開）、字型嵌進檔案、PNG 和畫面頁一致；接上聊天視窗與通話立繪；
 * - 自己的圖：網址與場景群組停用、頭像放進框、專案檔 ZIP；
 * - 390／360／320 寬沒有橫向捲動、按鈕不超出畫面；視覺基準 1280、390、開場與跑團中的畫面。
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type Browser, expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { parseChunks, readIhdr } from '../helpers/png';

const URL_BASE = `/${outputDir(getTool('stream-pack') ?? { id: 'stream-pack', status: 'next' })}/`;
/* 2026-12-22（二）21:05，台北 */
const NOW = new Date('2026-12-22T21:05:00+08:00');

const FORMAT = {
  collection: 'OBS 場景群組（JSON）',
  offline: '離線包（ZIP）',
  png: '這個場景的 PNG',
  pngs: '全部場景的 PNG',
};

async function noFonts(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
}

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await noFonts(page);
  await page.goto(URL_BASE);
  await expect(page.getByRole('heading', { level: 1, name: '直播畫面包產生器' })).toBeVisible();
  return errors;
}

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
/** 預覽的舞台（在 Shadow DOM 裡；Playwright 的選擇器會穿過去） */
const stage = (page: Page) => page.locator('[data-scene-view]:not([aria-label=""]) .tks');
const exportPanel = (page: Page) => page.getByRole('region', { name: '匯出' });
const seeScene = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: '看哪個場景' })
    .getByRole('radio', { name, exact: true })
    .click();

async function exported(page: Page, format: string, index = 0) {
  const panel = exportPanel(page);
  await panel.getByRole('radio', { name: format }).click();
  await panel.getByRole('button', { name: `匯出 ${format}` }).click();
  const link = panel.getByRole('link', { name: /下載/ }).nth(index);
  await expect(link).toBeVisible({ timeout: 40_000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), link.click()]);
  return {
    name: dl.suggestedFilename(),
    bytes: new Uint8Array(readFileSync((await dl.path()) as string)),
  };
}

/** 「瀏覽器來源的網址」裡某個場景的網址 */
async function sceneLink(page: Page, scene: string) {
  const head = page.getByRole('button', { name: '瀏覽器來源的網址' });
  if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
  return page
    .getByTestId('scene-urls')
    .getByRole('textbox', { name: scene, exact: true })
    .inputValue();
}

async function useExample(page: Page, name: RegExp) {
  await tab(page, '內容').click();
  await page.getByRole('button', { name: '換成範例…' }).click();
  await page.getByRole('dialog').getByRole('button', { name }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '套用' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

async function closeToasts(page: Page) {
  for (const b of await page.getByRole('button', { name: '關閉通知' }).all()) await b.click();
  await expect(page.getByRole('button', { name: '關閉通知' })).toHaveCount(0);
  await page.mouse.move(0, 0);
}

async function solidPng(name: string, w: number, h: number, rgb: [number, number, number]) {
  const px = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) px.set([...rgb, 255], i * 4);
  return { name, mimeType: 'image/png', buffer: Buffer.from(await encodePng(px, w, h)) };
}

/** 某一點的顏色（截圖，透明的地方 alpha＝0） */
async function pixelAt(page: Page, png: Uint8Array, x: number, y: number): Promise<number[]> {
  return page.evaluate(
    async ([data, px, py]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d') as CanvasRenderingContext2D;
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(px as number, py as number, 1, 1).data];
    },
    [Buffer.from(png).toString('base64'), x, y] as const,
  );
}

/** 兩張圖差很多（任一通道差超過 32）的像素比例 */
async function diffRatio(page: Page, a: Uint8Array, b: Uint8Array): Promise<number> {
  return page.evaluate(
    async (pair) => {
      const read = async (data: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d') as CanvasRenderingContext2D;
        ctx.fillStyle = '#4a6a4f';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, c.width, c.height).data;
      };
      const [p, q] = [await read(pair[0]), await read(pair[1])];
      if (p.length !== q.length) return 1;
      let n = 0;
      for (let i = 0; i < p.length; i += 4)
        if ([0, 1, 2].some((k) => Math.abs(p[i + k] - q[i + k]) > 32)) n++;
      return n / (p.length / 4);
    },
    [a, b].map((x) => Buffer.from(x).toString('base64')),
  );
}

/** OBS 大小（1920 × 1080）的畫面頁 */
async function obsPage(browser: Browser, url: string, reducedMotion?: 'reduce') {
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    timezoneId: 'Asia/Taipei',
    reducedMotion,
  });
  const page = await ctx.newPage();
  await noFonts(page);
  await page.clock.install({ time: NOW });
  await page.goto(url);
  return { ctx, page };
}

test('開頁：範例 1 的開場、頁尾只有靈感來源、沒有錯誤', async ({ page }) => {
  const errors = await open(page);
  await expect(stage(page)).toHaveAttribute('data-look', 'abyss');
  await expect(stage(page).locator('.title')).toHaveText('即將開始');
  await expect(stage(page).locator('.who')).toHaveCount(5);
  await expect(stage(page).locator('.count')).toHaveText(/^(10:00|09:5\d)$/);
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'z00mggwp/obs-overlay-wizard' })).toHaveAttribute(
    'href',
    'https://github.com/z00mggwp/obs-overlay-wizard',
  );
  /* 數字鍵換場景 */
  await page.keyboard.press('4');
  await expect(stage(page)).toHaveAttribute('data-scene', 'play');
  await expect(stage(page).locator('.cam')).toHaveCount(5);
  expect(errors).toEqual([]);
});

test('內容：改字預覽跟著變、一次輸入一步復原、重新整理還在', async ({ page }) => {
  const errors = await open(page);
  const name = page.getByRole('textbox', { name: '團名或頻道名' });
  await name.fill('');
  await name.pressSequentially('月下<b>骰子');
  await name.blur();
  await expect(stage(page).locator('.kick')).toHaveText('月下<b>骰子');
  await expect(stage(page).locator('.kick b')).toHaveCount(0);
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect(name).toHaveValue('鹽霧旅社');
  await page.getByRole('button', { name: /^重做/ }).click();
  await expect(name).toHaveValue('月下<b>骰子');

  /* 名單：加到 8 人、換順序、刪掉 */
  const rows = page.getByTestId('cast-row');
  const add = page.getByRole('button', { name: '加一個人' });
  for (let i = 0; i < 3; i++) await add.click();
  await expect(rows).toHaveCount(8);
  await expect(add).toBeDisabled();
  await page.getByRole('textbox', { name: '第 6 個人的名字' }).fill('新來的');
  await expect(stage(page).locator('.who')).toHaveCount(6);
  await page.getByRole('button', { name: '第 6 個人往前' }).click();
  await expect(page.getByRole('textbox', { name: '第 5 個人的名字' })).toHaveValue('新來的');
  await page.getByRole('button', { name: '刪除第 1 個人' }).click();
  await expect(rows).toHaveCount(7);
  await expect(stage(page).locator('.who b').first()).toHaveText('栗子');

  await page.reload();
  await expect(page.getByRole('textbox', { name: '團名或頻道名' })).toHaveValue('月下<b>骰子');
  await expect(rows).toHaveCount(7);
  expect(errors).toEqual([]);
});

test('場景：勾選、倒數的三種、預覽的狀態、鏡頭框與話題', async ({ page }) => {
  await open(page);
  await tab(page, '場景').click();
  const hold = page.getByRole('radiogroup', { name: '倒數' }).last();
  const count = stage(page).locator('.count');
  await hold.getByRole('radio', { name: '進行中' }).click();
  await expect(count).toHaveText('05:00');
  await hold.getByRole('radio', { name: '結束' }).click();
  await expect(count).toHaveText('馬上開始');
  await expect(count).toHaveClass(/done/);
  await hold.getByRole('radio', { name: '開始' }).click();
  await expect(count).toHaveText('10:00');
  await page.getByRole('spinbutton', { name: '分鐘' }).fill('90');
  await expect(count).toHaveText('1:30:00');

  /* 到幾點：打到一半先留著，看不懂時說明 */
  await page.getByRole('radio', { name: '到幾點' }).first().click();
  const at = page.getByRole('textbox', { name: '幾點幾分' });
  await at.fill('21');
  await expect(page.getByText('寫成 20:00 這樣的時刻。')).toBeVisible();
  await at.fill('21:30');
  await expect(page.getByText('寫成 20:00 這樣的時刻。')).toHaveCount(0);
  await expect(count).toHaveAttribute('data-value', '21:30');

  /* 改哪個場景就看哪個 */
  await page.getByRole('button', { name: /^休息/ }).click();
  await expect(stage(page)).toHaveAttribute('data-scene', 'break');
  await page.getByRole('radiogroup', { name: '排法' }).getByRole('radio', { name: '側欄' }).click();
  await expect(stage(page)).toHaveAttribute('data-scene', 'play');
  const boxes = () =>
    stage(page)
      .locator('.cam')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).style.left));
  expect(new Set(await boxes()).size).toBeGreaterThan(1);
  await page.getByRole('switch', { name: '聊天區的框' }).click();
  await expect(stage(page).locator('.chat')).toHaveCount(0);
  await page.getByRole('switch', { name: '框外鋪滿背景' }).click();
  await expect(stage(page).locator('.cover')).toHaveCount(1);
  await page.getByRole('switch', { name: '話題條' }).click();
  await expect(stage(page).locator('.topic')).toHaveCount(0);
  await page.getByRole('switch', { name: '話題條' }).click();
  await page.getByRole('textbox', { name: '第 2 條的話題' }).fill('找到鑰匙');
  await expect(stage(page).locator('.topic')).toHaveCount(2);

  /* 沒勾的場景照樣看得到，但不匯出；至少留一個 */
  for (const s of ['休息', '結尾', '跑團中', '雜談'])
    await page.getByRole('checkbox', { name: s }).click();
  await expect(page.getByRole('checkbox', { name: '開場' })).toBeDisabled();
  await seeScene(page, '結尾');
  await expect(page.getByText('這個場景沒有勾選，不會匯出。')).toBeVisible();
  const json = JSON.parse(strFromU8((await exported(page, FORMAT.collection)).bytes));
  expect(json.scene_order).toEqual([{ name: '開場' }]);
});

test('風格：換樣子、主色與回到風格的主色、動態、範例', async ({ page }) => {
  await open(page);
  await tab(page, '風格').click();
  await page.getByRole('radio', { name: '霓虹' }).click();
  await expect(stage(page)).toHaveAttribute('data-look', 'neon');
  const color = page.getByRole('textbox', { name: /主色|色碼/ }).first();
  await expect(color).toHaveValue('#a855f7');
  await color.fill('#00aa88');
  await color.press('Enter');
  const main = () => stage(page).evaluate((e) => getComputedStyle(e).getPropertyValue('--main'));
  await expect.poll(main).toBe('#00aa88');
  /* 換樣子時自己的主色留著 */
  await page.getByRole('radio', { name: '古書' }).click();
  await expect.poll(main).toBe('#00aa88');
  await page.getByRole('button', { name: '用風格的主色' }).click();
  await expect.poll(main).toBe('#8c2f2a');
  await page.getByRole('switch', { name: '動態' }).click();
  await expect(stage(page)).toHaveAttribute('data-motion', 'off');
  await useExample(page, /終端機/);
  await expect(stage(page)).toHaveAttribute('data-look', 'terminal');
  await expect(stage(page).locator('.title')).toHaveText('等待連線');
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect(stage(page)).toHaveAttribute('data-look', 'tome');
});

test('畫面頁：只載入自己的程式、倒數、換網址重畫、壞的網址', async ({ page, browser }) => {
  await open(page);
  const url = await sceneLink(page, '開場');
  expect(url).toMatch(/\/stream-pack\/scene\.html#1\.[\w-]+$/);
  const play = await sceneLink(page, '跑團中');

  const { ctx, page: obs } = await obsPage(browser, 'about:blank');
  const files: string[] = [];
  const errors: string[] = [];
  obs.on('request', (r) => files.push(r.url()));
  obs.on('pageerror', (e) => errors.push(e.message));
  await obs.goto(url);
  const count = obs.locator('.count');
  await expect(count).toHaveText('10:00');
  /* 頁面、三個以內的 JS、一個字型樣式表；沒有 React 與介面的樣式 */
  const own = files.filter((f) => !f.includes('fonts.googleapis.com'));
  expect(own.filter((f) => /\.css/.test(f))).toEqual([]);
  expect(own.filter((f) => /\.js/.test(f)).length).toBeLessThanOrEqual(3);
  expect(files.filter((f) => f.includes('fonts.googleapis.com'))).toHaveLength(1);
  await obs.clock.runFor(61_000);
  await expect(count).toHaveText('08:59');
  await obs.clock.runFor(9 * 60_000);
  await expect(count).toHaveText('馬上開始');
  /* 重新載入（OBS 切到場景時）從頭倒數 */
  await obs.reload();
  await expect(count).toHaveText('10:00');

  /* 只換「#」後面：不重新載入也重畫；背景透明、時鐘是當地時間、社群輪流 */
  await obs.evaluate(
    (h) => {
      location.hash = h;
    },
    play.slice(play.indexOf('#')),
  );
  await expect(obs.locator('.tks')).toHaveAttribute('data-scene', 'play');
  await expect(obs.locator('.tks')).toHaveCount(1);
  await expect(obs.locator('.clock b')).toHaveText('21:15');
  await expect(obs.locator('.turns .on')).toContainText('saltfog_inn');
  await obs.clock.runFor(7100);
  await expect(obs.locator('.turns .on')).toContainText('@saltfog-inn');
  const shot = await obs.screenshot({ omitBackground: true, animations: 'disabled' });
  expect((await pixelAt(page, shot, 700, 500))[3]).toBe(0);
  expect((await pixelAt(page, shot, 1660, 700))[3]).toBeGreaterThan(100);
  expect((await pixelAt(page, shot, 1660, 700))[3]).toBeLessThan(255);

  /* 視窗不是 1920 × 1080 時整個縮放 */
  await obs.setViewportSize({ width: 1280, height: 720 });
  await expect
    .poll(() => obs.locator('.tks').evaluate((e) => Math.round(e.getBoundingClientRect().width)))
    .toBe(1280);

  /* 壞的網址：說明，不是一片空白 */
  for (const [hash, text] of [
    ['', '沒有畫面的設定'],
    ['#9.abcd', '比較新的版本'],
    [url.slice(url.indexOf('#'), -9), '不完整'],
  ]) {
    await obs.goto('about:blank');
    await obs.goto(url.slice(0, url.indexOf('#')) + hash);
    await expect(obs.locator('.note')).toContainText(text);
  }
  expect(errors).toEqual([]);
  await ctx.close();
});

/** 進行中的動畫數（Shadow DOM 裡的也算） */
const running = (page: Page) =>
  stage(page)
    .or(page.locator('body > .tks'))
    .evaluate(
      (e) =>
        (e.getRootNode() as Document | ShadowRoot)
          .getAnimations()
          .filter((a) => a.playState === 'running').length,
    );

test('畫面頁：網址裡的 HTML 只當文字；「動態」關掉才靜止，不看系統設定', async ({
  page,
  browser,
}) => {
  await open(page);
  await page.getByRole('textbox', { name: '團名或頻道名' }).fill('<img src=x onerror=x()>');
  await page
    .getByRole('textbox', { name: '第 1 個帳號', exact: true })
    .fill('"><script>bad()</script>');
  const url = await sceneLink(page, '開場');
  const moving = await obsPage(browser, url);
  await expect(moving.page.locator('.kick')).toHaveText('<img src=x onerror=x()>');
  await expect(moving.page.locator('body img, .tks script, [onerror]')).toHaveCount(0);
  expect(await running(moving.page)).toBeGreaterThan(10);
  await moving.ctx.close();

  /* 主播的電腦關掉動畫：給 OBS 的畫面照樣會動，這一頁的預覽靜止並說明 */
  const reduced = await obsPage(browser, url, 'reduce');
  await expect(reduced.page.locator('.count')).toHaveText('10:00');
  expect(await running(reduced.page)).toBeGreaterThan(10);
  await reduced.ctx.close();
  const note = page.getByText('預覽是靜止的；給 OBS 的畫面照樣會動');
  await expect(note).toHaveCount(0);
  expect(await running(page)).toBeGreaterThan(10);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(note).toBeVisible();
  await expect.poll(() => running(page)).toBe(0);
  expect(await sceneLink(page, '開場')).toBe(url);

  /* 「動態」關掉：畫面靜止，倒數照走 */
  await tab(page, '風格').click();
  await page.getByRole('switch', { name: '動態' }).click();
  await expect(note).toHaveCount(0);
  const still = await obsPage(browser, await sceneLink(page, '開場'));
  await expect(still.page.locator('.count')).toHaveText('10:00');
  expect(await running(still.page)).toBe(0);
  await still.page.clock.runFor(2000);
  await expect(still.page.locator('.count')).toHaveText('09:58');
  await still.ctx.close();
});

test('OBS 場景群組：五個場景；接上聊天視窗與通話立繪', async ({ page }) => {
  await open(page);
  await tab(page, '接上').click();
  const room = page.getByRole('textbox', { name: '房間網址' });
  await room.fill('隨便寫');
  await expect(page.getByText('看不出房間網址')).toBeVisible();
  await room.fill('https://ccfolia.com/rooms/Test_Room1');
  /* 只有網址沒有 CSS：提醒，不擋 */
  await expect(page.getByText('還沒貼 CSS')).toBeVisible();
  await page.getByRole('textbox', { name: '聊天視窗產生器的 CSS' }).fill('.a{color:red}');
  await expect(page.getByText('還沒貼 CSS')).toHaveCount(0);
  await expect(page.getByText('房間網址不會放進畫面的網址，但下載的')).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Streamkit 的語音網址' })
    .fill('https://streamkit.discord.com/overlay/voice/123/456?icon=true');
  await expect(page.getByText('會加進場景群組。')).toHaveCount(2);
  const size = await page
    .getByText(/^跑團中：來源大小/)
    .first()
    .innerText();
  const [, w, h] = /寬 (\d+) × 高 (\d+)/.exec(size) ?? [];

  const file = await exported(page, FORMAT.collection);
  expect(file.name).toBe('鹽霧旅社_OBS場景群組.json');
  const text = strFromU8(file.bytes);
  const json = JSON.parse(text);
  expect(json.scene_order.map((s: { name: string }) => s.name)).toEqual([
    '開場',
    '休息',
    '結尾',
    '跑團中',
    '雜談',
  ]);
  const byName = new Map<string, { settings: Record<string, unknown> }>(
    json.sources.map((s: { name: string }) => [s.name, s]),
  );
  expect(byName.get('CCFOLIA 聊天視窗（跑團中）')?.settings).toMatchObject({
    url: 'https://ccfolia.com/rooms/Test_Room1/chat',
    css: '.a{color:red}',
    width: Number(w),
    height: Number(h),
  });
  expect(byName.get('開場・畫面')?.settings.url).toBe(await sceneLink(page, '開場'));
  /* 房間網址只在那兩個聊天來源 */
  expect(text.split('Test_Room1')).toHaveLength(3);
});

test('離線包：擋掉所有網路照樣開、倒數照跑；資料夾', async ({ page, browser }) => {
  await open(page);
  const file = await exported(page, FORMAT.offline);
  expect(file.name).toBe('鹽霧旅社_直播畫面包.zip');
  const files = unzipSync(file.bytes);
  expect(Object.keys(files).sort()).toEqual([
    '1-opening.html',
    '2-break.html',
    '3-ending.html',
    '4-play.html',
    '5-talk.html',
    'obs-scenes.json',
    '說明.txt',
  ]);
  const local = (zip: Record<string, Uint8Array>) =>
    JSON.parse(strFromU8(zip['obs-scenes.json']))
      .sources.filter((s: { id: string }) => s.id === 'browser_source')
      .map((s: { settings: { local_file: string } }) => s.settings.local_file);
  expect(local(files)[0]).toBe('./1-opening.html');
  /* 字型載不到（測試擋掉）時寫在說明裡 */
  expect(strFromU8(files['說明.txt'])).toContain('有字型載不到');

  const dir = mkdtempSync(path.join(tmpdir(), 'stream-pack-'));
  for (const [name, data] of Object.entries(files)) writeFileSync(path.join(dir, name), data);
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    timezoneId: 'Asia/Taipei',
  });
  await ctx.route('**/*', (r) =>
    r.request().url().startsWith('file://') ? r.continue() : r.abort(),
  );
  const off = await ctx.newPage();
  const errors: string[] = [];
  off.on('pageerror', (e) => errors.push(e.message));
  await off.clock.install({ time: NOW });
  await off.goto(`file://${dir}/1-opening.html`);
  await expect(off.locator('.count')).toHaveText('10:00');
  await off.clock.runFor(5000);
  await expect(off.locator('.count')).toHaveText('09:55');
  await expect(off.locator('.title')).toHaveText('即將開始');
  await off.goto(`file://${dir}/4-play.html`);
  await expect(off.locator('.clock b')).toHaveText('21:05');
  await expect(off.locator('.cam')).toHaveCount(5);
  expect(errors).toEqual([]);
  await ctx.close();

  /* 資料夾：看不懂時說明、匯出說原因；完整的路徑寫進 JSON */
  const folder = page.getByRole('textbox', { name: '解壓縮到哪個資料夾（選填）' });
  await folder.fill('畫面包');
  await expect(page.getByText('寫完整的路徑，例如')).toBeVisible();
  await folder.fill('"D:\\直播\\包"');
  const placed = unzipSync((await exported(page, FORMAT.offline)).bytes);
  expect(local(placed)[4]).toBe('D:/直播/包/5-talk.html');
  expect(strFromU8(placed['說明.txt'])).toContain('解壓縮到「D:/直播/包」');
});

test('離線包：macOS、Linux 沒填資料夾時提醒（不擋），Windows 不提醒', async ({ browser }) => {
  for (const [platform, system] of [
    ['MacIntel', 'macOS'],
    ['Linux x86_64', 'Linux'],
    ['Win32', null],
  ] as const) {
    const ctx = await browser.newContext();
    await ctx.addInitScript((value) => {
      Object.defineProperty(navigator, 'platform', { get: () => value });
      Object.defineProperty(navigator, 'userAgentData', { get: () => undefined });
    }, platform);
    const page = await ctx.newPage();
    await open(page);
    await exportPanel(page).getByRole('radio', { name: FORMAT.offline }).click();
    const note = exportPanel(page).getByText(/這台電腦是 .+，資料夾還空著/);
    const folder = page.getByRole('textbox', { name: '解壓縮到哪個資料夾（選填）' });
    if (system) {
      await expect(note).toContainText(system);
      const files = unzipSync((await exported(page, FORMAT.offline)).bytes);
      expect(strFromU8(files['說明.txt'])).toContain('macOS、Linux 會跳出「檔案遺失」視窗');
      await folder.fill('/Users/kp/直播/包');
      await expect(note).toHaveCount(0);
    } else {
      await expect(folder).toBeVisible();
      await expect(note).toHaveCount(0);
    }
    await ctx.close();
  }
});

test('離線包：用到的字型嵌進檔案', async ({ page }) => {
  await open(page);
  const woff2 = readFileSync('src/core/fonts/files/cubic-11/Cubic_11.woff2').subarray(0, 4000);
  const asked: string[] = [];
  await page.unroute(/fonts\.(googleapis|gstatic)\.com/);
  await page.route(/fonts\.googleapis\.com/, (route) => {
    const u = new URL(route.request().url());
    if (u.searchParams.has('text'))
      asked.push(`${u.searchParams.get('family')}|${u.searchParams.get('text')}`);
    return route.fulfill({
      contentType: 'text/css',
      headers: { 'access-control-allow-origin': '*' },
      body: u.searchParams.has('text')
        ? "@font-face{font-family:'X';src:url(https://fonts.gstatic.com/x.woff2) format('woff2')}"
        : '',
    });
  });
  await page.route(/fonts\.gstatic\.com/, (route) =>
    route.fulfill({
      contentType: 'font/woff2',
      headers: { 'access-control-allow-origin': '*' },
      body: woff2,
    }),
  );
  const files = unzipSync((await exported(page, FORMAT.offline)).bytes);
  const html = strFromU8(files['1-opening.html']);
  expect(html).toContain('@font-face{font-family:"Cormorant Garamond"');
  expect(html).toContain('src:url(data:font/woff2;base64,');
  expect(html).not.toContain('fonts.googleapis.com');
  expect(strFromU8(files['說明.txt'])).toContain('已經嵌在 HTML 裡');
  /* 只有英數的字型不去要中文字；中文字型要到劇本名的字；都放了空白（行高才和線上的一樣） */
  const latin = asked.find((a) => a.startsWith('Cormorant')) ?? '';
  expect(latin).not.toMatch(/[\u4e00-\u9fff]/);
  expect(asked.some((a) => a.startsWith('Noto Serif TC') && a.includes('燈'))).toBe(true);
  expect(asked.every((a) => a.split('|')[1].includes(' '))).toBe(true);
});

test('PNG：1920 × 1080，和畫面頁一致；透明的場景是透明的', async ({ page, browser }) => {
  await page.clock.setFixedTime(NOW);
  await open(page);
  await page.getByRole('radio', { name: '開始', exact: true }).click();
  const one = await exported(page, FORMAT.png);
  expect(one.name).toBe('鹽霧旅社_開場.png');
  expect(readIhdr(parseChunks(one.bytes))).toMatchObject({ width: 1920, height: 1080 });
  const play = await exported(page, FORMAT.pngs, 3);
  expect(play.name).toBe('鹽霧旅社_跑團中.png');
  expect((await pixelAt(page, play.bytes, 700, 500))[3]).toBe(0);
  for (const [scene, png] of [
    ['開場', one.bytes],
    ['跑團中', play.bytes],
  ] as const) {
    const { ctx, page: obs } = await obsPage(browser, await sceneLink(page, scene));
    await expect(obs.locator('.tks')).toBeVisible();
    const live = await obs.screenshot({ omitBackground: true, animations: 'disabled' });
    expect(await diffRatio(page, png, live), scene).toBeLessThan(0.004);
    await ctx.close();
  }
});

test('自己的圖：網址與場景群組停用、改用離線包；專案檔帶著圖', async ({ page }) => {
  await open(page);
  const choose = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '第 1 個人的頭像' }).click();
  await (await choose).setFiles(await solidPng('face.png', 40, 40, [200, 30, 30]));
  await expect(stage(page).locator('.who img.face')).toHaveCount(1);
  await expect(exportPanel(page).getByRole('radio', { name: FORMAT.collection })).toBeDisabled();
  await expect(exportPanel(page)).toContainText('用了自己的圖，網址裝不下');
  await page.getByRole('button', { name: '瀏覽器來源的網址' }).click();
  await expect(page.getByText('用了自己的圖，網址裝不下；請用「離線包」。').last()).toBeVisible();
  await expect(page.getByTestId('scene-urls')).toHaveCount(0);

  await tab(page, '風格').click();
  await page.getByRole('button', { name: '自己的背景圖' }).click();
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await solidPng('bg.png', 64, 36, [20, 60, 200]));
  await seeScene(page, '開場');
  await expect(stage(page).locator('img.photo')).toHaveCount(1);
  await page.getByRole('switch', { name: '鏡頭框裡放頭像' }).click();
  await seeScene(page, '跑團中');
  await expect(stage(page).locator('.cam img.shot')).toHaveCount(1);

  const files = unzipSync((await exported(page, FORMAT.offline)).bytes);
  expect(strFromU8(files['1-opening.html']).match(/data:image\/png;base64/g)).toHaveLength(2);
  expect(strFromU8(files['4-play.html']).match(/data:image\/png;base64/g)).toHaveLength(1);

  /* 專案檔：存成 ZIP、重設、再打開 */
  const [dl] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Control+s')]);
  expect(dl.suggestedFilename()).toMatch(/^直播畫面包_\d{8}\.zip$/);
  const saved = (await dl.path()) as string;
  await page.getByRole('button', { name: /^專案/ }).click();
  await page.getByRole('menuitem', { name: /重來|重設/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '全部重來' }).click();
  await expect(stage(page).locator('.cam img.shot')).toHaveCount(0);
  await page.getByRole('button', { name: /^專案/ }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: /開啟/ }).click();
  await (await chooser).setFiles({
    name: 'p.zip',
    mimeType: 'application/zip',
    buffer: readFileSync(saved),
  });
  const confirm = page.getByRole('alertdialog').getByRole('button', { name: /開啟|取代/ });
  await confirm.click();
  await expect(stage(page).locator('.cam img.shot')).toHaveCount(1);
});

for (const width of [390, 360, 320])
  test(`${width} 寬：沒有橫向捲動，控制項都在畫面裡`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    await page.getByRole('button', { name: '瀏覽器來源的網址' }).click();
    for (const name of ['內容', '場景', '風格', '接上']) {
      await tab(page, name).click();
      if (name === '場景')
        for (const s of ['休息', '雜談'])
          await page.getByRole('button', { name: new RegExp(`^${s}`) }).click();
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = [...document.querySelectorAll('main button, main input, main textarea, main a')]
          .filter((e) => (e as HTMLElement).checkVisibility() && !e.closest('[data-scene-view]'))
          .map((e) => ({ e, b: e.getBoundingClientRect() }))
          .filter(({ b }) => b.width > 0 && (b.left < -0.5 || b.right > vw + 0.5))
          .map(({ e }) => e.getAttribute('aria-label') ?? e.textContent);
        return { out, scroll: document.documentElement.scrollWidth, vw };
      });
      expect(r.out, name).toEqual([]);
      expect(r.scroll, name).toBeLessThanOrEqual(r.vw);
    }
  });

test('鍵盤：Tab 走得到主要的控制項，方向鍵換場景與樣子', async ({ page }) => {
  await open(page);
  const scenes = page.getByRole('radiogroup', { name: '看哪個場景' });
  await scenes.getByRole('radio', { name: '開場' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(scenes.getByRole('radio', { name: '休息' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(stage(page)).toHaveAttribute('data-scene', 'break');
  await tab(page, '風格').click();
  await page.getByRole('radio', { name: '深海' }).focus();
  /* Radix 的單選在移過去的焦點事件時看方向鍵是不是還按著，按一下要有一點長度（和真的按鍵一樣） */
  await page.keyboard.press('ArrowRight', { delay: 120 });
  await expect(stage(page)).toHaveAttribute('data-look', 'terminal');
});

test('視覺：1280、390', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await open(page);
  await page.getByRole('radio', { name: '開始', exact: true }).click();
  await seeScene(page, '跑團中');
  await expect(stage(page).locator('.clock b')).toHaveText('21:05');
  await expect(stage(page)).toHaveAttribute('data-settled', '');
  await closeToasts(page);
  await expect(page).toHaveScreenshot('stream-pack-1280.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await seeScene(page, '開場');
  await expect(stage(page).locator('.count')).toHaveText('10:00');
  await expect(stage(page)).toHaveAttribute('data-settled', '');
  await expect(page).toHaveScreenshot('stream-pack-390.png');
});

test('視覺：給 OBS 的畫面（古書的跑團中、調查檔案的開場）', async ({ page, browser }) => {
  await open(page);
  await useExample(page, /三面骰/);
  const play = await sceneLink(page, '跑團中');
  await useExample(page, /週三/);
  const opening = await sceneLink(page, '開場');
  for (const [name, url] of [
    ['play', play],
    ['opening', opening],
  ]) {
    const { ctx, page: obs } = await obsPage(browser, url);
    await obs.setViewportSize({ width: 960, height: 540 });
    await expect(obs.locator('.tks')).toBeVisible();
    await expect(obs).toHaveScreenshot(`stream-pack-scene-${name}.png`);
    await ctx.close();
  }
});
