/**
 * 劇本排版台的原稿（.json）→ 內文。只看它存的欄位，不用它的程式：
 * 標題變標題、對話變台詞卡片、情報與手冊變情報卡片、特殊區塊變檢定的框、注釋變提示的框。
 */
import { asArray, asNumber, asRecord } from '@/core/storage';
import type { Doc } from '../model';
import { str } from '../text';
import type { PictureSource, Read } from './html';

const RUBY = /[|｜]([^|｜《》\n]+)《([^《》\n]+)》/g;

/** 一行：注音換成標記，其他照原樣 */
function inline(line: string): Doc[] {
  const out: Doc[] = [];
  let at = 0;
  const push = (text: string, rt = '') => {
    if (text)
      out.push({ type: 'text', text, ...(rt ? { marks: [{ type: 'ruby', attrs: { rt } }] } : {}) });
  };
  for (const m of line.matchAll(RUBY)) {
    push(line.slice(at, m.index));
    push(m[1], m[2]);
    at = m.index + m[0].length;
  }
  push(line.slice(at));
  return out;
}

const paragraphs = (text: string): Doc[] =>
  text
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => ({ type: 'paragraph', content: inline(l) }));

const orEmpty = (list: Doc[]): Doc[] => (list.length ? list : [{ type: 'paragraph' }]);

const HEADS: Record<string, number> = {
  cover: 1,
  title: 1,
  h1: 1,
  subtitle: 2,
  scene: 2,
  h2: 2,
  h3: 3,
};

export const isTypesetter = (raw: unknown): boolean => {
  const r = asRecord(raw);
  return r.tool === 'scenario-editor' || (Array.isArray(r.blocks) && Array.isArray(r.pages));
};

export function readTypesetter(raw: unknown): Read {
  const outer = asRecord(raw);
  const data = outer.tool === 'scenario-editor' ? asRecord(outer.data) : outer;
  const pictures = new Map<string, PictureSource>();
  const speakers = new Map<string, string>();
  let lost = 0;

  const card = (kind: string, title: string, body: Doc[], speaker = ''): Doc => ({
    type: 'sendCard',
    attrs: { id: '', kind, title, speaker, channel: kind === 'info' ? 'info' : '' },
    /* 卡片裡只放文字與清單 */
    content: orEmpty(body.filter((b) => b.type === 'paragraph')),
  });
  const callout = (kind: string, title: string, body: Doc[]): Doc => ({
    type: 'callout',
    attrs: { kind, title, folded: false },
    content: orEmpty(body),
  });

  const table = (t: Record<string, unknown>): Doc[] => {
    const rows = asNumber(t.rows, 0, 0, 200);
    const cols = asNumber(t.ncol, 0, 0, 40);
    const cells = asRecord(t.cb);
    if (!rows || !cols) return [];
    return [
      {
        type: 'table',
        content: Array.from({ length: rows }, (_, r) => ({
          type: 'tableRow',
          content: Array.from({ length: cols }, (_, c) => ({
            type:
              (r === 0 && t.head !== false) || (c === 0 && t.rowhead) ? 'tableHeader' : 'tableCell',
            content: orEmpty(convert(cells[`${r},${c}`])),
          })),
        })),
      },
    ];
  };

  const one = (b: Record<string, unknown>): Doc[] => {
    const type = str(b.type);
    const text = str(b.text);
    const body = [...paragraphs(text), ...convert(b.kids)];
    const label = str(b.lb);
    if (HEADS[type]) {
      const line = text.replace(/\n+/g, ' ').trim();
      return line
        ? [{ type: 'heading', attrs: { level: HEADS[type] }, content: inline(line) }]
        : [];
    }
    switch (type) {
      case 'hr':
        return [{ type: 'horizontalRule' }];
      case 'dialog': {
        const name = str(b.sp).trim();
        if (name && !speakers.has(name)) speakers.set(name, `k-read-${speakers.size}`);
        return body.length ? [card('line', '', body, speakers.get(name) ?? '')] : [];
      }
      case 'info':
        return body.length ? [card('info', label, body)] : [];
      case 'handout': {
        const h = asRecord(b.ho);
        return [card('info', [str(h.no), str(h.ttl)].filter(Boolean).join(' '), body)];
      }
      case 'proc':
        return [callout('check', label, body)];
      case 'note':
        return [callout('tip', '', body)];
      case 'popup': {
        const p = asRecord(b.pop);
        const inner = Array.isArray(p.blocks) ? convert(p.blocks) : paragraphs(str(p.body));
        return [callout('fold', str(p.label), inner)];
      }
      case 'npc': {
        const n = asRecord(b.npc);
        const lines = [str(n.role), str(n.memo)].filter(Boolean).join('\n');
        return [callout('gm', str(n.name), paragraphs(lines))];
      }
      case 'table':
        return table(asRecord(b.tbl));
      case 'image': {
        const m = /^data:(image\/[\w.+-]+);base64,(.+)$/s.exec(str(b.img));
        if (!m) {
          if (b.img) lost++;
          return [];
        }
        const id = `picture-${pictures.size}`;
        const alt = str(b.cap);
        pictures.set(id, {
          bytes: Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)),
          type: m[1],
          name: alt,
        });
        return [{ type: 'picture', attrs: { asset: id, alt, width: 60 } }];
      }
      case 'flow':
        return body.length ? [callout('gm', '流程', body)] : [];
      case 'break':
      case 'colbr':
      case 'toc':
      case 'vr':
        return [];
      default:
        return body;
    }
  };
  const convert = (list: unknown): Doc[] => asArray(list).flatMap((b) => one(asRecord(b)));

  const blocks = convert(data.blocks);
  return {
    title: str(data.title),
    blocks,
    pictures,
    speakers: [...speakers].map(([name, id]) => ({ id, name })),
    notes: lost ? [`${lost} 張圖沒有存在原稿裡，沒有帶進來。`] : [],
  };
}
