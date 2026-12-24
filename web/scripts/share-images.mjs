/**
 * 分享連結時的預覽圖：開建置好的網站（dist/），拍每一個已上線的工具頁，和名稱、說明排成一張 1200×630 的圖，
 * 寫到 dist/assets/share/<工具 id>.jpg，首頁是 home.jpg。頁面的 og:image 由 build/pageMeta.ts 寫好網址。
 *
 * 用法（web/ 底下）：npm run build && npm run share-images
 * 很重的 3D 頁（heavy-pages.mjs）最後一頁一頁拍。
 * CI（.github/workflows/deploy.yml）在開每一頁的 smoke 之後跑；圖不提交進 repo。
 *
 * 環境變數：SHARE_PORT（預設 8125）、SHARE_WORKERS（同時拍幾頁，預設 4）、SHARE_ONLY（只做這些，逗號分隔）。
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { TOOLS } from '../src/registry.ts';
import { SUMMARIES } from '../src/summaries.ts';
import { HEAVY } from './heavy-pages.mjs';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(webDir, 'dist');
const outDir = path.join(distDir, 'assets/share');
const PORT = Number(process.env.SHARE_PORT ?? 8125);
const WORKERS = Math.max(1, Number(process.env.SHARE_WORKERS ?? 4));
const ONLY = process.env.SHARE_ONLY?.split(',').filter(Boolean);
const BASE = `http://127.0.0.1:${PORT}/`;

if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync('/opt/pw-browsers')) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = '/opt/pw-browsers';
}

const live = TOOLS.filter((t) => t.status === 'live');
const targets = [
  {
    id: 'home',
    path: '',
    name: 'TRPG Toolkit',
    summary: `跑團用的網頁小工具，共 ${live.length} 個。全部在瀏覽器裡執行，不用安裝。`,
  },
  ...live.map((t) => ({
    id: t.id,
    path: `tools/${t.id}/`,
    name: t.name,
    summary: SUMMARIES[t.id] ?? '',
  })),
].filter((t) => !ONLY || ONLY.includes(t.id));

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** 說明只留第一句，太長的由排版截斷 */
const lead = (s) => s.split(/(?<=。)/, 1)[0] ?? s;

const card = ({ id, name, summary, icon, shot }) => `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&display=block">
<style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;background:#12161b;color:#e9edf2;font-family:"Noto Sans TC","Noto Sans CJK TC",sans-serif;position:relative}
.text{position:absolute;inset:0 auto 0 56px;width:440px;display:flex;flex-direction:column;justify-content:center;gap:22px}
.icon{width:84px;height:84px;border-radius:20px}
h1{font-size:${name.length > 11 ? 42 : 50}px;line-height:1.25;font-weight:700;text-wrap:balance}
p{font-size:25px;line-height:1.6;color:#bcc5d0;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.site{position:absolute;left:56px;bottom:34px;font-size:20px;color:#8cb8ea}
.shot{position:absolute;left:548px;top:56px;width:860px;border-radius:16px;border:1px solid #38404b;box-shadow:0 24px 70px #000a}
</style></head><body>
<div class="text"><img class="icon" src="${icon}" alt=""><h1>${escapeHtml(name)}</h1><p>${escapeHtml(lead(summary))}</p></div>
${id === 'home' ? '' : '<div class="site">TRPG Toolkit</div>'}
<img class="shot" src="data:image/jpeg;base64,${shot}" alt="">
</body></html>`;

async function capture(context, target) {
  const page = await context.newPage();
  try {
    return await shoot(page, target);
  } finally {
    await page.close();
  }
}
async function shoot(page, target) {
  await page.goto(BASE + target.path, { waitUntil: 'load' });
  await page.locator('h1').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  /* 預覽畫好（有些工具的預覽在下一個空檔才畫） */
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(400);
  const shot = (await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64');
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  return { shot, icon };
}
/**
 * 同時拍好幾頁時，Chromium 偶爾會回「Unable to capture screenshot」（和頁面的內容無關）：
 * 只有這個錯誤換一個新分頁再拍一次；頁面本身的錯誤照樣算失敗。
 */
async function make(context, cards, target) {
  const { shot, icon } = await capture(context, target).catch((e) => {
    if (!String(e).includes('Unable to capture screenshot')) throw e;
    console.warn(`再拍一次 ${target.id}：Chromium 沒有拍到`);
    return capture(context, target);
  });
  await cards.setContent(card({ ...target, icon, shot }), { waitUntil: 'load' });
  await cards.evaluate(() => document.fonts.ready);
  const file = path.join(outDir, `${target.id}.jpg`);
  writeFileSync(file, await cards.screenshot({ type: 'jpeg', quality: 82 }));
  return readFileSync(file).length;
}

async function waitForServer(child) {
  for (let i = 0; i < 150; i++) {
    if (child.exitCode !== null) throw new Error(`http-server 結束了（${child.exitCode}）`);
    if ((await fetch(BASE).catch(() => null))?.ok) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`http-server 30 秒內沒有回應（${BASE}）`);
}

if (!existsSync(path.join(distDir, 'index.html'))) {
  console.error('找不到 dist/index.html：先 npm run build');
  process.exit(2);
}
const t0 = Date.now();
mkdirSync(outDir, { recursive: true });
const server = spawn(
  process.execPath,
  [
    '--no-deprecation',
    path.join(webDir, 'node_modules/http-server/bin/http-server'),
    distDir,
    ...['-p', String(PORT), '-a', '127.0.0.1', '-c-1', '-s'],
  ],
  { stdio: 'inherit' },
);
let browser;
try {
  await waitForServer(server);
  browser = await chromium.launch();
  let bytes = 0;
  const failed = [];
  const run = (list, workers) => {
    const queue = [...list];
    const lane = async () => {
      const context = await browser.newContext({
        locale: 'zh-TW',
        timezoneId: 'Asia/Taipei',
        colorScheme: 'dark',
        viewport: { width: 1280, height: 860 },
      });
      const cards = await browser.newPage({ viewport: { width: 1200, height: 630 } });
      for (let t = queue.shift(); t; t = queue.shift()) {
        try {
          bytes += await make(context, cards, t);
        } catch (e) {
          failed.push(`${t.id}：${e instanceof Error ? e.message.split('\n')[0] : e}`);
        }
      }
      await context.close();
      await cards.close();
    };
    return Promise.all(Array.from({ length: Math.min(workers, queue.length) }, lane));
  };
  await run(
    targets.filter((t) => !HEAVY.has(t.id)),
    WORKERS,
  );
  await run(
    targets.filter((t) => HEAVY.has(t.id)),
    1,
  );
  for (const f of failed) console.error(`FAIL ${f}`);
  console.log(
    `預覽圖 ${targets.length - failed.length} 張，共 ${(bytes / 1e6).toFixed(1)} MB、${((Date.now() - t0) / 1000).toFixed(0)} 秒`,
  );
  if (failed.length) process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill();
}
