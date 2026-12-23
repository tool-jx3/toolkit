#!/usr/bin/env node
/**
 * 產生本站自己設計的字型檔「艙壁體」（TK Bulkhead）：
 *
 *   cd web && npm run site-font
 *
 * 字形在 glyphs.ts，磨圓與寫檔在 font.ts；輸出 src/core/fonts/files/bulkhead/TKBulkhead.ttf（單元測試會比對兩邊一致）。
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildFont } from './font.ts';

const out = fileURLToPath(
  new URL('../../src/core/fonts/files/bulkhead/TKBulkhead.ttf', import.meta.url),
);
const bytes = buildFont();
writeFileSync(out, bytes);
console.log(`${out}：${bytes.length} 位元組`);
