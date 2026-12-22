/**
 * 地點關係圖：清單的寫法（規格 3.4）——純文字逐字、Markdown 的跳脫、劇本排版台讀得懂（用它自己的 mdParse 讀回來）。
 */
import { describe, expect, it } from 'vitest';
import { editionOf } from '../../src/tools/point-map/edition';
import {
  buildListing,
  listingForEditor,
  listingMarkdown,
  listingText,
  pageListHtml,
} from '../../src/tools/point-map/listing';
import { blankDoc, type Doc, newPage, newPlace, newRoute } from '../../src/tools/point-map/model';
import { SAMPLES } from '../../src/tools/point-map/samples';
import { mdParse } from '../../src/tools/scenario-editor/model/md';

function sampleDoc(): Doc {
  const d = blankDoc('1F');
  d.title = '洞穴';
  d.pages[0].text = '入口很窄。';
  d.pages[0].memo = '下雨時會淹水';
  d.pages[0].places = [
    newPlace({
      id: 'a',
      name: '入口',
      text: '風從裡面吹出來。\n很冷。',
      memo: '有人的腳印',
      tags: ['要檢定'],
      people: [{ id: 'n', name: '蝙蝠', stats: 'HP 3' }],
    }),
    newPlace({ id: 'b', name: '淹水的洞穴' }),
    newPlace({ id: 'x', name: '' }),
  ];
  d.pages.push(newPage('地窖', { places: [newPlace({ id: 'c', name: '酒窖' })] }));
  d.pages.push(newPage('', { places: [newPlace({ id: 'e', name: '海邊' })] }));
  d.routes = [
    newRoute('a', 'b', { label: '爬行通道', way: 'go' }),
    newRoute('a', 'c', { kind: 'stairs', memo: '第三階會響' }),
    newRoute('b', 'e', { kind: 'secret' }),
  ];
  return d;
}

const gm = (d: Doc) => buildListing(editionOf(d, 'gm'));
const player = (d: Doc) => buildListing(editionOf(d, 'player'));

describe('純文字', () => {
  it('GM 版逐字', () => {
    expect(listingText(gm(sampleDoc()))).toBe(`洞穴（GM 版）

【1F】
入口很窄。
GM：下雨時會淹水

1 入口　［要檢定］
　風從裡面吹出來。
　很冷。
　GM：有人的腳印
　出沒：蝙蝠　HP 3
　→ 2 淹水的洞穴（爬行通道，單向，過去不能回來）
　↓ 4 酒窖（地窖，樓梯）
　　GM：第三階會響

2 淹水的洞穴
　← 1 入口（爬行通道，單向，只能從那邊過來）
　⇒ 5 海邊（第 3 頁，祕道，未公開）

3 （沒有名字）
　（沒有路線）

【地窖】

4 酒窖
　↑ 1 入口（1F，樓梯）
　　GM：第三階會響

【第 3 頁】

5 海邊
　⇒ 2 淹水的洞穴（1F，祕道，未公開）
`);
  });

  it('玩家版逐字', () => {
    expect(listingText(player(sampleDoc()))).toBe(`洞穴

【1F】
入口很窄。

1 入口
　風從裡面吹出來。
　很冷。
　→ 2 淹水的洞穴（爬行通道，單向，過去不能回來）
　↓ 4 酒窖（地窖，樓梯）

2 淹水的洞穴
　← 1 入口（爬行通道，單向，只能從那邊過來）

3 （沒有名字）

【地窖】

4 酒窖
　↑ 1 入口（1F，樓梯）

【第 3 頁】

5 海邊
`);
  });
});

describe('Markdown', () => {
  it('標題、引用、清單；寫的字裡的符號會跳脫，不會變成別的格式', () => {
    const d = sampleDoc();
    d.pages[0].places[0].text = '# 不是標題\n1. 不是清單\n*星號* _底線_ <b>';
    d.pages[0].places[0].name = '入口*';
    const md = listingMarkdown(gm(d));
    expect(md).toContain('# 洞穴（GM 版）\n\n## 1F\n\n入口很窄。\n\n> **GM**：下雨時會淹水');
    expect(md).toContain('### 1 入口\\*');
    expect(md).toContain('\\# 不是標題  \n1\\. 不是清單  \n\\*星號\\* \\_底線\\_ \\<b\\>');
    expect(md).toContain('- **出沒** 蝙蝠　HP 3\n- → 2 淹水的洞穴');
    expect(md).not.toMatch(/\n{3,}/);
  });
});

describe('劇本排版台的格式', () => {
  const read = (md: string) => mdParse(md, { skip: [], ho: new Set(), tpls: [] }).blocks;

  it('貼上之後：主標題、標題 1、標題 2、描述、注釋、表格、情報區塊', () => {
    const blocks = read(listingForEditor(gm(sampleDoc())));
    const types = blocks.map((b) => b.type);
    expect(types.slice(0, 5)).toEqual(['title', 'h1', 'desc', 'note', 'h2']);
    expect(blocks.filter((b) => b.type === 'h1').map((b) => b.text)).toEqual([
      '1F',
      '地窖',
      '第 3 頁',
    ]);
    expect(blocks.filter((b) => b.type === 'h2').map((b) => b.text)).toEqual([
      '1 入口　［要檢定］',
      '2 淹水的洞穴',
      '3 （沒有名字）',
      '4 酒窖',
      '5 海邊',
    ]);
    expect(types).toContain('table');
    const text = JSON.stringify(blocks);
    expect(text).toContain('→ 2 淹水的洞穴（爬行通道，單向，過去不能回來）');
    expect(text).toContain('蝙蝠');
  });

  it('寫的字像 markdown 或台詞時不會被拆成別的段落', () => {
    const d = sampleDoc();
    d.pages[0].places[0].text = '「別進來」\n\n# 牆上寫著\n:::note\n---';
    const blocks = read(listingForEditor(gm(d)));
    const i = blocks.findIndex((b) => b.type === 'h2');
    expect(blocks[i + 1].type).toBe('desc');
    expect(String(blocks[i + 1].text).replace(/\u200b/g, '')).toBe(
      '「別進來」\n# 牆上寫著\n:::note\n---',
    );
    expect(blocks[i + 2].type).toBe('note');
  });

  it('兩個範例都讀得回來，地點數一樣', () => {
    for (const s of SAMPLES)
      for (const who of ['gm', 'player'] as const) {
        const ed = editionOf(s.doc(), who);
        const n = ed.pages.reduce((k, p) => k + p.places.length, 0);
        const blocks = read(listingForEditor(buildListing(ed)));
        expect(blocks.filter((b) => b.type === 'h2')).toHaveLength(n);
        expect(blocks.filter((b) => b.type === 'h1')).toHaveLength(ed.pages.length);
      }
  });
});

describe('列印用的 HTML', () => {
  it('寫的字一律跳脫', () => {
    const d = sampleDoc();
    d.pages[0].places[0].name = '<img src=x>';
    d.pages[0].places[0].text = '<script>1</script>';
    const html = gm(d).pages.map(pageListHtml).join('');
    expect(html).not.toMatch(/<img|<script/);
    expect(html).toContain('&lt;img src=x&gt;');
  });
});
