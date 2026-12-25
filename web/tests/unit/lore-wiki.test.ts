/** 角色與世界觀維基：行內寫法、改標題、公開的範圍、讀檔、關係圖、CCFOLIA、分享連結、樣式的對比、自動儲存 */
import { describe, expect, it, vi } from 'vitest';
import { contrastRatio } from '@/core/color';
import { createDocTool, getSaveError } from '@/core/storage';
import { dbSave } from '@/core/storage/dbSave';
import { abilitiesHtml, readAbilities } from '@/tools/lore-wiki/blocks';
import { inkOn, layoutChart, tidyChart } from '@/tools/lore-wiki/chart';
import { inlineHtml, linksIn, renameLinks } from '@/tools/lore-wiki/inline';
import {
  CHART_SIZES,
  doc,
  h,
  KINDS,
  MAX,
  newChart,
  newEdge,
  newNode,
  newPage,
  newWiki,
  p,
  readBody,
  readPage,
  readWiki,
  row,
  THEMES,
  usedImages,
  type WikiDoc,
  walk,
} from '@/tools/lore-wiki/model';
import {
  backlinks,
  everything,
  excerpt,
  missingPages,
  published,
  renderWiki,
} from '@/tools/lore-wiki/render';
import { sampleWiki } from '@/tools/lore-wiki/sample';
import { pageFromCcfolia, pageLink, readLink, sharedPage } from '@/tools/lore-wiki/share';
import { themeSwatch, wikiCss } from '@/tools/lore-wiki/themes';

const hashOf = (url: string) => url.slice(url.indexOf('#'));
const wiki = (...titles: string[]): WikiDoc => ({
  ...newWiki(),
  pages: titles.map((t) => ({ ...newPage(t, 'chara', true), id: t })),
});
const htmlOf = (d: WikiDoc, id: string, o = everything) =>
  renderWiki(d, o).config.pages.find((x) => x.id === id)?.html ?? '';

describe('行內寫法', () => {
  const c = {
    link: (t: string) => (t === '晴' ? { id: 'q', title: '晴' } : null),
    missing: true,
  };
  it('連結、換字、還沒有的頁、遮字', () => {
    expect(inlineHtml('[[晴]]', c)).toBe('<a href="#p=q" data-go="p:q">晴</a>');
    expect(inlineHtml('[[晴|她]]', c)).toContain('>她</a>');
    expect(inlineHtml('[[海]]', c)).toContain('data-new="海"');
    expect(inlineHtml('[[海]]', { ...c, missing: false })).toBe('海');
    expect(inlineHtml('||其實是[[晴|她]]||', c)).toMatch(/class="mask".*data-go="p:q".*<\/span>/);
  });
  it('網頁的標籤都變成字', () => {
    const bad = '<img src=x onerror=1> [[<b>|"\'>]] ||<i>||';
    expect(inlineHtml(bad, c)).not.toMatch(/<(img|b|i)[ >]/);
  });
  it('找得到連到哪些標題', () => {
    expect(linksIn('[[晴]]和[[海|他]]、[一般]')).toEqual(['晴', '海']);
  });
});

describe('改標題', () => {
  it('首頁、資料表、內文、註腳、年表的連結一起改，顯示的字留著', () => {
    const d = wiki('晴', '海');
    d.about = '從[[晴]]開始';
    d.pages[1]!.info.rows = [row('朋友', '[[ 晴 ]]')];
    d.pages[1]!.body = doc(
      p('[[晴|她]]和[[晴天]]'),
      { type: 'paragraph', content: [{ type: 'note', attrs: { text: '見[[晴]]' } }] },
      { type: 'timeline', attrs: { rows: [{ when: '1', what: '[[晴]]來了' }] } },
    );
    expect(renameLinks(d, '晴', '陽')).toBe(5);
    const all = JSON.stringify(d);
    expect(d.about).toBe('從[[陽]]開始');
    expect(all).toContain('[[陽|她]]和[[晴天]]');
    expect(all).toContain('見[[陽]]');
    expect(all).toContain('[[陽]]來了');
  });
});

describe('可以寫連結的每個地方', () => {
  it('資料表的欄名、圖說、圖片說明也算：改標題、提到這一頁的、還沒有的頁都一致', () => {
    const d = wiki('晴', '海');
    const pg = d.pages[1]!;
    pg.info.on = true;
    pg.info.rows = [row('[[晴]]的朋友', '海')];
    pg.info.caption = '和[[晴]]';
    pg.body = doc(p('一'), { type: 'picture', attrs: { alt: '[[晴]]、[[島]]' } });
    expect(
      backlinks(d.pages)
        .get('晴')
        ?.map((x) => x.id),
    ).toEqual(['海']);
    expect(missingPages(d).map((x) => x.title)).toEqual(['島']);
    expect(renameLinks(d, '晴', '陽')).toBe(3);
    expect(JSON.stringify(pg)).not.toContain('[[晴');
  });
  it('只是讀的時候不會動到資料（凍結的也能讀）', () => {
    const freeze = (o: object): void => {
      Object.freeze(o);
      for (const v of Object.values(o)) if (v && typeof v === 'object') freeze(v);
    };
    const d = structuredClone(sampleWiki());
    freeze(d);
    expect(() => missingPages(d)).not.toThrow();
  });
});

describe('閱讀的內容', () => {
  it('標題編號、目錄、反向連結', () => {
    const d = { ...wiki('晴', '海'), numbers: true };
    d.pages[0]!.body = doc(h(1, '甲'), p('一'), h(2, '乙'), p('[[海]]'), h(1, '丙'), p('三'));
    const html = htmlOf(d, '晴');
    expect(html).toContain('class="toc"');
    expect(html).toContain('1.1');
    expect(htmlOf(d, '海')).toContain('data-go="p:晴"');
  });
  it('還沒有的頁：列得出來，建立之後就不見', () => {
    const d = wiki('晴');
    d.pages[0]!.body = doc(p('[[海]]、[[海]]、[[晴]]'));
    expect(missingPages(d).map((x) => x.title)).toEqual(['海']);
    d.pages.push(newPage('海', 'place'));
    expect(missingPages(d)).toEqual([]);
  });
  it('公開的網頁：不公開的頁、作者筆記、不公開的關係圖都不在裡面', () => {
    const d = wiki('晴', '兇手');
    d.pages[1]!.secret = true;
    d.pages[1]!.body = doc(p('藏屍體的地方'));
    d.pages[0]!.info.on = true;
    d.pages[0]!.info.rows = [row('朋友', '[[兇手|那個人]]')];
    d.pages[0]!.body = doc(p('看得到'), {
      type: 'panel',
      attrs: { kind: 'secret', title: '真相', sub: '', open: true, tint: 'none' },
      content: [p('只有作者知道')],
    });
    const hidden = { ...newChart('秘密的圖'), secret: true };
    const open = newChart('公開的圖');
    open.nodes = [newNode(0, 100, 100, '晴'), newNode(1, 400, 100, '兇手')];
    open.edges = [newEdge(open.nodes[0]!.id, open.nodes[1]!.id)];
    d.charts = [hidden, open];
    const out = JSON.stringify(renderWiki(d, published).config);
    expect(out).toContain('看得到');
    expect(out).toContain('那個人');
    expect(out).toContain('公開的圖');
    for (const t of ['兇手', '藏屍體的地方', '只有作者知道', '真相', '秘密的圖', 'data-new'])
      expect(out, t).not.toContain(t);
    /* 站內自己看的時候都有 */
    const mine = JSON.stringify(renderWiki(d, everything).config);
    for (const t of ['兇手', '只有作者知道', '秘密的圖']) expect(mine).toContain(t);
  });
  it('清單上的一句話不會露出遮住的字和作者筆記', () => {
    const x = newPage('晴', 'world', true);
    x.body = doc(
      { type: 'panel', attrs: { kind: 'secret' }, content: [p('作者才知道')] },
      p('她是||鬼||。'),
    );
    expect(excerpt(x)).not.toMatch(/鬼|作者才知道/);
  });
});

describe('讀檔', () => {
  it('範例讀進來一樣，只有一頁故意還沒寫', () => {
    const d = sampleWiki();
    expect(readWiki(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(missingPages(d).map((x) => x.title)).toEqual(['第十三座燈塔']);
    expect(new Set(d.pages.map((x) => x.id)).size).toBe(d.pages.length);
  });
  it('壞掉的內容補成可以用的', () => {
    for (const bad of [
      null,
      3,
      'x',
      [],
      { pages: 3 },
      { pages: [null, { title: 5 }], charts: [{}] },
    ]) {
      const d = readWiki(bad);
      expect(() => renderWiki(d, everything)).not.toThrow();
      expect(readWiki(d)).toEqual(d);
    }
  });
  it('不認得的節點、標記和連結網址不會留下來', () => {
    const body = readBody({
      type: 'doc',
      content: [
        { type: 'iframe', attrs: { src: 'https://example.com' } },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: '按我',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
            },
          ],
        },
      ],
    });
    const x = { ...newPage('晴', 'chara', true), id: '晴', body: body ?? doc() };
    const html = htmlOf({ ...newWiki(), pages: [x] }, '晴');
    expect(html).toContain('按我');
    expect(html).not.toMatch(/iframe|javascript:/);
  });
  it('頁數有上限', () => {
    const pages = Array.from({ length: MAX.pages + 5 }, (_, i) => ({ title: `${i}` }));
    expect(readWiki({ pages }).pages).toHaveLength(MAX.pages);
  });
  it('每一類都有範本，標題不重複', () => {
    for (const k of KINDS) {
      const x = newPage('新', k);
      const heads: string[] = [];
      walk(x.body, (n) => n.type === 'heading' && heads.push(n.content?.[0]?.text ?? ''));
      expect(new Set(heads).size).toBe(heads.length);
      expect(readPage(JSON.parse(JSON.stringify(x)))).toEqual(x);
    }
  });
});

describe('能力圖', () => {
  it('超過最高的值、不是數字的值都畫得出來', () => {
    const a = readAbilities({
      style: 'radar',
      max: 5,
      labels: ['a', 'b', 'c'],
      sets: [{ name: '', color: 'x', values: [9, 'q'] }],
    });
    expect(a.sets[0]!.values).toHaveLength(3);
    expect(abilitiesHtml(a)).not.toMatch(/NaN|undefined/);
  });
});

describe('關係圖', () => {
  it('排整齊：不疊在一起、不超出', () => {
    const c = newChart();
    c.nodes = Array.from({ length: 12 }, (_, i) => newNode(i, 50, 50, '', `人${i}`));
    const [w, hh] = CHART_SIZES[c.size];
    const at = tidyChart(c);
    expect(at).toHaveLength(12);
    for (const q of at) {
      expect(q.x).toBeGreaterThan(0);
      expect(q.x).toBeLessThan(w);
      expect(q.y).toBeGreaterThan(0);
      expect(q.y).toBeLessThan(hh);
    }
    for (const [i, a] of at.entries())
      for (const b of at.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(60);
  });
  it('自己連自己、疊在一起的兩個人都不會壞', () => {
    const c = newChart();
    c.nodes = [newNode(0, 100, 100, '', '甲'), newNode(1, 100, 100, '', '乙')];
    c.edges = [newEdge(c.nodes[0]!.id, c.nodes[1]!.id), newEdge(c.nodes[0]!.id, c.nodes[0]!.id)];
    const l = layoutChart(c, []);
    expect(l.nodes).toHaveLength(2);
    /* 算不出來的數字存成 JSON 會變成 null */
    expect(JSON.stringify([l.edges, l.nodes.map((n) => n.prims)])).not.toMatch(/null|NaN/);
  });
});

describe('從 CCFOLIA 的角色建立', () => {
  const base = { name: '林小滿', memo: 'HO1\n記者', initiative: 60 };
  it('狀態進資料表，參數變成能力圖，備註進內文', () => {
    const x = pageFromCcfolia({
      ...base,
      status: [{ label: 'HP', value: 12, max: 12 }],
      params: [
        { label: 'STR', value: '55' },
        { label: 'CON', value: '60' },
        { label: 'POW', value: '75' },
      ],
    } as never);
    expect(x.title).toBe('林小滿');
    expect(x.info.rows.map((r) => [r.label, r.value])).toContainEqual(['HP', '12 / 12']);
    const a = x.body.content?.find((n) => n.type === 'abilities');
    expect(a?.attrs).toMatchObject({
      max: 100,
      labels: ['STR', 'CON', 'POW'],
      sets: [{ values: [55, 60, 75] }],
    });
    expect(JSON.stringify(x.body)).toContain('記者');
    expect(readPage(x).body).toEqual(x.body);
  });
  it('參數不是數字時放進資料表', () => {
    const x = pageFromCcfolia({ ...base, params: [{ label: '流派', value: '劍' }] } as never);
    expect(x.info.rows.map((r) => r.label)).toContain('流派');
    expect(x.body.content?.some((n) => n.type === 'abilities')).toBe(false);
  });
});

describe('一頁的連結', () => {
  it('傳過去一樣，不帶作者筆記、關係圖與自己放的圖', () => {
    const x = sampleWiki().pages.find((y) => y.id === 'qing')!;
    x.info.image = { ...x.info.image!, id: 'mine-123' };
    x.body.content!.push({
      type: 'panel',
      attrs: { kind: 'secret', title: '真相', sub: '', open: true, tint: 'none' },
      content: [p('只有作者知道')],
    });
    const { url, tooLong } = pageLink(x, 'https://example.com/tools/lore-wiki/');
    expect(tooLong).toBe(false);
    const got = readLink(hashOf(url));
    if (typeof got === 'string') throw new Error(got);
    expect(got.title).toBe(x.title);
    expect(got.info.image).toBeNull();
    expect(got.id).not.toBe(x.id);
    expect(JSON.stringify(got)).not.toMatch(/只有作者知道|mine-123/);
    expect(got.body).toEqual(sharedPage(x).body);
  });
  it('別的 # 不管，壞掉的說打不開', () => {
    expect(readLink('#p=qing')).toBe('none');
    expect(readLink('#page=@@@')).toBe('broken');
  });
});

describe('樣式', () => {
  it.each(THEMES)('%s：字、連結、主色上的字都看得清楚', (t) => {
    const s = themeSwatch(t);
    expect(contrastRatio(s.ink, s.paper)).toBeGreaterThan(7);
    expect(contrastRatio(s.accent, s.paper)).toBeGreaterThan(4.5);
    expect(contrastRatio(inkOn(s.accent), s.accent)).toBeGreaterThan(3.6);
    const css = wikiCss('#x', { theme: t, accent: '', font: 'theme' });
    expect(css).not.toContain('&');
    expect(css.split('{').length).toBe(css.split('}').length);
  });
});

describe('圖', () => {
  it('列得出用到的圖，內建的圖不算自己的', () => {
    const d = sampleWiki();
    d.pages[0]!.cover.image = { ...d.pages[0]!.cover.image!, id: 'mine' };
    d.pages[0]!.cover.on = true;
    expect(usedImages(d)).toContain('mine');
  });
});

describe('自動儲存放在 IndexedDB', () => {
  it('讀不到資料庫時照樣能用，寫入會說失敗；讀好之前不寫', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const s = dbSave('lore-wiki-test');
    await s.setItem('', '{"範例":1}');
    expect(s.getItem()).toBeNull();
    await s.load();
    await expect(s.setItem('', '{}')).rejects.toThrow('IndexedDB');
    expect(s.getItem()).toBe('{}');
    vi.unstubAllGlobals();
  });
  it('背景寫入：寫完才算存好，失敗會記下來，之後成功就清掉', async () => {
    let end: [() => void, (e: Error) => void] = [() => {}, () => {}];
    const wrote: string[] = [];
    let loaded = false;
    const kept = JSON.stringify({ state: { data: { n: 7 } }, version: 1 });
    const tool = createDocTool({
      id: 'lore-wiki-bg',
      initial: () => ({ n: 1 }),
      normalize: (raw) => ({ n: Number((raw as { n?: number } | null)?.n ?? 1) }),
      save: {
        load: () => {
          loaded = true;
          return Promise.resolve();
        },
        getItem: () => (loaded ? kept : null),
        setItem: (_n, v) => {
          wrote.push(v);
          return new Promise((ok, no) => {
            end = [ok, no];
          });
        },
        removeItem: () => {},
        watch: () => {},
      },
    });
    expect(tool.now().n).toBe(1);
    await tool.ready;
    expect(tool.now().n).toBe(7);
    expect(wrote).toEqual([]);
    const change = (n: number) => {
      tool.edit((d) => {
        d.n = n;
      });
      tool.store.flushSave();
    };
    change(8);
    expect(wrote.at(-1)).toContain('"n":8');
    end[1](new Error('滿了'));
    await Promise.resolve();
    await Promise.resolve();
    expect(getSaveError('lore-wiki-bg')).toBeInstanceOf(Error);
    change(9);
    end[0]();
    await Promise.resolve();
    await Promise.resolve();
    expect(getSaveError('lore-wiki-bg')).toBeNull();
  });
});
