import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as fontkit from '@pdf-lib/fontkit';
import { describe, expect, it } from 'vitest';
import { findSiteFont, SITE_FONTS } from '@/core/fonts';
import { BUNDLED_FONTS } from '@/core/fonts/bundled';
import { readFontNames } from '@/core/fonts/sfnt';
import { buildFont, FAMILY } from '../../scripts/site-font/font';
import { ALIAS, GLYPHS } from '../../scripts/site-font/glyphs';

const FILE = path.resolve(__dirname, '../../src/core/fonts/files/bulkhead/TKBulkhead.ttf');
const file = new Uint8Array(readFileSync(FILE));

interface Kit {
  hasGlyphForCodePoint(cp: number): boolean;
  glyphForCodePoint(cp: number): {
    advanceWidth: number;
    bbox: { minX: number; maxX: number; minY: number; maxY: number };
  };
}
const kit = (
  (fontkit as unknown as { default?: { create(b: Uint8Array): Kit } }).default ??
  (fontkit as unknown as { create(b: Uint8Array): Kit })
).create(file);
const glyph = (c: string) => kit.glyphForCodePoint(c.codePointAt(0) as number);

describe('艙壁體（TK Bulkhead）', () => {
  it('repo 裡的字型檔就是產生程式做出來的（改了字形要重跑 npm run site-font）', () => {
    expect(Buffer.from(buildFont()).equals(Buffer.from(file))).toBe(true);
  });

  it('名稱、大小和名單一致', () => {
    expect(readFontNames(file)?.family).toBe(FAMILY);
    expect(SITE_FONTS.bulkhead.family).toBe(FAMILY);
    expect(BUNDLED_FONTS.bulkhead.bytes).toBe(file.length);
  });

  it('鍵盤打得出來的英數與符號都有，而且畫得出東西、不超出字寬', () => {
    for (let cp = 0x20; cp < 0x7f; cp++) expect(kit.hasGlyphForCodePoint(cp), `U+${cp}`).toBe(true);
    for (const c of [...Object.keys(GLYPHS), ...Object.keys(ALIAS)]) {
      if (!c.trim()) continue;
      const g = glyph(c);
      expect(g.bbox.maxY, c).toBeGreaterThan(g.bbox.minY);
      expect(g.bbox.minX, c).toBeGreaterThanOrEqual(0);
      expect(g.bbox.maxX, c).toBeLessThanOrEqual(g.advanceWidth);
    }
  });

  it('數字同寬', () => {
    expect(new Set([...'0123456789'].map((c) => glyph(c).advanceWidth)).size).toBe(1);
  });
});

describe('findSiteFont', () => {
  it('不分大小寫、可以有引號；不是本站的字型時沒有', () => {
    expect(findSiteFont('"tk bulkhead"')?.id).toBe('bulkhead');
    expect(findSiteFont('Cubic 11')?.id).toBe('cubic-11');
    expect(findSiteFont('Orbitron')).toBeUndefined();
  });
});
