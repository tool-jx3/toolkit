import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as fontkit from '@pdf-lib/fontkit';
import { describe, expect, it } from 'vitest';
import { findSiteFont, SITE_FONTS } from '@/core/fonts';
import { BUNDLED_FONTS } from '@/core/fonts/bundled';
import { readFontNames } from '@/core/fonts/sfnt';
import { BRUSH_FAMILY, buildBrushFont } from '../../scripts/site-font/brush-font';
import { BRUSH_ALIAS, BRUSH_GLYPHS } from '../../scripts/site-font/brush-glyphs';
import { buildFont, FAMILY } from '../../scripts/site-font/font';
import { ALIAS, GLYPHS } from '../../scripts/site-font/glyphs';

const FILE = path.resolve(__dirname, '../../src/core/fonts/files/bulkhead/TKBulkhead.ttf');
const file = new Uint8Array(readFileSync(FILE));

interface Kit {
  familyName: string;
  hasGlyphForCodePoint(cp: number): boolean;
  glyphForCodePoint(cp: number): {
    advanceWidth: number;
    bbox: { minX: number; maxX: number; minY: number; maxY: number };
  };
}
const fk = fontkit as unknown as { default?: { create(b: Uint8Array): Kit } } & {
  create(b: Uint8Array): Kit;
};
const kit = (fk.default ?? fk).create(file);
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

describe('複寫手寫體（TK Fuxie）', () => {
  const dir = path.resolve(__dirname, '../../src/core/fonts/files/fuxie');
  const open = (p: string) => {
    const b = new Uint8Array(readFileSync(path.join(dir, p)));
    return { b, kit: (fk.default ?? fk).create(b) };
  };
  it('不用保留字型名稱；大小和名單一致；繁體字、標點、英數都有', () => {
    const { b, kit: k } = open('TKFuxie.woff2');
    expect(k.familyName).toBe(SITE_FONTS.fuxie.family);
    expect(BUNDLED_FONTS.fuxie.bytes).toBe(b.length);
    for (const c of '這是你們的書嗎調查員說克蘇魯深淵詛咒妳裡，。！？「」…ABCxyz0129')
      expect(k.hasGlyphForCodePoint(c.codePointAt(0) as number), c).toBe(true);
  });
  it('選單用的小檔有名稱與樣張的每個字', () => {
    const f = SITE_FONTS.fuxie;
    const { b, kit: k } = open('preview.woff2');
    expect(b.length).toBeLessThan(20_000);
    for (const c of `${f.label}${f.family}${f.sample}`)
      expect(k.hasGlyphForCodePoint(c.codePointAt(0) as number), c).toBe(true);
  });
});

describe('刷痕體（TK Drybrush）', () => {
  const brush = new Uint8Array(
    readFileSync(path.resolve(__dirname, '../../src/core/fonts/files/drybrush/TKDrybrush.ttf')),
  );
  const font = (fk.default ?? fk).create(brush);
  const at = (c: string) => font.glyphForCodePoint(c.codePointAt(0) as number);

  it('repo 裡的字型檔就是產生程式做出來的（改了筆畫要重跑 npm run site-font）', () => {
    expect(Buffer.from(buildBrushFont()).equals(Buffer.from(brush))).toBe(true);
  });

  it('名稱、大小和名單一致', () => {
    expect(readFontNames(brush)?.family).toBe(BRUSH_FAMILY);
    expect(SITE_FONTS.drybrush.family).toBe(BRUSH_FAMILY);
    expect(BUNDLED_FONTS.drybrush.bytes).toBe(brush.length);
  });

  it('鍵盤打得出來的英數與符號都有，畫得出東西；斜的字只超出字寬一點', () => {
    for (let cp = 0x20; cp < 0x7f; cp++)
      expect(font.hasGlyphForCodePoint(cp), `U+${cp}`).toBe(true);
    for (const c of [...Object.keys(BRUSH_GLYPHS), ...Object.keys(BRUSH_ALIAS)]) {
      if (!c.trim()) continue;
      const g = at(c);
      expect(g.bbox.maxY - g.bbox.minY, c).toBeGreaterThan(60);
      expect(g.bbox.minX, c).toBeGreaterThan(-100);
      expect(g.bbox.maxX - g.advanceWidth, c).toBeLessThan(110);
      /* 行高裡放得下 */
      expect(g.bbox.maxY, c).toBeLessThanOrEqual(900);
      expect(g.bbox.minY, c).toBeGreaterThanOrEqual(-220);
    }
  });

  it('數字同寬；小寫是矮一點的另一種寫法', () => {
    expect(new Set([...'0123456789'].map((c) => at(c).advanceWidth)).size).toBe(1);
    for (const c of 'abcdefghijklmnopqrstuvwxyz')
      expect(at(c).bbox.maxY, c).toBeLessThan(at(c.toUpperCase()).bbox.maxY);
  });
});

describe('findSiteFont', () => {
  it('不分大小寫、可以有引號；不是本站的字型時沒有', () => {
    expect(findSiteFont('"tk bulkhead"')?.id).toBe('bulkhead');
    expect(findSiteFont('Cubic 11')?.id).toBe('cubic-11');
    expect(findSiteFont('Orbitron')).toBeUndefined();
  });
});

describe('異形明朝（TK Igyou 1～3）', () => {
  const files = path.resolve(__dirname, '../../src/core/fonts/files');
  const open = (p: string) => {
    const b = new Uint8Array(readFileSync(path.join(files, p)));
    return { b, kit: (fk.default ?? fk).create(b) };
  };
  it.each([1, 2, 3] as const)('第 %i 套：名稱與大小和名單一致；繁體字、標點、英數都有', (n) => {
    const id = `igyou-${n}` as const;
    const { b, kit: k } = open(`${id}/TKIgyou${n}.woff2`);
    expect(k.familyName).toBe(SITE_FONTS[id].family);
    expect(BUNDLED_FONTS[id].bytes).toBe(b.length);
    for (const c of '這是你們的書嗎調查員說克蘇魯深淵詛咒妳裡，。！？「」…ABCxyz0129')
      expect(k.hasGlyphForCodePoint(c.codePointAt(0) as number), c).toBe(true);
  });

  it.each([1, 2, 3] as const)('第 %i 套：選單用的小檔有名稱與樣張的每個字', (n) => {
    const f = SITE_FONTS[`igyou-${n}`];
    const { b, kit: k } = open(`igyou-${n}/preview.woff2`);
    expect(b.length).toBeLessThan(20_000);
    for (const c of `${f.label} ${f.family}${f.sample}`)
      expect(k.hasGlyphForCodePoint(c.codePointAt(0) as number), c).toBe(true);
  });
});
