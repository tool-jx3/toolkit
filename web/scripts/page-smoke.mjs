/**
 * 開每一頁的 smoke：用 http-server 開建置好的網站（dist/），Chromium 開首頁、「存檔與備份」頁與每一個已上線的工具頁，檢查
 * - 開頁到網路靜下來（連續 0.5 秒沒有進行中的請求，含 iframe）之前沒有 pageerror 與 console.error；
 * - 工具頁的頁首（<header>）只有一個 <h1>，文字等於 registry 的名稱（預覽裡的文件自己的 <h1>，例如 coc-typesetter
 *   書頁的標題，不算；有的話列在結果後面）；
 * - 頁尾的靈感來源（名稱與連結）和 registry 相同；原創工具（沒有 inspiration）沒有靈感來源頁尾；
 * - 開頁失敗、而且還卡著的全是別的網站的請求（Google Fonts）時，整頁重開一次，檢查照樣全部要過；再卡住就算失敗。
 * - 很重的 3D 頁（heavy-pages.mjs）最後一頁一頁開：CI 用軟體繪圖，和別頁同時開時遇到慢的機器會超過 30 秒。檢查與時限都一樣。
 * - 合併的工具：併進來的部分的舊網址會轉過去、打開那個部分，頁首與頁尾照樣檢查。
 * - 首頁的工具卡片：每個已上線的工具剛好一張（連到 ./tools/<id>/），其他卡片都是其他網站（另開分頁）。
 *
 * 用法（web/ 底下）：npm run build && npm run smoke:pages
 * CI（.github/workflows/deploy.yml）在建置之後跑。只用 Playwright 的瀏覽器，不跑 e2e 的測試。
 *
 * 環境變數：
 * - SMOKE_PORT：http-server 的 port（預設 8124）。開始前先確認沒有別的程式佔著，被佔用就失敗（免得測到別份 dist）。
 * - SMOKE_WORKERS：同時開幾頁（預設 4）。
 * - SMOKE_ONLY：只開這些頁（逗號分隔的工具 id，`home` 是首頁、`saves` 是存檔與備份），查單一頁時用。
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { TOOLS } from '../src/registry.ts';
import { HEAVY } from './heavy-pages.mjs';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(webDir, 'dist');
const PORT = Number(process.env.SMOKE_PORT ?? 8124);
const WORKERS = Math.max(1, Number(process.env.SMOKE_WORKERS ?? 4));
const ONLY = process.env.SMOKE_ONLY?.split(',').filter(Boolean);
const BASE = `http://127.0.0.1:${PORT}/`;
/* 單一頁的上限：開頁、等 <h1>、等網路靜下來各自的逾時 */
const PAGE_TIMEOUT = 30_000;
/* 網路要連續這麼久沒有進行中的請求，才算靜下來（同 Playwright 的 networkidle） */
const QUIET_MS = 500;

/* 同 playwright.config.ts：沒有指定瀏覽器的位置時用系統預裝的 */
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync('/opt/pw-browsers')) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = '/opt/pw-browsers';
}

const live = TOOLS.filter((t) => t.status === 'live');

/** 要開的頁：首頁、存檔與備份＋每一個已上線的工具頁 */
const targets = [
  { key: 'home', path: '', check: checkHome },
  { key: 'saves', path: 'saves/', check: checkSaves },
  ...live.map((tool) => ({
    key: tool.id,
    path: `tools/${tool.id}/`,
    check: (page) => checkTool(page, tool),
  })),
  /* 合併的工具（parts）：併進來的部分從舊網址進去，要轉到新的一頁、打開那個部分 */
  ...live.flatMap((tool) =>
    (tool.parts ?? [])
      .filter((p) => p.id !== tool.id)
      .map((part) => ({
        key: part.id,
        path: `tools/${part.id}/`,
        check: (page) => checkPart(page, tool, part),
      })),
  ),
].filter((t) => !ONLY || ONLY.includes(t.key));

async function checkHome(page) {
  const problems = [];
  const cards = page.getByRole('main').getByRole('region').getByRole('listitem').getByRole('link');
  const links = await cards.evaluateAll((els) =>
    els.map((a) => ({ href: a.getAttribute('href') ?? '', target: a.getAttribute('target') })),
  );
  const toolCards = links.filter((l) => l.href.startsWith('./tools/'));
  const ids = toolCards.map((l) => l.href.replace(/^\.\/tools\/([^/]+)\/$/, '$1'));
  const liveIds = live.map((t) => t.id);
  if (toolCards.length !== live.length) {
    problems.push(`工具卡片 ${toolCards.length} 張，已上線的工具 ${live.length} 個`);
  }
  const missing = liveIds.filter((id) => !ids.includes(id));
  const extra = ids.filter((id) => !liveIds.includes(id));
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (missing.length) problems.push(`沒有卡片的工具：${missing.join('、')}`);
  if (extra.length) problems.push(`registry 沒有（或沒上線）的卡片：${extra.join('、')}`);
  if (dup.length) problems.push(`重複的卡片：${dup.join('、')}`);
  const others = links.filter((l) => !l.href.startsWith('./tools/'));
  const notExternal = others.filter((l) => !/^https:\/\//.test(l.href) || l.target !== '_blank');
  if (notExternal.length) {
    problems.push(`不是工具頁也不是其他網站的卡片：${notExternal.map((l) => l.href).join('、')}`);
  }
  return {
    problems,
    note: `卡片 ${links.length} 張（工具 ${toolCards.length}、其他網站 ${others.length}）`,
  };
}

async function checkSaves(page) {
  const h1 = (await page.locator('header h1').allTextContents()).map((s) => s.trim());
  const ok = h1.length === 1 && h1[0] === '存檔與備份';
  return { problems: ok ? [] : [`頁首的 <h1> 是 ${JSON.stringify(h1)}`] };
}

async function checkPart(page, tool, part) {
  const problems = [];
  if (page.url() !== `${BASE}tools/${tool.id}/#${part.id}`) problems.push(`轉到 ${page.url()}`);
  const current = await page.locator('nav [aria-current=page]').allTextContents();
  if (!current.includes(part.name)) problems.push(`打開的是 ${JSON.stringify(current)}`);
  const rest = await checkTool(page, { ...tool, inspiration: part.inspiration });
  return { ...rest, problems: [...problems, ...rest.problems] };
}

async function checkTool(page, tool) {
  const problems = [];
  const h1 = await page.locator('header h1').allTextContents();
  if (h1.length !== 1 || h1[0].trim() !== tool.name) {
    problems.push(`頁首的 <h1> 是 ${JSON.stringify(h1)}，registry 的名稱是「${tool.name}」`);
  }
  const allH1 = await page.locator('h1').count();
  const footers = await page.locator('footer').evaluateAll((els) =>
    els
      .filter((f) => f.textContent?.includes('靈感來源'))
      .map((f) => ({
        text: f.textContent?.trim() ?? '',
        links: [...f.querySelectorAll('a')].map((a) => ({
          href: a.getAttribute('href'),
          text: a.textContent?.trim() ?? '',
        })),
      })),
  );
  const want = tool.inspiration;
  if (!want) {
    if (footers.length) problems.push(`原創工具不應該有靈感來源頁尾：${footers[0].text}`);
  } else if (footers.length !== 1) {
    problems.push(`靈感來源頁尾 ${footers.length} 個（應該 1 個）`);
  } else {
    const [f] = footers;
    if (f.text !== `靈感來源：${want.name}`) {
      problems.push(`頁尾是「${f.text}」，registry 是「靈感來源：${want.name}」`);
    }
    const wantLinks = want.url ? [{ href: want.url, text: want.name }] : [];
    if (JSON.stringify(f.links) !== JSON.stringify(wantLinks)) {
      problems.push(
        `頁尾的連結是 ${JSON.stringify(f.links)}，registry 是 ${JSON.stringify(wantLinks)}`,
      );
    }
  }
  return {
    problems,
    note: allH1 > 1 ? `頁首以外還有 ${allH1 - 1} 個 <h1>（預覽的內容）` : undefined,
  };
}

/**
 * 自己記進行中的請求（含 iframe 的），等到連續 QUIET_MS 沒有進行中的請求。
 * 不用 Playwright 的 `waitForLoadState('networkidle')`：它的 networkidle 觸發過一次之後，同一個 frame 再有請求
 * （例如 OBS 工具的預覽 iframe 晚一點才載的字型）結束時不會重新計時，偶爾就永遠等不到（2026-12-06 修正輪查到）。
 */
function trackNetwork(page) {
  const inflight = new Set();
  let changed = Date.now();
  page.on('request', (r) => {
    /* 整頁換到別的網址（舊網址的轉址頁一載入就轉走）：上一頁沒收完的請求都作廢了，瀏覽器不一定會回報它們結束 */
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) inflight.clear();
    inflight.add(r);
    changed = Date.now();
  });
  const done = (r) => {
    inflight.delete(r);
    changed = Date.now();
  };
  page.on('requestfinished', done);
  page.on('requestfailed', done);
  async function quiet() {
    const deadline = Date.now() + PAGE_TIMEOUT;
    while (inflight.size || Date.now() - changed < QUIET_MS) {
      if (Date.now() > deadline) {
        const urls = [...inflight].slice(0, 3).map((r) => r.url());
        throw new Error(
          `網路 ${PAGE_TIMEOUT / 1000} 秒內沒有靜下來（還在等：${urls.join('、') || '—'}）`,
        );
      }
      await new Promise((r) => setTimeout(r, 50));
    }
  }
  /** 還在等的請求全是別的網站的（Google Fonts 偶爾不回應） */
  const stuckOutside = () =>
    inflight.size > 0 && [...inflight].every((r) => !r.url().startsWith(BASE));
  return { quiet, stuckOutside };
}

async function visit(browser, target) {
  const started = Date.now();
  const context = await browser.newContext({
    locale: 'zh-TW',
    timezoneId: 'Asia/Taipei',
    colorScheme: 'dark',
    viewport: { width: 1280, height: 720 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(PAGE_TIMEOUT);
  const network = trackNetwork(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror：${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const where = m.location()?.url;
    errors.push(`console.error：${m.text()}${where ? `（${where}）` : ''}`);
  });
  let result;
  try {
    const res = await page.goto(BASE + target.path, { waitUntil: 'load', timeout: PAGE_TIMEOUT });
    if (res?.status() !== 200) throw new Error(`HTTP ${res?.status()}`);
    await page
      .locator(target.key === 'home' ? 'h1' : 'header h1')
      .first()
      .waitFor({ state: 'visible' });
    /* 延遲載入的區塊與它們的錯誤：等到網路靜下來（連續 0.5 秒沒有進行中的請求） */
    await network.quiet();
    result = await target.check(page);
  } catch (e) {
    result = {
      problems: [`開頁失敗：${e instanceof Error ? e.message.split('\n')[0] : e}`],
      /* 不是這一頁的問題：main 會整頁重開一次 */
      outside: network.stuckOutside(),
    };
  }
  await context.close();
  return { target, ms: Date.now() - started, errors, ...result };
}

async function waitForServer(child) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`http-server 結束了（${child.exitCode}）`);
    try {
      const res = await fetch(BASE);
      if (res.ok) return;
    } catch {
      /* 還沒起來 */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`http-server 30 秒內沒有回應（${BASE}）`);
}

/** port 沒被佔用時 resolve；被佔用（或不能用）時 reject，訊息說明怎麼辦 */
function ensurePortFree() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', (e) =>
      reject(
        new Error(
          `port ${PORT} 不能用（${e.code ?? e.message}）：可能有別的伺服器（例如別份 dist 的 http-server）佔著。` +
            '關掉它，或用 SMOKE_PORT 換一個 port',
        ),
      ),
    );
    probe.listen(PORT, '127.0.0.1', () => probe.close(resolve));
  });
}

async function main() {
  if (!existsSync(path.join(distDir, 'index.html'))) {
    console.error('找不到 dist/index.html：先 npm run build');
    process.exit(2);
  }
  try {
    await ensurePortFree();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(2);
  }
  const t0 = Date.now();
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
  let failed = 0;
  try {
    await waitForServer(server);
    browser = await chromium.launch();
    const run = async (queue, workers) => {
      const lane = async () => {
        for (let t = queue.shift(); t; t = queue.shift()) {
          let r = await visit(browser, t);
          if (r.outside && !r.errors.length) {
            console.log(`重開 ${t.path || '（首頁）'}：${r.problems[0]}`);
            r = await visit(browser, t);
          }
          const bad = r.errors.length + r.problems.length;
          if (bad) failed += 1;
          const label = r.target.path || '（首頁）';
          console.log(
            `${bad ? 'FAIL' : 'ok  '} ${label}（${(r.ms / 1000).toFixed(1)} 秒）${r.note ? `　${r.note}` : ''}`,
          );
          for (const line of [...r.problems, ...r.errors]) console.log(`       ${line}`);
        }
      };
      await Promise.all(Array.from({ length: Math.min(workers, queue.length) }, lane));
    };
    await run(
      targets.filter((t) => !HEAVY.has(t.key)),
      WORKERS,
    );
    await run(
      targets.filter((t) => HEAVY.has(t.key)),
      1,
    );
    console.log(
      `\n${targets.length} 頁，${failed ? `${failed} 頁失敗` : '全部通過'}；共 ${((Date.now() - t0) / 1000).toFixed(1)} 秒（同時開 ${WORKERS} 頁）`,
    );
  } finally {
    await browser?.close();
    server.kill();
  }
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
