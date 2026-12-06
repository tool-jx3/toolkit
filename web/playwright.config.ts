import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

/* 使用系統預裝的 Chromium（不執行 playwright install）；@playwright/test 版本鎖在 1.63.0，它要的 Chromium 1243 版就是預裝的那一版 */
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync('/opt/pw-browsers')) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = '/opt/pw-browsers';
}

const webDir = path.dirname(fileURLToPath(import.meta.url));
/* 多個工作樹同時跑 e2e 時用 E2E_PORT 錯開（reuseExistingServer 會沿用同一個 port 上別人的伺服器） */
const PORT = Number(process.env.E2E_PORT ?? 8123);
/* E2E_WORKERS：數字（2）或百分比（50%）；Playwright 只收數字或百分比字串 */
const WORKERS = process.env.E2E_WORKERS;

export default defineConfig({
  testDir: 'tests/e2e',
  /* 視覺回歸基準圖：web/tests/__screenshots__/<名稱>.png */
  snapshotPathTemplate: '{testDir}/../__screenshots__/{arg}{ext}',
  outputDir: 'test-results',
  timeout: 90_000,
  /* 每個測試有自己的瀏覽器環境，可以平行跑；這台 4 核心的容器約 3 個最快（E2E_WORKERS 可以改） */
  fullyParallel: true,
  workers: WORKERS ? (WORKERS.endsWith('%') ? WORKERS : Number(WORKERS)) : '75%',
  /* 量時間的測試（主執行緒長工作、每秒格數、即時播放的時間點）和吃重的匯出標 @serial，平行時會搶 CPU 誤判：
     npm run e2e（tests/run-e2e.mjs）先跑 main，再一個一個跑 serial。直接 playwright test 時兩個專案一起跑 */
  projects: [
    { name: 'main', grepInvert: /@serial/ },
    { name: 'serial', grep: /@serial/, fullyParallel: false, workers: 1 },
  ],
  reporter: [['list']],
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: 'disabled', caret: 'hide' },
  },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'zh-TW',
    timezoneId: 'Asia/Taipei',
    colorScheme: 'dark',
    acceptDownloads: true,
    /* 每個測試都錄 trace 約慢 14%；失敗要看 trace 時重跑那個測試加 --trace retain-on-failure */
    trace: 'off',
    screenshot: 'only-on-failure',
    /* 容器沒有設定語系時，Chromium 會把中文下載檔名換成「download」 */
    launchOptions: { env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } },
  },
  /* 測的是建置產物：dist/（整個網站，與 GitHub Pages 上的路徑相同）用 http-server 開；先 npm run build */
  webServer: {
    command: `npx http-server dist -p ${PORT} -c-1 -s`,
    cwd: webDir,
    url: `http://127.0.0.1:${PORT}/next/_gallery/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
