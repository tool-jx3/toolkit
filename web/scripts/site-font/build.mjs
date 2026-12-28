#!/usr/bin/env node
/**
 * 產生本站自己設計的字型檔：
 *
 *   cd web && npm run site-font
 *
 * - 艙壁體（TK Bulkhead）：字形在 glyphs.ts，磨圓在 font.ts
 * - 刷痕體（TK Drybrush）：筆畫在 brush-glyphs.ts，筆觸在 brush.ts，字距在 brush-font.ts
 * - 點陣體（TK Dots，10 款）：字形在 dot-glyphs.ts，點的形狀在 dot-font.ts
 *
 * 寫檔在 ttf.ts；輸出到 src/core/fonts/files/（單元測試會比對兩邊一致）。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBrushFont } from './brush-font.ts';
import { buildDotFont, DOT_STYLES } from './dot-font.ts';
import { buildFont } from './font.ts';

const files = fileURLToPath(new URL('../../src/core/fonts/files/', import.meta.url));
for (const [name, build] of [
  ['bulkhead/TKBulkhead.ttf', buildFont],
  ['drybrush/TKDrybrush.ttf', buildBrushFont],
  ...DOT_STYLES.map((s) => [`${s.id}/${s.family.replace(/ /g, '')}.ttf`, () => buildDotFont(s)]),
]) {
  const out = path.join(files, name);
  const bytes = build();
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, bytes);
  console.log(`${out}：${bytes.length} 位元組`);
}
