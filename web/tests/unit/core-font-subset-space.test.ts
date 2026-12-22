/** googleFontSubsetCss 的 `space`（2026-12-22）：子集也放半形空白；不給時和以前一樣不放。 */
import { afterEach, expect, it, vi } from 'vitest';
import { googleFontSubsetCss } from '@/core/fonts';

afterEach(() => vi.unstubAllGlobals());

function stubFonts() {
  const texts: string[] = [];
  vi.stubGlobal('fetch', async (input: string) => {
    const u = new URL(input);
    if (u.hostname === 'fonts.googleapis.com') {
      texts.push(u.searchParams.get('text') ?? '');
      return new Response('@font-face{src:url(https://fonts.gstatic.com/f.woff2)}');
    }
    return new Response(new Uint8Array([1, 2, 3]));
  });
  return texts;
}

it('預設不放空白；space 時放一個，unicode-range 也有 U+20', async () => {
  const texts = stubFonts();
  const chars = new Map([[700, '燈 塔塔 ']]);
  const plain = await googleFontSubsetCss('Noto Sans TC', chars);
  expect(plain).toContain('unicode-range:U+71C8,U+5854;');
  const spaced = await googleFontSubsetCss('Noto Sans TC', chars, { space: true });
  expect(spaced).toContain('unicode-range:U+20,U+71C8,U+5854;');
  expect(texts).toEqual(['燈塔', ' 燈塔']);
  /* 沒有字時照舊是空的 */
  expect(await googleFontSubsetCss('Noto Sans TC', new Map([[400, '  ']]), { space: true })).toBe(
    '',
  );
});
