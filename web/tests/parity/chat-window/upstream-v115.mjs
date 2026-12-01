/**
 * 聊天視窗產生器：和原作 chat-window-maker v1.15（`78f19ff`，2026-11-30，MIT）對照「ダイスの結果を除く」（本站「隱藏擲骰訊息」，規格 F121）。
 * 原作只在 Playwright 的 Chromium 裡跑：用 file:// 開原作的 index.html，除了 file:// 以外的連線一律擋掉；
 * 用原作的 ChatModel.defaultState()＋幾組「映すメッセージ」的設定呼叫原作的 ChatCss.build，
 * 留下「最新 N 則」的篩選規則（含 ` of ` 的選擇器）、篩選前的註解、開頭說明裡 OBS 31 的那一行。
 * 結果寫到 tests/unit/fixtures/chat-window-v115-filters.json（單元測試 chat-window-css 的「和原作 v1.15 對照」）。
 *
 * 執行（web/ 底下）：CWM_UPSTREAM=<chat-window-maker v1.15 的資料夾（例如 git archive 解出來的）> \
 *   node tests/parity/chat-window/upstream-v115.mjs
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const UPSTREAM = process.env.CWM_UPSTREAM;
if (!UPSTREAM) throw new Error('請用 CWM_UPSTREAM 指定 chat-window-maker v1.15 的資料夾');
const FIXTURE = new URL('../../unit/fixtures/chat-window-v115-filters.json', import.meta.url);

/** 原作的「映すメッセージ」：list 的欄位；motion 打開「メッセージが消えたら窓も消す」 */
const CASES = [
  { id: 'noDice', list: { count: 5, noDice: true } },
  { id: 'noDiceSystem', list: { count: 4, noDice: true, hideSystem: true } },
  { id: 'noDiceWithDiceOnly', list: { count: 3, noDice: true, diceOnly: true } },
  { id: 'system', list: { count: 4, hideSystem: true } },
  { id: 'diceOnly', list: { count: 3, diceOnly: true } },
  { id: 'plain', list: { count: 6 } },
  {
    id: 'noDiceExitPanel',
    list: { count: 2, noDice: true },
    motion: { exit: true, exitPanel: true },
  },
];

const browser = await chromium.launch();
const ctx = await browser.newContext();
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
await page.goto(`file://${path.resolve(UPSTREAM, 'index.html')}`);
await page.waitForFunction(() => !!window.ChatCss && !!window.ChatModel);

const out = await page.evaluate((cases) => {
  const res = {};
  for (const c of cases) {
    const st = window.ChatModel.defaultState();
    /* 原作的預設（範本 dicebox）沒有開任何篩選 */
    st.list.diceOnly = false;
    st.list.noDice = false;
    st.list.hideSystem = false;
    Object.assign(st.list, c.list);
    if (c.motion) Object.assign(st.motion, c.motion);
    const css = window.ChatCss.build(st);
    const lines = css.split('\n');
    const filters = lines
      .filter((l) => / of /.test(l) && /\{\s*$|,\s*$/.test(l))
      .map((l) => l.trim());
    const i = lines.findIndex((l) => / of /.test(l));
    res[c.id] = {
      list: st.list,
      motion: c.motion ?? null,
      filters,
      comment: i > 0 ? lines[i - 1].trim() : null,
      obs31: lines.filter((l) => /OBS 31/.test(l) && !/ of /.test(l)).map((l) => l.trim()),
    };
  }
  return res;
}, CASES);

await browser.close();
writeFileSync(
  FIXTURE,
  `${JSON.stringify({ upstream: 'shiki365/chat-window-maker v1.15 (78f19ff)', errors, blocked, cases: out }, null, 2)}\n`,
);
console.log(errors, blocked.length);
for (const [k, v] of Object.entries(out)) console.log(k, v.filters, v.comment);
