/** 匯出：文字、Markdown、給劇本排版台貼上的原稿、網頁、列印、CCFOLIA 的劇本文字 */
import {
  buildRoomZip,
  type CcfoliaNote,
  createAppendRoomData,
  createNote,
  newRoomEntityId,
  packRoomImage,
  type RoomImageFile,
} from '@/ccfolia';
import { readAsBytes, readAsDataUrl } from '@/core/files';
import { printPages } from '@/core/paged/print';
import { mdCell, mdHead, mdLabel, mdLines, mdPara } from '@/core/scenarioMarkdown';
import { documentCss, documentHtml, headHtml, pagesHtml } from './html';
import { CARD_NAMES, type CardKind, type Doc, type Page, type Scenario } from './model';
import { assets, imagesOf } from './storage';
import {
  blocksText,
  type CardRef,
  calloutAttrs,
  cardAttrs,
  cardText,
  digest,
  docText,
  kids,
  speakerOf,
} from './text';

/** 主持人專用的框、祕密與指令不給玩家看 */
export function forPlayers(s: Scenario): Scenario {
  const keep = (n: Doc): boolean => {
    if (n.type === 'callout') return calloutAttrs(n).kind !== 'gm';
    if (n.type === 'sendCard') return !['secret', 'cmd'].includes(cardAttrs(n).kind);
    return true;
  };
  const strip = (n: Doc): Doc =>
    n.content ? { ...n, content: n.content.filter(keep).map(strip) } : n;
  return {
    ...s,
    docs: Object.fromEntries(Object.entries(s.docs).map(([k, d]) => [k, strip(d)])),
  };
}

export function toText(s: Scenario): string {
  const { title, system, pages } = s.work;
  const parts = [[title, system].filter(Boolean).join('\n')];
  for (const p of pages) {
    const mark = '#'.repeat(p.depth + 1);
    parts.push(`${mark} ${p.title || '（沒有標題）'}`);
    const body = docText(s.docs[p.id]);
    if (body) parts.push(body);
  }
  return `${parts.join('\n\n')}\n`;
}

export function toMarkdown(s: Scenario): string {
  const { title, system, pages } = s.work;
  const parts = [`# ${mdHead(title)}`, system];
  for (const p of pages) {
    parts.push(`${'#'.repeat(Math.min(6, p.depth + 2))} ${mdHead(p.title) || '（沒有標題）'}`);
    /* 內文的標題往下接，不會比頁面的標題還大 */
    parts.push(
      docText(s.docs[p.id], { style: 'markdown', ruby: 'paren' }).replace(
        /^#{2,4} /gm,
        (h) => `${'#'.repeat(Math.min(6, h.length + p.depth))} `,
      ),
    );
  }
  return `${parts.filter(Boolean).join('\n\n')}\n`;
}

/* ---------- 劇本排版台 ---------- */

/** 劇本排版台自己的注音寫法 */
const RUBY_DOC = (n: Doc): Doc =>
  n.type === 'text' && n.text
    ? {
        ...n,
        text: n.marks?.reduce(
          (t, m) => (m.type === 'ruby' && m.attrs?.rt ? `｜${t}《${m.attrs.rt}》` : t),
          n.text,
        ),
        marks: n.marks?.filter((m) => m.type !== 'ruby'),
      }
    : n.content
      ? { ...n, content: n.content.map(RUBY_DOC) }
      : n;

/** 貼進劇本排版台就變成它的書式：台詞、情報、檢定、彈出視窗、表格 */
export function toTypesetter(s: Scenario): string {
  const { title, system, pages, speakers } = s.work;
  const fence = (name: string, label: string, body: string) => [
    `:::${name}${label ? `[${mdLabel(label)}]` : ''}`,
    ...mdLines(body),
    ':::',
    '',
  ];
  const block = (n: Doc): string[] => {
    const text = () => blocksText(kids(n), undefined, '\n');
    switch (n.type) {
      case 'heading':
        return [`### ${mdHead(blocksText(kids(n), undefined, '') || inlineOf(n))}`, ''];
      case 'horizontalRule':
        return ['---', ''];
      case 'sendCard': {
        const a = cardAttrs(n);
        if (a.kind === 'line')
          return fence('dialog', speakerOf(speakers, a.speaker)?.name ?? '', text());
        return fence('info', a.title || CARD_NAMES[a.kind], text());
      }
      case 'callout': {
        const a = calloutAttrs(n);
        if (a.kind === 'check') return fence('proc', a.title, text());
        if (a.kind === 'fold')
          return [`:::popup[${mdLabel(a.title || '補充')}]`, ...kids(n).flatMap(block), ':::', ''];
        return fence('note', a.title, text());
      }
      case 'table': {
        const rows = kids(n).map(
          (r) =>
            `|${kids(r)
              .map((c) => mdCell(blocksText(kids(c), undefined, ' ')))
              .join('|')}|`,
        );
        return [':::table', ...rows, ':::', ''];
      }
      case 'picture':
        return mdPara('', n.attrs?.alt ? `（圖：${n.attrs.alt}）` : '（圖）');
      default:
        return mdPara('', blocksText([n], undefined, '\n'));
    }
  };
  const out = [':::title', ...mdLines(title), ':::', ''];
  if (system) out.push(':::subtitle', ...mdLines(system), ':::', '');
  for (const p of pages) {
    out.push(`${p.depth ? '##' : '#'} ${mdHead(p.title) || '（沒有標題）'}`, '');
    out.push(...kids(RUBY_DOC(s.docs[p.id] ?? {})).flatMap(block));
  }
  return `${out.join('\n').trimEnd()}\n`;
}

const inlineOf = (n: Doc) =>
  kids(n)
    .map((t) => t.text ?? '')
    .join('');

/* ---------- 網頁與列印 ---------- */

async function imageUrls(s: Scenario): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const id of imagesOf(s)) {
    const blob = await assets.get(id).catch(() => undefined);
    if (blob) out.set(id, await readAsDataUrl(blob));
  }
  return out;
}

export async function toHtml(s: Scenario, players: boolean): Promise<string> {
  return documentHtml(s, { forPlayers: players, copy: true, images: await imageUrls(s) });
}

export async function printScenario(s: Scenario, players: boolean): Promise<void> {
  const o = { forPlayers: players, copy: false, images: await imageUrls(s) };
  await printPages({
    title: s.work.title,
    css: documentCss(true),
    pages: [headHtml(s, o) + pagesHtml(s, o)],
    size: { w: 210, h: 297 },
    pageMargin: '16mm',
  });
}

/* ---------- CCFOLIA 的劇本文字 ---------- */

export interface NoteCard {
  page: Page;
  card: CardRef;
}

/** 要放進去的卡片（空的不算） */
export function noteCards(
  s: Scenario,
  kinds: ReadonlySet<CardKind>,
  page: string | null,
): NoteCard[] {
  return s.work.pages
    .filter((p) => !page || p.id === page)
    .flatMap((p) => digest(s.docs[p.id]).cards.map((card) => ({ page: p, card })))
    .filter(({ card }) => kinds.has(card.kind) && cardText(card.node));
}

/**
 * 房間 ZIP：只追加劇本文字，不動房間原本的東西。
 * 名稱是送出時的發言者：有說話者用他的名字，沒有就用卡片的標題（再沒有就用頁面的標題，一覽裡才找得到）。
 */
export async function toRoomZip(
  s: Scenario,
  cards: readonly NoteCard[],
  now = Date.now(),
): Promise<{ bytes: Uint8Array<ArrayBuffer>; lost: number }> {
  const packed = new Map<string, RoomImageFile | null>();
  const notes: Record<string, CcfoliaNote> = {};
  const base = Math.floor(now / 1000);
  for (const [i, { page, card }] of cards.entries()) {
    const who = speakerOf(s.work.speakers, card.speaker);
    const id = who?.image;
    if (id && !packed.has(id)) {
      const blob = await assets.get(id).catch(() => undefined);
      packed.set(
        id,
        blob ? await packRoomImage(await readAsBytes(blob), blob.type).catch(() => null) : null,
      );
    }
    notes[newRoomEntityId()] = createNote({
      name: who?.name || card.title || page.title,
      text: cardText(card.node),
      iconUrl: (id && packed.get(id)?.name) || '',
      order: base + i,
    });
  }
  const files = [...packed.values()];
  const { bytes } = buildRoomZip(
    createAppendRoomData({ notes }),
    files.filter((f) => f !== null),
  );
  return { bytes, lost: files.filter((f) => !f).length };
}
