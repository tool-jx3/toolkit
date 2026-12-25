/**
 * 劇本主持台：頁面階層、內文轉文字、送到 Discord、搜尋取代、流程圖、匯入（文字、Markdown、HTML、docx、
 * PDF 的標題、劇本排版台）、匯出（文字、Markdown、網頁、劇本排版台、劇本文字）。
 * @vitest-environment jsdom
 */
import { strToU8, zipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readRoomZip } from '@/ccfolia';
import type { PageLayout } from '@/core/pdf/reading/columns';
import {
  forPlayers,
  noteCards,
  toMarkdown,
  toRoomZip,
  toText,
  toTypesetter,
} from '@/tools/scenario-desk/exporting';
import { addPages, arrange, flowSvg, newNode } from '@/tools/scenario-desk/flow';
import { documentHtml } from '@/tools/scenario-desk/html';
import { levelsIn, roomFor, splitPages } from '@/tools/scenario-desk/importing';
import {
  ancestors,
  type Doc,
  fixDepths,
  indentPage,
  movePage,
  newPage,
  normalizeScenario,
  nudgePage,
  type Page,
  visiblePages,
} from '@/tools/scenario-desk/model';
import { readDocx, tintOf } from '@/tools/scenario-desk/read/docx';
import { readHtml } from '@/tools/scenario-desk/read/html';
import { headingSizes, pdfBlocks } from '@/tools/scenario-desk/read/pdf';
import { headingOf, readMarkdown, readText } from '@/tools/scenario-desk/read/plain';
import { isTypesetter, readTypesetter } from '@/tools/scenario-desk/read/typesetter';
import { sampleScenario } from '@/tools/scenario-desk/sample';
import { schema } from '@/tools/scenario-desk/schema';
import {
  findAll,
  findVariants,
  formFinder,
  replaceInDoc,
  replaceText,
} from '@/tools/scenario-desk/search';
import { copyTextOf, isWebhook, postDiscord } from '@/tools/scenario-desk/send';
import {
  blocksText,
  cardText,
  digest,
  docText,
  progressOf,
  splitMessage,
} from '@/tools/scenario-desk/text';
import { mdParse } from '@/tools/scenario-editor/model/md';

const text = (t: string, ...marks: NonNullable<Doc['marks']>): Doc => ({
  type: 'text',
  text: t,
  ...(marks.length ? { marks } : {}),
});
const para = (...xs: (string | Doc)[]): Doc => ({
  type: 'paragraph',
  content: xs.map((x) => (typeof x === 'string' ? text(x) : x)),
});
const card = (attrs: object, ...content: Doc[]): Doc => ({
  type: 'sendCard',
  attrs: { id: 'd1', kind: 'desc', title: '', speaker: '', channel: '', ...attrs },
  content,
});
const doc = (...content: Doc[]): Doc => ({ type: 'doc', content });
const page = (id: string, depth = 0, folded = false): Page => ({
  ...newPage(id, depth),
  id,
  folded,
});
const shape = (pages: readonly Page[]) => pages.map((p) => `${p.id}${p.depth}`).join(' ');
const ok = (blocks: Doc[]) => schema.nodeFromJSON(doc(...blocks)).check();

describe('頁面的階層', () => {
  const pages = [page('a'), page('b', 1), page('c', 2), page('d'), page('e', 1)];
  it('搬動時底下的頁一起走，不能搬進自己底下', () => {
    expect(shape(movePage(pages, 'b', 'd', 'after'))).toBe('a0 d0 e1 b0 c1');
    expect(shape(movePage(pages, 'd', 'a', 'before'))).toBe('d0 e1 a0 b1 c2');
    expect(shape(movePage(pages, 'd', 'b', 'inside'))).toBe('a0 b1 c2 d2 e3');
    expect(shape(movePage(pages, 'a', 'c', 'inside'))).toBe(shape(pages));
  });
  it('上下搬、縮進與退出', () => {
    expect(shape(nudgePage(pages, 'd', -1))).toBe('d0 e1 a0 b1 c2');
    expect(shape(nudgePage(pages, 'd', 1))).toBe(shape(pages));
    expect(shape(indentPage(pages, 'd', 1))).toBe('a0 b1 c2 d1 e2');
    expect(shape(indentPage(pages, 'b', -1))).toBe('a0 b0 c1 d0 e1');
    expect(shape(fixDepths([page('x', 3), page('y', 5)]))).toBe('x0 y1');
  });
  it('收合與路徑', () => {
    const folded = pages.map((p) => (p.id === 'a' ? { ...p, folded: true } : p));
    expect(visiblePages(folded).map((v) => v.page.id)).toEqual(['a', 'd', 'e']);
    expect(ancestors(pages, 2).map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('存檔的資料', () => {
  it('壞掉的欄位補成可以用的，不存在的連線拿掉', () => {
    const s = normalizeScenario({
      work: {
        pages: [{ id: 'a', title: 1, depth: 9 }, { id: 'a' }],
        nodes: [{ id: 'n', page: 'zzz' }],
        edges: [{ from: 'n', to: 'gone' }],
      },
      page: 'gone',
      sent: { x: 'no', y: 5 },
    });
    expect(s.work.pages[0]).toMatchObject({ id: 'a', depth: 0 });
    expect(new Set(s.work.pages.map((p) => p.id)).size).toBe(2);
    expect(s.work.nodes[0].page).toBeNull();
    expect(s.work.edges).toEqual([]);
    expect(s.work.channels.map((c) => c.name)).toEqual(['主要', '情報', '閒聊']);
    expect(s.page).toBe('a');
    expect(s.sent).toEqual({ y: 5 });
  });
  it('範例劇本的內文都放得進編輯器', () => {
    const s = sampleScenario();
    for (const d of Object.values(s.docs)) schema.nodeFromJSON(d).check();
    expect(normalizeScenario(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});

describe('卡片的文字', () => {
  const ruby = text('褪色', { type: 'ruby', attrs: { rt: 'ㄊㄨㄟˋ' } });
  const c = card({}, para('座椅是', ruby, '的。'), para(text('別*動', { type: 'bold' })));
  it('一般、不要注音、Discord 的寫法', () => {
    expect(cardText(c)).toBe('座椅是褪色（ㄊㄨㄟˋ）的。\n別*動');
    expect(cardText(c, { style: 'plain', ruby: 'drop' })).toBe('座椅是褪色的。\n別*動');
    expect(cardText(c, { style: 'discord', ruby: 'paren' })).toBe(
      '座椅是褪色（ㄊㄨㄟˋ）的。\n**別\\*動**',
    );
  });
  it('指令照原樣，不跳脫、不加名字', () => {
    const cmd = card({ kind: 'cmd' }, para('CCB<=50 【力*量】'));
    expect(cardText(cmd, { style: 'discord', ruby: 'paren' })).toBe('CCB<=50 【力*量】');
    const o = { nameInCopy: true, rubyInCopy: true };
    expect(copyTextOf(digest(doc(cmd)).cards[0], '何敏', o)).toBe('CCB<=50 【力*量】');
    expect(copyTextOf(digest(doc(c)).cards[0], '何敏', o)).toMatch(/^【何敏】\n座椅/);
  });
  it('清單、進度、字數', () => {
    const d = doc(
      card(
        { id: 'x' },
        { type: 'bulletList', content: [{ type: 'listItem', content: [para('名牌')] }] },
      ),
      card({ id: 'y' }, para('二')),
    );
    expect(cardText(digest(d).cards[0].node)).toBe('・名牌');
    expect(progressOf(d, { x: 1 })).toEqual({ done: 1, total: 2 });
    expect(digest(d).chars).toBe(3);
  });
});

describe('送到 Discord', () => {
  const hook = 'https://discord.com/api/webhooks/123/ab-C_d';
  afterEach(() => vi.unstubAllGlobals());
  it('認得 Webhook 網址', () => {
    expect(isWebhook(hook)).toBe(true);
    expect(isWebhook(`${hook}?thread_id=9`)).toBe(true);
    expect(isWebhook('https://discord.com.evil.example/api/webhooks/123/abc')).toBe(false);
    expect(isWebhook('http://discord.com/api/webhooks/123/abc')).toBe(false);
  });
  it('太長時切成好幾則，內容不少', () => {
    const long = `${'月台上只剩一盞燈。'.repeat(300)}`;
    const parts = splitMessage(long);
    expect(parts.length).toBe(2);
    expect(parts.every((p) => p.length <= 2000)).toBe(true);
    expect(parts.join('')).toBe(long);
    expect(splitMessage('😀'.repeat(1500)).join('')).toBe('😀'.repeat(1500));
  });
  it('帶名字與頭像、不通知所有人；太快時等一下再送', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 429, headers: { 'retry-after': '0.01' } }))
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    await postDiscord(hook, {
      text: '@everyone 你好',
      name: 'Clyde 車掌',
      avatar: 'https://x/y.png',
    });
    expect(fetch).toHaveBeenCalledTimes(2);
    const body = JSON.parse(fetch.mock.calls[1][1].body);
    expect(body).toEqual({
      content: '@everyone 你好',
      username: 'C-lyde 車掌',
      avatar_url: 'https://x/y.png',
      allowed_mentions: { parse: [] },
    });
  });
  it('失敗的原因', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
    await expect(postDiscord(hook, { text: 'a' })).rejects.toMatchObject({ kind: 'gone' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('x')));
    await expect(postDiscord(hook, { text: 'a' })).rejects.toMatchObject({ kind: 'network' });
  });
});

describe('搜尋與取代', () => {
  const d = doc(
    para('車', text('掌', { type: 'bold' }), '在等人。'),
    card({ title: '車掌的制服' }, para('名牌')),
  );
  it('粗體切開的字、標題都找得到，取代後樣式照舊', () => {
    const pages = [{ ...page('p'), title: '和車掌說話' }];
    expect(findAll(pages, { p: d }, '車掌').hits.length).toBe(3);
    const r = replaceInDoc(d, '車掌', '乘務員');
    expect(r?.count).toBe(2);
    expect(docText(r?.doc)).toContain('乘務員在等人。');
    expect(digest(r?.doc).cards[0].title).toBe('乘務員的制服');
    expect(replaceInDoc(d, '沒有', 'x')).toBeNull();
  });
  it('寫法不一致', () => {
    const v = findVariants(
      '台灣的月台，臺灣的雨。エレベーターとエレベータ。何敏、何小姐',
      '何敏 何小姐',
    );
    expect(v.map((x) => x.forms.map((f) => `${f.text}${f.count}`).join('/'))).toEqual([
      '何敏1/何小姐1',
      '台灣1/臺灣1',
      'エレベーター1/エレベータ1',
    ]);
  });
  it('統一寫法：只換清單上算到的，比較長的寫法、別的字裡面的不動', () => {
    const to = (t: string, from: string, word: string, group: string[]) =>
      replaceText(t, from, word, formFinder(group)).text;
    const lift = ['エレベーター', 'エレベータ'];
    expect(to('エレベーターとエレベータ', 'エレベータ', 'エレベーター', lift)).toBe(
      'エレベーターとエレベーター',
    );
    expect(to('Bob、BOB、Bobby', 'BOB', 'Bob', ['Bob', 'BOB'])).toBe('Bob、Bob、Bobby');
    const r = replaceInDoc(
      doc(para('エレベーター、エレベータ')),
      'エレベータ',
      'エレベーター',
      formFinder(lift),
    );
    expect(r?.count).toBe(1);
    expect(docText(r?.doc)).toContain('エレベーター、エレベーター');
  });
});

describe('流程圖', () => {
  it('照內文的連結連線，往右排，不重疊', () => {
    const pages = ['a', 'b', 'c'].map((id) => page(id));
    const r = addPages([], [], pages, (id) => (id === 'a' ? ['b', 'c'] : id === 'b' ? ['a'] : []));
    expect(r.edges.length).toBe(3);
    const at = (id: string) => r.nodes.find((n) => n.page === id) ?? newNode({ x: 0, y: 0 });
    expect(at('a').x).toBeLessThan(at('b').x);
    expect(at('b').x).toBe(at('c').x);
    expect(at('b').y).not.toBe(at('c').y);
    /* 再按一次不會多 */
    const again = addPages(r.nodes, r.edges, pages, () => ['b']);
    expect(again.nodes.length).toBe(3);
  });
  it('繞一圈的連線也排得出來；字會跳脫', () => {
    const ns = [1, 2].map((i) => ({ ...newNode({ x: 0, y: 0 }, null, `<${i}>`), id: `n${i}` }));
    const e = { label: '', dashed: false, both: false };
    const edges = [
      { ...e, id: 'x', from: 'n1', to: 'n2' },
      { ...e, id: 'y', from: 'n2', to: 'n1' },
    ];
    expect(arrange(ns, edges)[0].x).toBeLessThan(arrange(ns, edges)[1].x);
    expect(flowSvg(ns, edges, [], (id) => id)).toContain('&lt;1&gt;');
  });
});

describe('匯入文字', () => {
  it('認得章節與 ■，句子不算', () => {
    expect(headingOf('第三章　書庫')).toEqual({ level: 1, text: '第三章　書庫' });
    expect(headingOf('■ 地下室')).toEqual({ level: 2, text: '地下室' });
    expect(headingOf('第一次見面的時候')).toBeNull();
    expect(headingOf('第一章的結尾，他走了。')).toBeNull();
  });
  it('照標題分頁：開頭的字另外一頁，空的開頭不留', () => {
    const r = readText('前言\n\n第一章 開端\n下雨。\n■ 書庫\n倒了。\n第二章 結尾\n天亮。');
    expect(levelsIn(r.blocks)).toEqual([1, 2]);
    const parts = splitPages(r.blocks, 2, '霧港');
    expect(parts.map((p) => `${p.title}${p.depth}`)).toEqual([
      '霧港0',
      '第一章 開端0',
      '書庫1',
      '第二章 結尾0',
    ]);
    expect(blocksText(parts[2].blocks)).toBe('倒了。');
    expect(splitPages(r.blocks, 1, '霧港').length).toBe(3);
    expect(splitPages(r.blocks, 0, '霧港').length).toBe(1);
    /* 太多頁時全部數得出來，匯入的地方才說得出少了幾頁 */
    const many = readText(Array.from({ length: 1005 }, (_, i) => `■ 房間${i}\n字`).join('\n'));
    expect(splitPages(many.blocks, 2, '霧港')).toHaveLength(1005);
    expect(roomFor('new')).toBe(1000);
    expect(splitPages(readText('第一章\n下雨').blocks, 1, 'x').map((p) => p.title)).toEqual([
      '第一章',
    ]);
  });
  it('Markdown：標題、清單、表格、粗體；開頭的 YAML 不算', () => {
    const r = readMarkdown(
      '---\ntags: x\n---\n# 書庫\n**重要**\n\n- 一\n- 二\n\n|a|b|\n|-|-|\n|1|2|',
    );
    ok(r.blocks);
    expect(r.blocks.map((b) => b.type)).toEqual(['heading', 'paragraph', 'bulletList', 'table']);
    expect(r.blocks[1].content?.[0].marks?.[0].type).toBe('bold');
  });
  it('HTML：注音、螢光筆、內嵌的圖；程式與外部的圖不進來', () => {
    const r = readHtml(
      '<title>霧港</title><script>alert(1)</script><p onclick="x()"><ruby>褪色<rt>ㄊㄨㄟˋ</rt></ruby>的<mark>票</mark></p>' +
        '<img alt="圖一" src="https://example.com/a.png"><img alt="圖二" src="data:image/png;base64,AAAA">',
    );
    ok(r.blocks);
    expect(r.title).toBe('霧港');
    expect(docText(doc(...r.blocks))).toContain('褪色（ㄊㄨㄟˋ）的票');
    expect(JSON.stringify(r.blocks)).not.toContain('alert');
    expect(JSON.stringify(r.blocks)).toContain('"marker","attrs":{"color":"yellow"}');
    const tint = readHtml('<p><span data-tint="blue">藍</span><span data-marker="green">綠</span>');
    expect(JSON.stringify(tint.blocks)).toMatch(/"tint","attrs":{"color":"blue"}.*"color":"green"/);
    expect(r.blocks.find((b) => b.type === 'picture')?.attrs?.alt).toBe('圖二');
    expect([...r.pictures.values()][0].bytes.length).toBe(3);
    expect(r.notes[0]).toMatch(/^1 張圖/);
  });
});

const NS =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"';
function docx(body: string, extra: Record<string, Uint8Array> = {}): Uint8Array {
  return zipSync({
    'word/document.xml': strToU8(`<w:document ${NS}><w:body>${body}</w:body></w:document>`),
    'word/styles.xml': strToU8(
      `<w:styles ${NS}><w:style w:styleId="1"><w:name w:val="heading 1"/></w:style><w:style w:styleId="My"><w:name w:val="我的"/><w:basedOn w:val="1"/></w:style></w:styles>`,
    ),
    'word/numbering.xml': strToU8(
      `<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="decimal"/></w:lvl><w:lvl w:ilvl="1"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum><w:num w:numId="7"><w:abstractNumId w:val="0"/></w:num></w:numbering>`,
    ),
    'word/_rels/document.xml.rels': strToU8(
      '<Relationships><Relationship Id="rId1" Target="media/image1.png"/><Relationship Id="rId2" Target="https://example.com/"/></Relationships>',
    ),
    ...extra,
  });
}
const wp = (inner: string, pr = '') => `<w:p><w:pPr>${pr}</w:pPr>${inner}</w:p>`;
const wr = (t: string, pr = '') => `<w:r><w:rPr>${pr}</w:rPr><w:t>${t}</w:t></w:r>`;

describe('匯入 Word', () => {
  it('標題（含繼承的樣式）、粗體、顏色、注音、刪掉的字', () => {
    const r = readDocx(
      docx(
        wp(wr('第一幕'), '<w:pStyle w:val="1"/>') +
          wp(wr('書庫'), '<w:pStyle w:val="My"/>') +
          wp(
            wr('小心', '<w:b/><w:color w:val="C00000"/>') +
              wr('一般', '<w:b w:val="0"/>') +
              '<w:del><w:r><w:delText>不要</w:delText></w:r></w:del>' +
              '<w:r><w:ruby><w:rt><w:r><w:t>ㄊㄨㄟˋ</w:t></w:r></w:rt><w:rubyBase><w:r><w:t>褪</w:t></w:r></w:rubyBase></w:ruby></w:r>',
          ),
      ),
    );
    ok(r.blocks);
    expect(r.blocks.map((b) => b.type)).toEqual(['heading', 'heading', 'paragraph']);
    const [strong, plain, ruby] = r.blocks[2].content ?? [];
    expect(strong.marks?.map((m) => m.type).sort()).toEqual(['bold', 'tint']);
    expect(plain.marks).toBeUndefined();
    expect(ruby).toMatchObject({ text: '褪', marks: [{ type: 'ruby', attrs: { rt: 'ㄊㄨㄟˋ' } }] });
  });
  it('巢狀清單、表格、圖片、連結', () => {
    const num = (i: number) => `<w:numPr><w:ilvl w:val="${i}"/><w:numId w:val="7"/></w:numPr>`;
    const r = readDocx(
      docx(
        wp(wr('一'), num(0)) +
          wp(wr('細項'), num(1)) +
          wp(wr('二'), num(0)) +
          `<w:tbl><w:tr><w:tc>${wp(wr('名字'))}</w:tc><w:tc>${wp(wr('身分'))}</w:tc></w:tr><w:tr><w:tc>${wp(wr('何敏'))}</w:tc><w:tc>${wp('')}</w:tc></w:tr></w:tbl>` +
          wp('<w:r><w:drawing><a:blip r:embed="rId1"/></w:drawing></w:r>') +
          wp(`<w:hyperlink r:id="rId2">${wr('網站')}</w:hyperlink>`),
        { 'word/media/image1.png': new Uint8Array([1, 2, 3]) },
      ),
    );
    ok(r.blocks);
    expect(r.blocks.map((b) => b.type)).toEqual(['orderedList', 'table', 'picture', 'paragraph']);
    expect(blocksText([r.blocks[0]])).toBe('1. 一\n　・細項\n2. 二');
    expect(blocksText([r.blocks[1]])).toBe('名字｜身分\n何敏｜');
    expect(r.pictures.size).toBe(1);
    expect(r.blocks[3].content?.[0].marks?.[0].attrs?.href).toBe('https://example.com/');
  });
  it('顏色換成最接近的一色，黑灰白不算', () => {
    expect([
      tintOf('FF0000'),
      tintOf('ED7D31'),
      tintOf('0070C0'),
      tintOf('7030A0'),
      tintOf('333333'),
      tintOf('auto'),
    ]).toEqual(['red', 'orange', 'blue', 'purple', 'none', 'none']);
  });
});

describe('匯入 PDF', () => {
  it('比本文大的字當標題，最多三層', () => {
    const sizes = [
      { size: 10, chars: 900 },
      { size: 20, chars: 6 },
      { size: 14, chars: 8 },
      { size: 10.6, chars: 40 },
    ];
    expect(headingSizes(sizes)).toEqual([20, 14]);
    const line = (mainSize: number) => ({ mainSize }) as never;
    const layouts = [{ blocks: [{ lines: [line(20), line(10)] }] }] as unknown as PageLayout[];
    const ref = (n: number) => [{ page: 1, block: 0, line: n, start: 0, end: 1 }];
    const blocks = pdfBlocks(
      [
        { text: '書庫', before: '', lines: ref(0) },
        { text: `雨下了一整天。${'字'.repeat(40)}`, before: '\n', lines: ref(1) },
      ],
      layouts,
    );
    expect(blocks.map((b) => b.type)).toEqual(['heading', 'paragraph']);
  });
});

describe('和劇本排版台互通', () => {
  it('讀它的原稿：台詞、情報、表格、注音', () => {
    const raw = {
      tool: 'scenario-editor',
      data: {
        title: '霧港',
        pages: [],
        blocks: [
          { type: 'h1', text: '第一幕' },
          { type: 'desc', text: '｜褪色《ㄊㄨㄟˋ》的椅子\n第二行' },
          { type: 'dialog', text: '「請坐。」', sp: '何敏' },
          { type: 'dialog', text: '「快點。」', sp: '何敏' },
          { type: 'info', text: '名牌', lb: '制服' },
          {
            type: 'table',
            tbl: { rows: 1, ncol: 2, head: true, cb: { '0,0': [{ type: 'desc', text: 'a' }] } },
          },
          { type: 'toc' },
        ],
      },
    };
    expect(isTypesetter(raw)).toBe(true);
    expect(isTypesetter({ tool: 'scenario-desk' })).toBe(false);
    const r = readTypesetter(raw);
    ok(r.blocks);
    expect(r.blocks.map((b) => b.type)).toEqual([
      'heading',
      'paragraph',
      'paragraph',
      'sendCard',
      'sendCard',
      'sendCard',
      'table',
    ]);
    expect(r.speakers).toEqual([{ id: r.blocks[3].attrs?.speaker, name: '何敏' }]);
    expect(blocksText([r.blocks[1]])).toBe('褪色（ㄊㄨㄟˋ）的椅子');
  });
  it('貼過去會變成對應的書式', () => {
    const s = sampleScenario();
    const { blocks } = mdParse(toTypesetter(s), {
      skip: [],
      ho: new Set(),
      tpls: [],
    });
    const types = blocks.map((b) => b.type);
    for (const t of ['title', 'h1', 'h2', 'dialog', 'info', 'note', 'proc', 'table'])
      expect(types).toContain(t);
    expect(blocks.find((b) => b.type === 'dialog')?.sp).toBe('車掌・何敏');
    expect(blocks.some((b) => b.text.includes('｜褪色《ㄊㄨㄟˋ ㄙㄜˋ》'))).toBe(true);
  });
});

describe('匯出', () => {
  const s = sampleScenario();
  const o = { forPlayers: false, copy: true, images: new Map<string, string>() };
  it('文字與 Markdown', () => {
    expect(toText(s)).toContain('## 真相與人物\n\n【主持人專用】真相\n');
    expect(toMarkdown(s)).toContain('### 真相與人物');
    expect(toMarkdown(s)).toContain('| 名字 | 身分 | 怎麼演 |\n| --- | --- | --- |');
  });
  it('給玩家的版本沒有主持人專用、祕密、指令與流程圖', () => {
    const all = documentHtml(s, o);
    const safe = documentHtml(forPlayers(s), { ...o, forPlayers: true });
    for (const secret of ['三十年前的', '她看著你的手', 'CCB&lt;=50', '<svg']) {
      expect(all).toContain(secret);
      if (secret !== '三十年前的') expect(safe).not.toContain(secret);
    }
    expect(safe).not.toContain('最後一班的車掌');
    expect(toText(forPlayers(s))).not.toContain('最後一班的車掌');
  });
  it('網頁：真正的注音、頁面的連結、複製的文字；寫的字都跳脫', () => {
    const html = documentHtml(s, o);
    expect(html).toContain('<ruby>褪色<rp>（</rp><rt>ㄊㄨㄟˋ ㄙㄜˋ</rt>');
    const dom = new DOMParser().parseFromString(html, 'text/html');
    for (const a of dom.querySelectorAll('a[href^="#"]'))
      expect(dom.getElementById(a.getAttribute('href')?.slice(1) ?? '')).toBeTruthy();
    expect(dom.querySelectorAll('[data-copy]').length).toBe(14);
    const bad = { ...s, work: { ...s.work, title: '<img src=x onerror=alert(1)>' } };
    expect(documentHtml(bad, o)).not.toContain('<img src=x');
  });
  it('CCFOLIA 劇本文字：只追加，名稱是說話者，順序照頁面', async () => {
    const cards = noteCards(s, new Set(['line', 'info']), null);
    const { bytes, lost } = await toRoomZip(s, cards, 1_000_000);
    expect(lost).toBe(0);
    const room = readRoomZip(bytes);
    const { entities } = room.json as {
      entities: {
        room: object;
        notes: Record<string, { name: string; text: string; order: number }>;
      };
    };
    expect(entities.room).toEqual({});
    const notes = Object.values(entities.notes).sort((a, b) => a.order - b.order);
    expect(notes.length).toBe(cards.length);
    expect(notes[0]).toMatchObject({
      name: '車掌・何敏',
      text: '「末班車要開了。各位，請往裡面坐。」',
      order: 1000,
    });
    expect(notes[1].name).toBe('車掌的制服');
    expect(noteCards(s, new Set(['line']), s.work.pages[2].id).length).toBe(1);
  });
});
