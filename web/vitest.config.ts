import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const webDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.join(webDir, 'src') },
  },
  test: {
    root: webDir,
    include: ['tests/unit/**/*.test.ts', 'tests/components/**/*.test.tsx'],
    /* 核心模組在 Node 跑；元件測試的檔案開頭用 `@vitest-environment jsdom` 切換 */
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
    /* 預設會把 CSS 變成空字串；token 測試要讀 tokens.css 的原文 */
    css: { include: [/tokens\.css/] },
    /*
     * 只是防止卡死的上限，不是效能的標準（要量時間的測試自己寫斷言，不受這裡影響）。
     * 全部一起跑、或同一台機器同時跑好幾份時，畫圖與建置類的測試會慢好幾倍，20 秒偶爾不夠
     */
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
