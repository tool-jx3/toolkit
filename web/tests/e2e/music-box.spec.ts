/** 音樂盒：打洞紙帶、播放、鍵盤與錄音、曲子、匯出、玩家的網頁、分享連結、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { parseWav } from '../../src/core/audio/pcm';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

/** 工具頁給測試用的把手 */
interface Hook {
  now(): {
    title: string;
    bpm: number;
    bar: number;
    beats: number;
    comb: string;
    end: string;
    notes: { t: number; p: number }[];
    sound: { broken: number[] };
  };
  edit(fn: (d: Record<string, unknown>) => void): void;
  live: { playing: boolean; time(): number; seek(s: number): void };
}
const doc = (page: Page) =>
  page.evaluate(() => (window as unknown as { __musicBox: Hook }).__musicBox.now());
const set = (page: Page, v: Record<string, unknown>) =>
  page.evaluate(
    (v) =>
      (window as unknown as { __musicBox: Hook }).__musicBox.edit((d) => {
        Object.assign(d, v);
      }),
    v,
  );
const time = (page: Page) =>
  page.evaluate(() => (window as unknown as { __musicBox: Hook }).__musicBox.live.time());
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** 匯出區：按匯出，等結果出來再按下載 */
async function exported(page: Page, name: string, file: RegExp) {
  await button(page, `匯出 ${name}`).last().click();
  const get = page.getByTestId('export-result').last().getByRole('link', { name: '下載' });
  await expect(get).toHaveAttribute('download', file, { timeout: 150_000 });
  return download(page, () => get.click());
}
const strip = (page: Page) => page.getByTestId('strip');
const holes = (page: Page, n: number) => expect(strip(page)).toHaveAttribute('data-notes', `${n}`);
const shown = (page: Page) =>
  expect(page.getByTestId('box')).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
const look = (page: Page): Promise<string> =>
  page.getByTestId('box').evaluate((e) => (e as HTMLCanvasElement).toDataURL('image/jpeg', 0.4));
/** 四拍的小曲子：C4、E4、G4、C5 */
const SMALL = {
  title: '小曲子',
  bpm: 120,
  bar: 4,
  beats: 4,
  notes: [60, 64, 67, 72].map((p, i) => ({ t: i * 12, p })),
  end: 'stop',
  laps: 1,
  wind: false,
};
const quiet = {
  kind: 'modern',
  room: 'none',
  reverb: 0,
  ring: 100,
  vibrato: 0,
  gears: 0,
  volume: 80,
  broken: [],
};
/** 紙帶上「第幾拍、哪個音」在畫面的哪裡（48 音，一拍 48 px）；先捲到看得到 */
const cell = (page: Page, beat: number, p: number) =>
  strip(page).evaluate(
    (e, [beat, p]) => {
      const y = 22 + (100 - p! + 0.5) * 13;
      e.scrollIntoView({ block: 'nearest' });
      e.scrollTop = y - e.clientHeight / 2;
      e.scrollLeft = 0;
      const b = e.getBoundingClientRect();
      return {
        x: b.left + e.clientLeft + 46 + 14 + beat! * 48,
        y: b.top + e.clientTop + y - e.scrollTop,
      };
    },
    [beat, p],
  );
/** 不捲動，只算位置 */
const seen = (page: Page, beat: number, p: number) =>
  strip(page).evaluate(
    (e, [beat, p]) => {
      const b = e.getBoundingClientRect();
      return {
        x: b.left + e.clientLeft + 46 + 14 + beat! * 48 - e.scrollLeft,
        y: b.top + e.clientTop + 22 + (100 - p! + 0.5) * 13 - e.scrollTop,
      };
    },
    [beat, p],
  );

test('打洞紙帶：打洞、補起來、拖曳、圈選、複製、刪掉、復原', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await set(page, SMALL);
  await holes(page, 4);
  let a = await cell(page, 1.5, 69);
  await page.mouse.click(a.x, a.y);
  await holes(page, 5);
  expect((await doc(page)).notes).toContainEqual({ t: 18, p: 69 });
  /* 再按一次補起來 */
  await page.mouse.click(a.x, a.y);
  await holes(page, 4);
  await nextStep(page);
  /* 拖曳：C4 搬到第 2 拍半的 D4 */
  a = await cell(page, 0, 60);
  const b = await seen(page, 1.5, 62);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  await holes(page, 4);
  expect((await doc(page)).notes).toContainEqual({ t: 18, p: 62 });
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(async () => (await doc(page)).notes).toContainEqual({ t: 0, p: 60 });
  /* 圈選前兩個，複製到下一小節 */
  await radio(page, '圈選');
  const c = await cell(page, -0.2, 66);
  const e = await seen(page, 1.4, 58);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(e.x, e.y, { steps: 6 });
  await page.mouse.up();
  await expect(button(page, '刪掉 2 個洞')).toBeVisible();
  await button(page, '複製到後面').click();
  await holes(page, 6);
  const now = await doc(page);
  expect(now.beats).toBe(8);
  expect(now.notes).toContainEqual({ t: 48, p: 60 });
  expect(now.notes).toContainEqual({ t: 60, p: 64 });
  await button(page, '刪掉 2 個洞').click();
  await holes(page, 4);
  expect(errors).toEqual([]);
});

test('紙帶用鍵盤操作；30 音的音梳把沒有的音搬走', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await set(page, { ...SMALL, notes: [] });
  await holes(page, 0);
  await strip(page).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await holes(page, 1);
  expect((await doc(page)).notes).toEqual([{ t: 6, p: 73 }]);
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Enter');
  expect((await doc(page)).notes).toContainEqual({ t: 6, p: 61 });
  await page.keyboard.press('Delete');
  await holes(page, 1);
  await set(page, SMALL);
  await tab(page, '聲音');
  await radio(page, '15 音');
  const before = await doc(page);
  await expect(page.getByTestId('fit-notes')).toBeVisible();
  await page.getByTestId('fit-notes').click();
  await expect(page.getByTestId('fit-notes')).toBeHidden();
  const after = await doc(page);
  expect(after.comb).toBe('n15');
  expect(after.notes).not.toEqual(before.notes);
  expect(after.notes.length).toBe(4);
  expect(errors).toEqual([]);
});

test('播放、暫停、從頭、播完停住；畫面跟著動 @serial', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await shown(page);
  await set(page, { ...SMALL, end: 'stop' });
  const still = await look(page);
  await button(page, '播放').click();
  await expect.poll(() => time(page), { timeout: 15_000 }).toBeGreaterThan(0.8);
  await button(page, '暫停').click();
  const at = await time(page);
  await page.waitForTimeout(300);
  expect(await time(page)).toBe(at);
  expect(await look(page)).not.toBe(still);
  await button(page, '播放').click();
  await expect(button(page, '播放')).toBeVisible({ timeout: 30_000 });
  expect(await time(page)).toBeGreaterThan(2);
  await button(page, '回到開頭').click();
  expect(await time(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('彈彈看：螢幕上的鍵、電腦鍵盤、錄音打進紙帶 @serial', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await set(page, { ...SMALL, notes: [], bpm: 160 });
  await radio(page, '彈彈看');
  await page.getByTestId('record').click();
  await expect(page.getByTestId('record')).toHaveText('停止錄音', { timeout: 15_000 });
  await page.waitForTimeout(400);
  await page.keyboard.press('z');
  await page.waitForTimeout(500);
  await page.keyboard.press('c');
  await page.waitForTimeout(500);
  await button(page, 'C5').first().click();
  await page.getByTestId('record').click();
  await expect(page.getByText('錄到 3 個音，已經打在紙帶上').first()).toBeVisible();
  const { notes } = await doc(page);
  expect(notes.map((n) => n.p)).toEqual([60, 64, 72]);
  expect(notes[0]!.t).toBeLessThan(notes[1]!.t);
  expect(notes[1]!.t).toBeLessThan(notes[2]!.t);
  /* 打字時不會彈 */
  await tab(page, '曲子');
  await page.getByRole('textbox', { name: '曲名' }).fill('zxc');
  expect((await doc(page)).title).toBe('zxc');
  expect(errors).toEqual([]);
});

test('曲子：現成的、隨機作曲、簡譜、倒過來', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await tab(page, '曲子');
  await button(page, '小星星').click();
  expect((await doc(page)).title).toBe('小星星');
  const star = (await doc(page)).notes;
  expect(star.length).toBeGreaterThan(40);
  await button(page, '詭異').click();
  const first = await doc(page);
  expect(first.notes).not.toEqual(star);
  await button(page, '詭異').click();
  expect((await doc(page)).notes).not.toEqual(first.notes);
  await page.getByRole('button', { name: '貼簡譜' }).click();
  await page.getByRole('textbox', { name: '簡譜' }).fill("1 2 3 - | 5_ 6_ 1' 0 -");
  await page.getByRole('combobox', { name: '自動配伴奏' }).click();
  await page.getByRole('option', { name: '不要' }).click();
  await page.getByTestId('numbers-go').click();
  const made = (await doc(page)).notes;
  expect(made.map((n) => n.p % 12)).toEqual([0, 2, 4, 7, 9, 0]);
  await button(page, '前後倒過來').click();
  expect((await doc(page)).notes.map((n) => n.p)).toEqual(made.map((n) => n.p).reverse());
  expect(errors).toEqual([]);
});

test('MIDI：存出去、放回來，音一樣', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await tab(page, '曲子');
  await button(page, '小星星').click();
  const before = await doc(page);
  await tab(page, '匯出');
  const midi = await download(page, () => page.getByTestId('midi').click());
  expect(midi.suggestedFilename()).toBe('小星星.mid');
  const bytes = await bytesOf(midi);
  await tab(page, '曲子');
  await button(page, '全部補起來').click();
  await holes(page, 0);
  await page.getByRole('button', { name: '放 MIDI 檔' }).click();
  await page
    .locator('input[type=file][accept*=".mid"]')
    .setInputFiles({ name: '小星星.mid', mimeType: 'audio/midi', buffer: bytes });
  await holes(page, before.notes.length);
  const after = await doc(page);
  expect(after.notes).toEqual(before.notes);
  expect(after.bpm).toBe(before.bpm);
  expect(errors).toEqual([]);
});

test('聲音：四種音色、房間、斷齒都不一樣，不會破音 @serial', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await set(page, { ...SMALL });
  await tab(page, '匯出');
  const get = async () => {
    await radio(page, 'WAV');
    return parseWav(
      new Uint8Array(await bytesOf(await download(page, () => page.getByTestId('audio').click()))),
    )!;
  };
  const energy = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
  const seen: string[] = [];
  const check = async () => {
    const pcm = await get();
    const c = pcm.channels[0]!;
    const peak = c.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    expect(peak).toBeGreaterThan(0.3);
    expect(peak).toBeLessThan(0.95);
    expect(energy(c)).toBeGreaterThan(0.01);
    seen.push(energy(c).toFixed(6));
    return pcm;
  };
  const pcm = await check();
  expect(pcm.channels).toHaveLength(2);
  expect(pcm.channels[0]!.length / pcm.sampleRate).toBeGreaterThan(3);
  for (const kind of ['舊的', '古董', '倒著轉']) {
    await tab(page, '聲音');
    await radio(page, kind);
    await tab(page, '匯出');
    await check();
  }
  await tab(page, '聲音');
  await radio(page, '新的');
  await radio(page, '大廳');
  await tab(page, '匯出');
  await check();
  expect(new Set(seen).size).toBe(5);
  /* 弄斷兩根齒：少了兩個音，聲音變小 */
  await tab(page, '聲音');
  await radio(page, '沒有');
  await tab(page, '匯出');
  const whole = energy((await get()).channels[0]!.slice(22050));
  await tab(page, '聲音');
  await page.getByRole('button', { name: '斷掉的齒' }).click();
  for (const n of ['C4', 'E4', 'G4']) await button(page, n).first().click();
  expect((await doc(page)).sound.broken).toEqual([60, 64, 67]);
  await tab(page, '匯出');
  const cut = await get();
  /* 三根斷了：頭一秒半只剩喀聲，C5 還在 */
  const part = (x: Float32Array, a: number, b: number) =>
    energy(x.slice(a * cut.sampleRate, b * cut.sampleRate));
  expect(part(cut.channels[0]!, 0.6, 1.9)).toBeLessThan(part(cut.channels[0]!, 2.05, 2.6) * 0.5);
  expect(whole).toBeGreaterThan(0);
  /* 音高：只彈一個 A4，440 Hz 比旁邊半音都強 */
  await set(page, { notes: [{ t: 0, p: 69 }], sound: { ...quiet, kind: 'modern' } });
  const one = await get();
  const power = (hz: number) => {
    const x = one.channels[0]!;
    let [re, im] = [0, 0];
    for (let i = 0; i < one.sampleRate; i++) {
      const v = x[i + Math.round(one.sampleRate * 0.6)]!;
      re += v * Math.cos((2 * Math.PI * hz * i) / one.sampleRate);
      im += v * Math.sin((2 * Math.PI * hz * i) / one.sampleRate);
    }
    return Math.hypot(re, im);
  };
  for (const other of [220, 415.3, 466.2, 880])
    expect(power(440)).toBeGreaterThan(power(other) * 2);
  expect(errors).toEqual([]);
});

test('外觀：盒子、小人偶、背景、流星、放自己的圖', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await shown(page);
  await tab(page, '外觀');
  const changes = async (act: () => Promise<unknown>) => {
    const before = await look(page);
    await act();
    await expect.poll(() => look(page), { timeout: 15_000 }).not.toBe(before);
  };
  for (const n of ['心形', '白漆', '銀', '手搖把', '兔子', '森林'])
    await changes(() => radio(page, n));
  await changes(() => page.getByRole('textbox', { name: '刻的字' }).fill('給你'));
  /* 蓋子放自己的圖 */
  await radio(page, '自己的圖');
  const picture = await page.evaluate(() => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [300, 200];
    const g = c.getContext('2d')!;
    g.fillStyle = '#20c040';
    g.fillRect(0, 0, 300, 200);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await changes(() =>
    page
      .locator('input[type=file][accept*="image"]')
      .first()
      .setInputFiles({
        name: '圖.png',
        mimeType: 'image/png',
        buffer: Buffer.from(picture, 'base64'),
      }),
  );
  expect(errors).toEqual([]);
});

test('鏡頭與音符：拖曳、縮放、比例、點齒會響、五種樣子', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await shown(page);
  const canvas = page.getByTestId('box');
  const view = async () => {
    const d = (await doc(page)) as unknown as { yaw: number; pitch: number; zoom: number };
    return [d.yaw, d.pitch, d.zoom];
  };
  const first = await view();
  const b = (await canvas.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 90, b.y + b.height / 2 + 30, { steps: 5 });
  await page.mouse.up();
  const moved = await view();
  expect(moved[0]).toBeLessThan(first[0]!);
  expect(moved[1]).toBeGreaterThan(first[1]!);
  await button(page, '拉近').click();
  expect((await view())[2]).toBeGreaterThan(first[2]!);
  await button(page, '鏡頭回到原位').click();
  expect(await view()).toEqual([24, 27, 100]);
  /* 沿著音梳點過去，總有一根會響 */
  const before = await look(page);
  const c = (await canvas.boundingBox())!;
  for (let i = 0; i < 5; i++)
    await page.mouse.click(c.x + c.width * (0.36 + i * 0.03), c.y + c.height * (0.6 + i * 0.012));
  await expect.poll(() => look(page)).not.toBe(before);
  await tab(page, '外觀');
  await page.getByRole('button', { name: '1:1' }).click();
  await expect
    .poll(async () => {
      const r = (await canvas.boundingBox())!;
      return Math.round((r.width / r.height) * 10);
    })
    .toBe(10);
  /* 五種音符的樣子：同一刻的畫面都不同 */
  await set(page, { ...SMALL, aspect: '16:9' });
  await page.evaluate(() => (window as unknown as { __musicBox: Hook }).__musicBox.live.seek(1.9));
  const looks = new Set<string>();
  for (const star of ['meteor', 'note', 'firefly', 'petal', 'none']) {
    await set(page, { star });
    await page.waitForTimeout(400);
    looks.add(await look(page));
  }
  expect(looks.size).toBe(5);
  expect(errors).toEqual([]);
});

test('範本：八個都打得開，紙帶上有洞', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await shown(page);
  const titles = new Set<string>();
  const cards = page.getByRole('list', { name: '範本' }).getByRole('button');
  expect(await cards.count()).toBe(8);
  for (let i = 0; i < 8; i++) {
    await cards.nth(i).click();
    const d = await doc(page);
    expect(d.notes.length).toBeGreaterThan(20);
    titles.add(JSON.stringify([d.title, d.comb, d.notes.length]));
  }
  expect(titles.size).toBeGreaterThan(6);
  expect(errors).toEqual([]);
});

test('匯出圖片、循環動圖、紙帶、打洞用的 PDF @serial', async ({ page }) => {
  const errors = await openTool(page, 'music-box');
  await shown(page);
  await set(page, SMALL);
  await tab(page, '匯出');
  const png = await exported(page, 'PNG', /^小曲子\.png$/);
  expect(png.suggestedFilename()).toBe('小曲子.png');
  const head = await bytesOf(png);
  expect([head.readUInt32BE(16), head.readUInt32BE(20)]).toEqual([1280, 720]);
  await radio(page, 'GIF');
  await page.getByRole('combobox', { name: 'FPS' }).first().click();
  await page.getByRole('option', { name: /^10/ }).click();
  await page.getByRole('combobox', { name: '尺寸' }).first().click();
  await page.getByRole('option', { name: /^50%/ }).click();
  const gif = await bytesOf(await exported(page, 'GIF', /\.gif$/));
  expect(gif.subarray(0, 6).toString()).toBe('GIF89a');
  expect(gif.readUInt16LE(6)).toBe(640);
  await page.getByRole('button', { name: '當道具的紙帶' }).click();
  const tape = await exported(page, 'PNG', /紙帶/);
  expect(tape.suggestedFilename()).toBe('小曲子-紙帶.png');
  expect((await bytesOf(tape)).length).toBeGreaterThan(5_000);
  await set(page, { comb: 'n30' });
  await page.getByRole('button', { name: '真的拿去打洞的紙帶' }).click();
  await expect(page.getByText(/紙帶寬 70 公釐/)).toBeVisible();
  const pdf = await bytesOf(await download(page, () => page.getByTestId('strip-pdf').click()));
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  expect(errors).toEqual([]);
});

test('匯出 MP4：有畫面也有聲音 @serial', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await openTool(page, 'music-box');
  await shown(page);
  await set(page, SMALL);
  await tab(page, '匯出');
  await page.getByRole('combobox', { name: '尺寸' }).last().click();
  await page.getByRole('option', { name: /^50%/ }).click();
  const bytes = await bytesOf(await exported(page, 'MP4', /\.(mp4|mov)$/));
  const got = await page.evaluate(async (b64) => {
    const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const v = document.createElement('video');
    v.src = URL.createObjectURL(new Blob([raw], { type: 'video/mp4' }));
    await new Promise((ok, no) => {
      v.onloadedmetadata = ok;
      v.onerror = no;
    });
    const a = await new AudioContext().decodeAudioData(raw.buffer);
    return {
      size: [v.videoWidth, v.videoHeight],
      seconds: v.duration,
      peak: a.getChannelData(0).reduce((m, x) => Math.max(m, Math.abs(x)), 0),
    };
  }, bytes.toString('base64'));
  expect(got.size).toEqual([640, 360]);
  expect(got.seconds).toBeGreaterThan(3);
  expect(got.peak).toBeGreaterThan(0.1);
  expect(errors).toEqual([]);
});

/** 下載玩家的 HTML，開成獨立的網頁 */
async function openPlayer(page: Page) {
  await tab(page, '匯出');
  await page.getByTestId('player-html').click();
  const save = page.getByTestId('player-html-dialog').getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled({ timeout: 90_000 });
  const html = await readFile(await (await download(page, () => save.click())).path(), 'utf8');
  await page.route('**/player.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html');
  return html;
}

test('玩家的 HTML：自己轉把手，轉完出現那段字，可以再來一次 @serial', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await openTool(page, 'music-box');
  await set(page, {
    ...SMALL,
    play: { mode: 'crank', intro: '桌上有一個盒子', done: '盒子裡有鑰匙' },
  });
  const html = await openPlayer(page);
  expect(html).not.toMatch(/<(script|link)[^>]+(src|href)="http/);
  const root = page.locator('.mb');
  await expect(root).toHaveAttribute('data-state', 'cover');
  await expect(page.getByText('桌上有一個盒子')).toBeVisible();
  await page.getByRole('button', { name: '打開音樂盒' }).click();
  await expect(root).toHaveAttribute('data-state', 'play');
  const dial = page.locator('.mb-dial');
  await expect(dial).toBeFocused();
  await expect(root).toHaveAttribute('data-beat', '0.00');
  /* 用滑鼠轉圈 */
  const b = (await dial.boundingBox())!;
  const at = (turn: number) =>
    [
      b.x + b.width / 2 + Math.cos(turn * Math.PI * 2) * 38,
      b.y + b.height / 2 + Math.sin(turn * Math.PI * 2) * 38,
    ] as const;
  await page.mouse.move(...at(0));
  await page.mouse.down();
  for (let i = 1; i <= 16; i++) await page.mouse.move(...at(i / 16));
  await page.mouse.up();
  await expect.poll(async () => Number(await root.getAttribute('data-beat'))).toBeGreaterThan(1.5);
  /* 按住空白鍵轉到完 */
  await dial.focus();
  await page.keyboard.down(' ');
  await expect(root).toHaveAttribute('data-state', 'done', { timeout: 30_000 });
  await page.keyboard.up(' ');
  await expect(page.getByText('盒子裡有鑰匙')).toBeVisible();
  await page.getByRole('button', { name: '再聽一次' }).click();
  await expect(root).toHaveAttribute('data-state', /open|play/);
  expect(errors).toEqual([]);
});

test('玩家的 HTML：打開就播，自己播完 @serial', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await openTool(page, 'music-box');
  await set(page, { ...SMALL, play: { mode: 'auto', intro: '', done: '結束了' } });
  await openPlayer(page);
  await page.getByRole('button', { name: '打開音樂盒' }).click();
  const root = page.locator('.mb');
  await expect(root).toHaveAttribute('data-state', 'done', { timeout: 40_000 });
  await expect(page.getByText('結束了')).toBeVisible();
  await expect(page.locator('.mb-dial')).toBeHidden();
  expect(errors).toEqual([]);
});

test('分享連結：打開就是音樂盒，可以接著改 @serial', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await openTool(page, 'music-box');
  await set(page, { ...SMALL, title: '送你的歌' });
  await tab(page, '匯出');
  await page.getByTestId('share').click();
  const url = await page.getByTestId('share-dialog').getByRole('textbox').inputValue();
  await page.goto('about:blank');
  await page.goto(url);
  await expect(page.getByTestId('box-reader')).toBeVisible();
  await expect(page.locator('.mb')).toHaveAttribute('data-ready', 'true', { timeout: 90_000 });
  await expect(page.getByRole('heading', { name: '送你的歌' }).last()).toBeVisible();
  await page.getByTestId('make-own').click();
  await expect(page.getByTestId('strip')).toBeVisible();
  expect(errors).toEqual([]);
});

visualTests('music-box', shown);
