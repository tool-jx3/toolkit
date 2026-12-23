import { describe, expect, it } from 'vitest';
import { homeMeta, type MetaTag, metaFor, SITE_URL, toolMeta } from '../../build/pageMeta';
import { faviconHref, faviconSvg, homeIcons } from '../../build/toolIcons';
import { getTool, TOOLS } from '../../src/registry';
import { SUMMARIES } from '../../src/summaries';

const content = (tags: readonly MetaTag[], key: string) =>
  tags.find((t) => t.attrs.property === key || t.attrs.name === key)?.attrs.content;
const live = TOOLS.filter((t) => t.status === 'live');

describe('分享預覽與說明', () => {
  it('每個已上線的工具都有自己的說明、網址與預覽圖', () => {
    for (const t of live) {
      const tags = metaFor(`/tools/${t.id}/index.html`);
      expect(content(tags, 'og:title'), t.id).toBe(t.name);
      expect(content(tags, 'description'), t.id).toBe(SUMMARIES[t.id]);
      expect(content(tags, 'og:description')?.length, t.id).toBeGreaterThan(10);
      expect(content(tags, 'og:url')).toBe(`${SITE_URL}tools/${t.id}/`);
      expect(content(tags, 'og:image')).toBe(`${SITE_URL}assets/share/${t.id}.jpg`);
    }
  });

  it('首頁有說明與預覽圖', () => {
    expect(content(homeMeta(), 'og:url')).toBe(SITE_URL);
    expect(content(metaFor('/index.html'), 'og:image')).toBe(`${SITE_URL}assets/share/home.jpg`);
  });

  it('沒有上線的工具與不是工具的頁面只有圖示', () => {
    for (const tags of [
      toolMeta({ ...(getTool('coc-sheet') as (typeof TOOLS)[number]), status: 'next' }),
      metaFor('/saves/index.html'),
    ]) {
      expect(tags.map((t) => t.attrs.rel)).toEqual(['icon']);
    }
  });
});

describe('工具的圖示', () => {
  it('首頁卡片：每個已上線的工具都畫得出來，沒有外層的 svg', () => {
    const icons = homeIcons();
    for (const t of live) {
      expect(icons[t.id], t.id).toMatch(/^<(path|rect|circle|line|poly|ellipse|g)/);
      expect(icons[t.id]).not.toContain('<svg');
    }
  });

  it('分頁圖示：是完整的 SVG，每個工具不同於整個網站的', () => {
    expect(faviconSvg('coc-sheet')).toMatch(/^<svg xmlns=[^>]+>.*<path .*<\/g><\/svg>$/);
    expect(faviconHref('coc-sheet')).toMatch(/^data:image\/svg\+xml,%3Csvg/);
    expect(faviconHref('coc-sheet')).not.toBe(faviconHref());
  });
});
