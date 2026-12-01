/**
 * VTT 棋子產生器（token-maker）的測試資料：用 token-workshop（b922955，2026-11-30）的程式本身做「Keep editable」的樣本
 * （tests/fixtures/tw-b922955-*；規格 F96、D54～D56）。
 *
 * 原作只在 Playwright 的 Chromium 裡跑：照原作 build.mjs 的做法把 src/index.html、src/styles.css、src/js/*.js 組成一個 HTML
 * （這裡自己組字串，不執行原作的建置與程式），用 file:// 開（網址加 ?studio：所有控制都看得到的版面），
 * 除了 file:// 以外的連線一律擋掉。
 *
 * 執行（web/ 底下）：TW_UPSTREAM=<token-workshop 的 b922955（例如 git archive 解出來的資料夾）> \
 *   node tests/parity/token-maker/tw-b922955-samples.mjs [輸出資料夾，預設 tests/fixtures]
 * 之後 `npx biome check --write tests/fixtures/tw-b922955-samples.json`（只改排版）。
 *
 * 每個樣本：讀一張自己畫的角色圖（1600 × 2000，原作縮成 1280 × 1600 的工作圖）→ 自動（Auto 的第一個建議）→ 擺放 →
 * 匯出（Keep editable 開著）；記下存檔前原作的擺放、裁切範圍、cropSettings、畫布上幾個點對回原圖的位置（toImg），
 * 再用原作重新開啟那個檔（Open → Edit as project）記下原作讀回來的值，以及原作 rle8Dec 解出來的遮罩的雜湊。
 */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const UPSTREAM = process.env.TW_UPSTREAM;
if (!UPSTREAM) throw new Error('請用 TW_UPSTREAM 指定 token-workshop（b922955）的資料夾');
const outDir = path.resolve(
  process.argv[2] ?? fileURLToPath(new URL('../../fixtures', import.meta.url)),
);
mkdirSync(outDir, { recursive: true });

/** 原作的單一 HTML（同 build.mjs：樣式、依檔名排序串起來的程式、版本號換進 src/index.html） */
function assembleTw(root) {
  const js = readdirSync(path.join(root, 'src/js'))
    .filter((f) => f.endsWith('.js'))
    .sort();
  const script = js
    .map((f) => `/* ===== ${f} ===== */\n${readFileSync(path.join(root, 'src/js', f), 'utf8')}`)
    .join('\n');
  const css = readFileSync(path.join(root, 'src/styles.css'), 'utf8');
  const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const html = readFileSync(path.join(root, 'src/index.html'), 'utf8')
    .replace('/*__STYLES__*/', () => css)
    .replace('/*__SCRIPT__*/', () => script)
    .replaceAll('__VERSION__', version);
  const file = path.join(mkdtempSync(path.join(tmpdir(), 'tw-b922955-')), 'index.html');
  writeFileSync(file, html);
  return file;
}
const twHtml = assembleTw(UPSTREAM);

const browser = await chromium.launch();

/** 新的分頁：只放行 file://（blob:／data: 不經過網路） */
async function openTw({ noWebpEncoder = false } = {}) {
  const ctx = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 1400, height: 1000 },
  });
  const blocked = [];
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith('file://')) return r.continue();
    blocked.push(u);
    return r.abort();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (noWebpEncoder)
    /* 不能把畫布存成 WebP 的瀏覽器（Safari 的 toBlob 遇到不支援的類型時給 PNG） */
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (cb, type, q) {
        return orig.call(this, cb, type === 'image/webp' ? 'image/png' : type, q);
      };
    });
  /* Studio 版面（所有控制都看得到；原作的網址加 ?studio） */
  await page.goto(`file://${twHtml}?studio`);
  await page.waitForFunction(() => typeof st === 'object' && typeof embedCrop === 'function');
  return { ctx, page, errors, blocked };
}

/** 自己畫的角色圖：淺藍底、紫色的身體、膚色的頭、深藍的尖帽（帽子在頭的上面，出框用） */
async function heroPng(page, k) {
  const b64 = await page.evaluate((k) => {
    const c = document.createElement('canvas');
    c.width = 1600 * k;
    c.height = 2000 * k;
    const x = c.getContext('2d');
    x.scale(k, k);
    x.fillStyle = '#cfe3f0';
    x.fillRect(0, 0, 1600, 2000);
    x.fillStyle = '#7a3fa0';
    x.beginPath();
    x.roundRect(260, 1350, 1080, 700, 180);
    x.fill();
    x.fillStyle = '#f0c8a0';
    x.beginPath();
    x.arc(800, 980, 400, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#2a2f6e';
    x.beginPath();
    x.moveTo(500, 650);
    x.lineTo(1100, 650);
    x.lineTo(830, 120);
    x.closePath();
    x.fill();
    x.fillRect(380, 600, 840, 90);
    x.fillStyle = '#3a2a20';
    x.beginPath();
    x.arc(660, 980, 40, 0, Math.PI * 2);
    x.arc(940, 980, 40, 0, Math.PI * 2);
    x.fill();
    return c.toDataURL('image/png').split(',')[1];
  }, k);
  return Buffer.from(b64, 'base64');
}

/** k＝1：1600 × 2000（原作的工作圖縮成 1280 × 1600，匯出用的圖是原尺寸）；k＝0.5：800 × 1000（不縮） */
async function loadHero(page, k = 1) {
  await page.setInputFiles('#file', {
    name: 'hero.png',
    mimeType: 'image/png',
    buffer: await heroPng(page, k),
  });
  await page.waitForFunction(
    (k) => st.full && st.full.width === 1600 * k && st.sw === Math.min(1600 * k, 1280),
    k,
  );
  /* 自動：Pop-out 步驟第一次打開時原作自己跑建議（沒有的話按 Auto）；建議出來後點第一個（Best guess） */
  await page.click('#t-popout');
  if (
    !(await page
      .locator('#sgBar .sg-card')
      .first()
      .isVisible()
      .catch(() => false))
  )
    await page
      .locator('#sgBar .sg-card')
      .first()
      .waitFor({ state: 'visible', timeout: 5000 })
      .catch(() => page.click('#bAuto'));
  await page.locator('#sgBar .sg-card').first().waitFor({ state: 'visible', timeout: 30000 });
  await page.locator('#sgBar .sg-card').first().click();
  await page.waitForFunction(
    () => st.mask.some((v) => v > 0) && document.querySelector('#sgBar').hidden,
  );
}

/** 關掉 Auto-fit canvas（畫布不跟著出框長大），手動邊距 pct %（Pop-out 步驟的「Look & canvas」） */
async function manualPad(page, pct) {
  await page.click('#t-popout');
  await page.click('#lookAdv > summary');
  await page.click('label[for="autoFit"]');
  await page.waitForFunction(() => st.autoFit === false);
  await page.locator('#r_pad').fill(String(pct));
  await page.waitForFunction((v) => Math.abs(st.pad - v / 100) < 1e-9, pct);
}

/** 平移（等於用 Move 拖曳；R 為單位） */
async function pan(page, ix, iy) {
  await page.evaluate(
    ([x, y]) => {
      st.ix = x;
      st.iy = y;
      viewChanged();
      commit();
    },
    [ix, iy],
  );
}

/** 存檔前的原作狀態 */
const stateBefore = (page) =>
  page.evaluate(() => {
    const pad = exportPad();
    const r = embedCrop();
    const cs = cropSettings(r);
    const g = geom(1024, pad);
    const pts = [
      [0, 0],
      [1024, 0],
      [0, 1024],
      [1024, 1024],
      [512, 512],
      [300, 700],
      [800, 200],
    ];
    return {
      sw: st.sw,
      sh: st.sh,
      full: [st.full.width, st.full.height],
      view: { ix: st.ix, iy: st.iy, zoom: st.zoom, rot: st.rot, flip: st.flip },
      pad,
      autoFit: st.autoFit,
      hide: { hideOn: st.hideOn, hideA: st.hideA, hideW: st.hideW, hideD: st.hideD },
      crop: r,
      cropSettings: cs,
      toImg: pts.map(([a, b]) => ({ canvas: [a, b], ...toImg(g, a, b) })),
      exportFmt: st.exportFmt,
      exportSize: st.exportSize,
      embedOn: st.embedOn,
    };
  });

/** 原作讀回來：readProject／readWebpProject、rle8Dec 的遮罩雜湊、Open → Edit as project 之後的值 */
async function reopen(page, file, mime) {
  const bytes = readFileSync(file);
  const parsed = await page.evaluate(
    ({ b64, png }) => {
      const u8 = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const pr = png ? readProject(u8) : readWebpProject(u8);
      if (!pr) return null;
      const M = pr.meta.mask;
      const m = rle8Dec(b64dec(M.rle8), M.w * M.h);
      let h = 0x811c9dc5;
      let partial = 0;
      let nonzero = 0;
      for (let i = 0; i < m.length; i++) {
        h = Math.imul(h ^ m[i], 0x01000193) >>> 0;
        if (m[i]) nonzero++;
        if (m[i] && m[i] < 255) partial++;
      }
      return {
        meta: { ...pr.meta, mask: { w: M.w, h: M.h, rle8Length: M.rle8.length } },
        imgBytes: pr.img.length,
        imgHead: Array.from(pr.img.subarray(0, 16)),
        mask: { fnv1a: h, nonzero, partial, length: m.length },
      };
    },
    { b64: bytes.toString('base64'), png: mime === 'image/png' },
  );
  await page.setInputFiles('#file', { name: path.basename(file), mimeType: mime, buffer: bytes });
  await page.locator('#importDlg').waitFor({ state: 'visible' });
  await page.click('#impProject');
  await page.waitForFunction(() => st.log.some((e) => e.t === 'Reopened from a saved token'));
  const after = await page.evaluate(() => ({
    sw: st.sw,
    sh: st.sh,
    full: [st.full.width, st.full.height],
    view: { ix: st.ix, iy: st.iy, zoom: st.zoom, rot: st.rot, flip: st.flip },
    hide: { hideOn: st.hideOn, hideA: st.hideA, hideW: st.hideW, hideD: st.hideD },
    log: st.log.length,
  }));
  return { parsed, after };
}

async function download(page, file) {
  await page.click('#t-export');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bDownload')]);
  await dl.saveAs(file);
  return dl.suggestedFilename();
}

const summary = {};

/* A：WebP（預設的格式），縮放 180%、手動邊距 10%、往右下移：只嵌外框附近（原圖的一部分），位置換成裁過的圖的值 */
{
  const { ctx, page, errors, blocked } = await openTw();
  await loadHero(page);
  await page.click('#t-image');
  await page.locator('#r_zoom').fill('180');
  await page.waitForFunction(() => Math.abs(st.zoom - 1.8) < 1e-9);
  await manualPad(page, 10);
  await pan(page, 0.15, 0.35);
  await page.click('#t-export');
  await page.click('#sizes button[data-v="256"]');
  await page.click('#fmtSeg button[data-v="webp"]');
  const before = await stateBefore(page);
  const file = path.join(outDir, 'tw-b922955-crop.webp');
  const name = await download(page, file);
  const back = await reopen(page, file, 'image/webp');
  summary.crop = { file: path.basename(file), suggested: name, before, ...back, errors, blocked };
  await ctx.close();
}

/* B：縮放很小：縮放 10%、圖片往右移到幾乎在畫布外（只剩一條在裁切範圍裡），存檔的縮放 < 0.1；PNG 格式 */
{
  const { ctx, page, errors, blocked } = await openTw();
  await loadHero(page);
  await page.click('#t-image');
  await page.locator('#r_zoom').fill('10');
  await page.waitForFunction(() => Math.abs(st.zoom - 0.1) < 1e-9);
  /* 關掉 Auto-fit canvas（畫布不跟著出框長大），邊距 0 */
  await manualPad(page, 0);
  /* 拖曳平移等於改 st.ix（R 為單位）；找第一個讓存檔的縮放 < 0.04、裁切 ≥ 16 px 的位置 */
  const ix = await page.evaluate(() => {
    for (let i = 100; i < 400; i++) {
      st.ix = i / 100;
      viewChanged();
      const r = embedCrop();
      const z = cropSettings(r).zoom;
      if (r.w < st.sw && r.w >= 16 && r.h >= 16 && z < 0.04) return st.ix;
    }
    return null;
  });
  if (ix === null) throw new Error('找不到縮放很小的位置');
  await page.click('#t-export');
  await page.click('#sizes button[data-v="256"]');
  await page.click('#fmtSeg button[data-v="png"]');
  const before = await stateBefore(page);
  const file = path.join(outDir, 'tw-b922955-tiny.png');
  const name = await download(page, file);
  const back = await reopen(page, file, 'image/png');
  summary.tiny = { file: path.basename(file), suggested: name, before, ...back, errors, blocked };
  await ctx.close();
}

/* C：Hide a side（下）：出框的下面一段藏到外框後面；WebP */
{
  const { ctx, page, errors, blocked } = await openTw();
  await loadHero(page, 0.5);
  await page.click('#t-image');
  await page.locator('#r_zoom').fill('150');
  await page.waitForFunction(() => Math.abs(st.zoom - 1.5) < 1e-9);
  await page.click('#t-popout');
  await page.click('#hideSeg button[data-v="bottom"]');
  await page.waitForFunction(() => st.hideOn === true);
  await page.click('#t-export');
  await page.click('#sizes button[data-v="256"]');
  await page.click('#fmtSeg button[data-v="webp"]');
  const before = await stateBefore(page);
  const file = path.join(outDir, 'tw-b922955-hide.webp');
  const name = await download(page, file);
  const back = await reopen(page, file, 'image/webp');
  summary.hide = { file: path.basename(file), suggested: name, before, ...back, errors, blocked };
  await ctx.close();
}

/* D：不能存 WebP 的瀏覽器：嵌入的圖是 JPEG（不透明）、匯出退回 PNG；縮放 220%、旋轉 20°、鏡像、手動邊距 10%、平移：裁切與新的擺放照樣 */
{
  const { ctx, page, errors, blocked } = await openTw({ noWebpEncoder: true });
  await loadHero(page, 0.5);
  await page.click('#t-image');
  await page.locator('#r_zoom').fill('220');
  await page.waitForFunction(() => Math.abs(st.zoom - 2.2) < 1e-9);
  await page.locator('#r_rot').fill('20');
  await page.waitForFunction(() => Math.abs(st.rot - (20 * Math.PI) / 180) < 1e-3);
  await page.click('#bFlip');
  await manualPad(page, 10);
  await pan(page, -0.1, 0.25);
  await page.click('#t-export');
  await page.click('#sizes button[data-v="256"]');
  await page.click('#fmtSeg button[data-v="webp"]');
  const before = await stateBefore(page);
  const file = path.join(outDir, 'tw-b922955-jpeg.png');
  const name = await download(page, file);
  const back = await reopen(page, file, 'image/png');
  summary.jpeg = { file: path.basename(file), suggested: name, before, ...back, errors, blocked };
  await ctx.close();
}

await browser.close();
writeFileSync(
  path.join(outDir, 'tw-b922955-samples.json'),
  `${JSON.stringify(summary, null, 2)}\n`,
);
for (const [k, v] of Object.entries(summary))
  console.log(k, v.file, v.parsed?.meta.img, v.before.cropSettings, v.errors, v.blocked.length);
