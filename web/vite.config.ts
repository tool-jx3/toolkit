import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { barrelSideEffects, bundleBudget, findBarrels, pageChunkGroups } from './build/chunks.ts';
import { assembleSite, collectNotices, toolkitHtml } from './build/plugins.ts';
import { TOOLS } from './src/registry.ts';

const webDir = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(webDir, 'src');
const repoRoot = path.resolve(webDir, '..');
const distDir = path.join(webDir, 'dist');
/** 共用程式與樣式在網站上的位置 */
const ASSETS_DIR = 'assets/build';
/**
 * 照原樣上線的靜態檔（相對於 repo 根目錄，網站上的路徑相同）：舊網址的轉址頁——
 * TRPG 實驗室的各頁轉到改寫後的新工具、JIZURA 轉到原作者的網站。
 */
const STATIC_PATHS = ['tools/trpg-lab', 'tools/jizura'];
/**
 * 總入口（barrel）：src/ui、src/core、src/ccfolia 底下只有 re-export 的 index.ts。建置時當成沒有副作用，
 * 每頁只打包真正用到的元件與模組（build/chunks.ts；DESIGN.md 4.0「引用方式」）。
 */
const BARRELS = findBarrels(srcDir);
/** 頁面數：首頁＋每個工具一頁（區塊合併的門檻依這個比例算） */
const PAGE_COUNT = TOOLS.length + 1;

export default defineConfig({
  root: srcDir,
  /* 相對路徑：頁面放在 GitHub Pages 子路徑（/toolkit/next/<id>/）也能跑；建置完 dist/ 就是整個網站 */
  base: './',
  publicDir: false,
  resolve: {
    alias: { '@': srcDir },
  },
  plugins: [
    react(),
    tailwindcss(),
    toolkitHtml(),
    collectNotices(),
    assembleSite({
      repoRoot,
      distDir,
      assetsDir: ASSETS_DIR,
      tools: TOOLS,
      staticPaths: STATIC_PATHS,
    }),
    bundleBudget({
      barrels: BARRELS,
      required: [path.join(srcDir, 'ui', 'index.ts'), path.join(srcDir, 'ccfolia', 'index.ts')],
      homeEntry: path.join(srcDir, 'index.html'),
      /* 2026-12：首頁 427 kB（總入口標成沒有副作用以前是 800 kB） */
      homeMaxBytes: 500_000,
    }),
  ],
  worker: {
    format: 'es',
    plugins: () => [collectNotices()],
  },
  server: {
    port: 5173,
    open: false,
  },
  build: {
    outDir: distDir,
    emptyOutDir: true,
    assetsDir: ASSETS_DIR,
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      /*
       * 首頁：web/src/index.html → dist/index.html（發布到 repo 根目錄的 index.html）；
       * 每個工具一頁：web/src/tools/<id>/index.html → dist/tools/<id>/index.html
       */
      input: {
        index: path.join(srcDir, 'index.html'),
        ...Object.fromEntries(
          TOOLS.map((t) => [t.id, path.join(srcDir, 'tools', t.id, 'index.html')]),
        ),
      },
      treeshake: barrelSideEffects(BARRELS),
      output: {
        /* 太碎的小區塊合起來（每一頁都用的、多數頁用的小模組、lucide 圖示） */
        codeSplitting: { groups: pageChunkGroups(PAGE_COUNT) },
      },
    },
  },
});
