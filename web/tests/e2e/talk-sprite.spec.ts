/** 說話立繪：試用、放圖、畫上嘴巴、聲音檔做的動畫與影片、匯出的網頁接上（假的）OBS、視覺回歸 */
import { expect, type Page, test, type WebSocketRoute } from '@playwright/test';
import { encodeWav } from '../../src/core/audio/pcm';
import { encodePng } from '../../src/core/encode/png';
import { shaBase64 } from '../../src/tools/talk-sprite/core';
import { bytesOf, download, openPlayerHtml, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'talk-sprite';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const see = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: '預覽', exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
const player = (page: Page) => page.getByTestId('talk-play');
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** 一張純色的圖 */
async function flat(name: string, [r, g, b]: number[], w = 120, h = 160) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) data.set([r!, g!, b!, 255], i);
  return {
    name,
    mimeType: 'image/png',
    buffer: Buffer.from(await encodePng(data, w, h)),
  };
}
/** 畫布某一點的顏色（0～1 的位置） */
const colorAt = (page: Page, selector: string, x: number, y: number) =>
  page.locator(selector).evaluate(
    (c, [px, py]) => {
      const e = c as HTMLCanvasElement;
      return [
        ...e
          .getContext('2d')!
          .getImageData(Math.floor(e.width * px!), Math.floor(e.height * py!), 1, 1).data,
      ];
    },
    [x, y],
  );
const near = (c: number[], want: number[], gap = 26) =>
  want.every((v, i) => Math.abs(c[i]! - v) <= gap);

/** 一秒安靜、一秒有聲音 */
const voice = () => {
  const rate = 16000;
  const ch = new Float32Array(rate * 2);
  for (let i = rate; i < ch.length; i++) ch[i] = Math.sin((i / rate) * 220 * Math.PI * 2) * 0.4;
  return {
    name: '台詞.wav',
    mimeType: 'audio/wav',
    buffer: Buffer.from(encodeWav({ sampleRate: rate, channels: [ch] })),
  };
};

/** 假的 OBS：驗證密碼、每 50 毫秒送音量、把自訂事件轉給每一個連線 */
async function fakeObs(page: Page, password = '') {
  const o = { amp: 0, name: 'Mic/Aux', logins: 0, sockets: new Set<WebSocketRoute>() };
  await page.context().routeWebSocket('ws://127.0.0.1:4455', (ws) => {
    const send = (op: number, d: object) => ws.send(JSON.stringify({ op, d }));
    const auth = { salt: '鹽', challenge: 'abc' };
    let timer: NodeJS.Timeout | undefined;
    ws.onMessage((m) => {
      const { op, d } = JSON.parse(String(m));
      if (op === 1) {
        const want = shaBase64(shaBase64(password + auth.salt) + auth.challenge);
        if (password && d.authentication !== want) {
          void ws.close({ code: 4009, reason: 'auth' });
          return;
        }
        expect(d.eventSubscriptions & 65536).toBeTruthy();
        o.logins++;
        o.sockets.add(ws);
        send(2, { negotiatedRpcVersion: 1 });
        timer = setInterval(
          () =>
            send(5, {
              eventType: 'InputVolumeMeters',
              eventIntent: 65536,
              eventData: {
                inputs: [
                  { inputName: '桌面音訊', inputLevelsMul: [[0, 0, 0]] },
                  { inputName: o.name, inputLevelsMul: [[o.amp, o.amp, o.amp]] },
                ],
              },
            }),
          50,
        );
      } else if (op === 6 && d.requestType === 'BroadcastCustomEvent')
        for (const s of o.sockets)
          s.send(
            JSON.stringify({
              op: 5,
              d: { eventType: 'CustomEvent', eventIntent: 1, eventData: d.requestData.eventData },
            }),
          );
    });
    ws.onClose(() => {
      clearInterval(timer);
      o.sockets.delete(ws);
    });
    send(0, {
      obsWebSocketVersion: '5.5.0',
      rpcVersion: 1,
      ...(password ? { authentication: auth } : {}),
    });
  });
  return o;
}

test('試用：按住說話會張嘴、換表情、數字鍵', async ({ page }) => {
  const errors = await openTool(page, ID);
  /* 圖都換好之後才會停止重新掛上 */
  await expect(player(page)).toHaveAttribute('data-shown', 'yes');
  const push = btn(page, '按住說話');
  await push.hover();
  await page.mouse.down();
  await expect(player(page)).toHaveAttribute('data-talk', '說話中');
  await expect(player(page)).toHaveAttribute('data-mouth', '2');
  await page.mouse.up();
  await expect(player(page)).toHaveAttribute('data-mouth', '0');
  await player(page).getByRole('button', { name: /^開心/ }).click();
  await expect(player(page)).toHaveAttribute('data-face', '1');
  await page.keyboard.press('3');
  await expect(player(page)).toHaveAttribute('data-face', '2');
  expect(errors).toEqual([]);
});

test('放圖：照檔名分到表情，張嘴時換圖；圖大小不一樣會提醒', async ({ page }) => {
  await openTool(page, ID);
  await btn(page, '一次放好幾張').click();
  await page
    .locator('input[type=file][multiple]')
    .setInputFiles(
      await Promise.all([
        flat('微笑_閉嘴.png', [220, 40, 40]),
        flat('微笑_張嘴.png', [40, 90, 220]),
        flat('微笑_閉眼.png', [40, 160, 60]),
        flat('哭.png', [120, 60, 160]),
      ]),
    );
  await expect(page.getByText('放進 4 張圖').first()).toBeVisible();
  await expect(player(page).getByRole('button', { name: /^微笑/ })).toBeVisible();
  await expect(player(page).getByRole('button', { name: /^哭/ })).toBeVisible();
  await expect(player(page).getByRole('button', { name: /^平常/ })).toHaveCount(0);
  await tab(page, '畫面');
  await page.getByRole('spinbutton', { name: '沒說話時變暗' }).fill('0');
  const at = () => colorAt(page, '[data-testid=talk-play] canvas', 0.5, 0.6);
  await expect.poll(async () => near(await at(), [220, 40, 40])).toBe(true);
  await btn(page, '按住說話').hover();
  await page.mouse.down();
  await expect.poll(async () => near(await at(), [40, 90, 220])).toBe(true);
  await page.mouse.up();
  /* 閉眼的那張：等到眨眼 */
  await tab(page, '反應');
  await page.getByRole('spinbutton', { name: '每分鐘眨眼' }).fill('60');
  await page.keyboard.press('Tab');
  await expect
    .poll(async () => near(await at(), [40, 160, 60]), { intervals: [30], timeout: 15_000 })
    .toBe(true);
  await tab(page, '圖');
  await page
    .getByLabel('拖放或貼上「張嘴」')
    .locator('input[type=file]')
    .setInputFiles(await flat('大.png', [1, 2, 3], 300, 300));
  await expect(page.getByText('這個表情的圖大小不一樣')).toBeVisible();
});

test('只有一張圖：畫上嘴巴、拖位置、蓋掉原本的嘴', async ({ page }) => {
  await openTool(page, ID);
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await flat('臉.png', [250, 220, 200], 400, 400));
  await expect(page.getByText('臉.png（400 × 400）')).toBeVisible();
  await btn(page, '畫上嘴巴').click();
  await page.getByRole('switch', { name: '在圖上畫嘴巴' }).click();
  await see(page, '圖');
  await page.getByRole('radio', { name: '張嘴', exact: true }).click();
  const canvas = '[data-testid=talk-canvas]';
  await expect
    .poll(async () => near(await colorAt(page, canvas, 0.5, 0.4), [250, 220, 200]))
    .toBe(false);
  const handle = btn(page, '嘴巴').last();
  const b = (await handle.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 90, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => near(await colorAt(page, canvas, 0.5, 0.4), [250, 220, 200]))
    .toBe(true);
  await page.keyboard.press('Control+z');
  await expect
    .poll(async () => near(await colorAt(page, canvas, 0.5, 0.4), [250, 220, 200]))
    .toBe(false);
  /* 取膚色 */
  await page.getByRole('spinbutton', { name: '用膚色蓋掉原本的嘴' }).fill('150');
  await page.keyboard.press('Tab');
  await btn(page, '從嘴巴旁邊取膚色').click();
  await expect(page.getByRole('textbox', { name: /膚色/ })).toHaveValue(/#fadcc8/i);
});

test('匯出的網頁：OBS 裡接上音量、密碼、別的視窗換表情', async ({ page, context }) => {
  await openTool(page, ID);
  await tab(page, '匯出');
  await page.getByLabel('WebSocket 密碼').fill('祕密');
  const html = await openPlayerHtml(page, 'talk-html');
  expect(html).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  await context.route('http://talk.test/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: html }),
  );

  const obs = await context.newPage();
  const errors: string[] = [];
  obs.on('pageerror', (e) => errors.push(e.message));
  const fake = await fakeObs(obs, '祕密');
  await obs.addInitScript(() => {
    Object.assign(window, { obsstudio: {} });
  });
  await obs.goto('http://talk.test/');
  const root = obs.locator('.ts');
  await expect(root).toHaveAttribute('data-linked', 'yes');
  await expect(root).toHaveAttribute('data-input', 'Mic/Aux');
  await expect(obs.locator('.ts-panel')).toHaveCount(0);
  /* 背景透明 */
  expect(await colorAt(obs, 'canvas', 0.02, 0.02)).toEqual([0, 0, 0, 0]);
  await expect(root).toHaveAttribute('data-mouth', '0');
  fake.amp = 0.25;
  await expect(root).toHaveAttribute('data-mouth', '2');
  fake.amp = 0;
  await expect(root).toHaveAttribute('data-mouth', '0');

  /* 一般的瀏覽器：有操作列，換表情會傳過去 */
  const panel = await context.newPage();
  await panel.goto('http://talk.test/');
  await panel.getByRole('button', { name: 'OBS 的音量' }).click();
  await expect(panel.locator('.ts')).toHaveAttribute('data-linked', 'yes');
  await panel.getByRole('button', { name: /^生氣/ }).click();
  await expect(root).toHaveAttribute('data-face', '2');
  await panel.getByRole('button', { name: /只留角色/ }).click();
  await expect(panel.locator('.ts-panel')).toBeHidden();
  await panel.keyboard.press('Escape');
  await expect(panel.locator('.ts-panel')).toBeVisible();
  expect(fake.logins).toBe(2);
  expect(errors).toEqual([]);
});

test('接不上 OBS 時說明原因：密碼不對、沒有那個聲音', async ({ page }) => {
  const fake = await fakeObs(page, '對的');
  await openTool(page, ID);
  await btn(page, 'OBS 的音量').click();
  await expect(player(page).getByRole('status')).toHaveText('OBS 的 WebSocket 密碼不對。');
  await tab(page, '匯出');
  await page.getByLabel('WebSocket 密碼').fill('對的');
  await expect(player(page)).toHaveAttribute('data-linked', 'yes');
  expect(fake.logins).toBeGreaterThan(0);
  await page.getByLabel('聽哪一個聲音').fill('沒有');
  await expect(player(page).getByRole('status')).toContainText('現在有：桌面音訊、Mic/Aux');
  /* 密碼沒有存起來 */
  const kept = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(kept).not.toContain('對的');
});

test('聲音檔：動畫照著張嘴，存成透明的 WebP 與有聲音的影片', async ({ page }) => {
  await openTool(page, ID);
  await tab(page, '聲音');
  await page.locator('input[type=file]').first().setInputFiles(voice());
  await expect(page.getByText('台詞.wav（2.0 秒）')).toBeVisible();
  await expect(page.getByTestId('talk-motion')).toBeVisible();
  await expect(page.getByTestId('talk-below')).toContainText('照聲音檔做的動畫');
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'WebP', exact: true }).click();
  await btn(page, '匯出 WebP').first().click();
  const webp = await download(page, () => page.getByRole('link', { name: /下載/ }).first().click());
  const bytes = await bytesOf(webp);
  expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
  expect(bytes.includes(Buffer.from('ANMF'))).toBe(true);

  await btn(page, '有聲音的影片').click();
  await expect(page.getByText('照「台詞.wav」做 2.0 秒')).toBeVisible();
  await page.getByRole('radio', { name: '透明 WebM' }).click();
  await btn(page, '匯出 透明 WebM').click();
  const link = page
    .getByRole('link', { name: /下載.*\.webm|下載/ })
    .filter({ hasNotText: 'WebP' })
    .last();
  await expect(page.getByText(/\.webm/).first()).toBeVisible({ timeout: 60_000 });
  const movie = await download(page, () => link.click());
  const data = await bytesOf(movie);
  expect(data.subarray(0, 4).toString('hex')).toBe('1a45dfa3');
  expect(data.includes(Buffer.from('A_OPUS'))).toBe(true);
});

visualTests(ID, async (page) => {
  /* 試用的角色會呼吸：看停住的圖 */
  await see(page, '圖');
});
