/** 匯入：認檔案 → 讀成一長串區塊 → 照標題分頁 → 放進新的劇本或目前這一份 */
import { addImageFile } from '@/core/assets';
import { decodeText, readAsBytes } from '@/core/files';
import { PdfError } from '@/core/pdf';
import { ProjectFileError } from '@/core/storage';
import { readBackup } from './library';
import {
  type Doc,
  fixDepths,
  LIMITS,
  newId,
  newPage,
  newScenario,
  type Page,
  type Scenario,
  type Speaker,
  subtree,
  TINTS,
} from './model';
import { BadDocx, readDocx } from './read/docx';
import { type Read, readHtml } from './read/html';
import { PdfRefused, readPdf } from './read/pdf';
import { readMarkdown, readText } from './read/plain';
import { isTypesetter, readTypesetter } from './read/typesetter';
import { schema } from './schema';
import { assets } from './storage';
import { addScenario, editWork, openPage, setDoc, useDesk, workNow } from './store';
import { blocksText, walk } from './text';

export const ACCEPT = '.pdf,.docx,.txt,.md,.markdown,.html,.htm,.json,.zip';

export type Opened =
  | { kind: 'text'; name: string; read: Read }
  | { kind: 'backup'; scenarios: Scenario[]; lost: number };

export class ImportError extends Error {}

const PDF_ERRORS: Partial<Record<PdfError['kind'], string>> = {
  'not-pdf': '這不是 PDF 檔案。',
  empty: '這是空的檔案。',
  'too-large': '檔案太大，這裡開不了。',
  password: '這個 PDF 有開啟密碼，這裡不能開啟。',
  'wrong-password': '這個 PDF 有開啟密碼，這裡不能開啟。',
  memory: '記憶體不夠，請關掉其他分頁再試一次。',
};

const startsWith = (b: Uint8Array, text: string) =>
  [...text].every((c, i) => b[i] === c.charCodeAt(0));

export async function openFile(
  file: File,
  onProgress: (done: number, total: number) => void = () => {},
  stopped: () => boolean = () => false,
): Promise<Opened> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const name = file.name.replace(/\.[^.]+$/, '');
  const text = (read: Read): Opened => {
    if (!blocksText(read.blocks).trim() && !read.pictures.size)
      throw new ImportError(
        ext === 'pdf'
          ? '這個 PDF 沒有文字資料，可能是掃描的圖片，這裡讀不出來。'
          : '這個檔案裡沒有內容。',
      );
    return { kind: 'text', name: read.title || name, read };
  };
  try {
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (ext === 'pdf' || startsWith(head, '%PDF'))
      return text(await readPdf(file, onProgress, stopped));
    if (startsWith(head, '{\\rtf'))
      throw new ImportError('讀不了 RTF，請用 Word 或 LibreOffice 另存成 docx 再匯入。');
    if (head[0] === 0xd0 && head[1] === 0xcf)
      throw new ImportError('這是舊的 Word 格式（doc），請另存成 docx 再匯入。');
    const bytes = await readAsBytes(file);
    if (startsWith(head, 'PK')) {
      if (ext !== 'docx') return { kind: 'backup', ...(await readBackup(bytes)) };
      return text(readDocx(bytes));
    }
    const decoded = decodeText(bytes, { fallbacks: ['big5', 'shift_jis'] }).text;
    if (ext === 'json') {
      const raw: unknown = JSON.parse(decoded);
      if (isTypesetter(raw)) return text(readTypesetter(raw));
      return { kind: 'backup', ...(await readBackup(bytes)) };
    }
    if (ext === 'html' || ext === 'htm') return text(readHtml(decoded));
    if (ext === 'md' || ext === 'markdown') return text(readMarkdown(decoded));
    return text(readText(decoded));
  } catch (e) {
    if (e instanceof ImportError) throw e;
    if (e instanceof ProjectFileError) throw new ImportError(e.message);
    if (e instanceof PdfRefused)
      throw new ImportError('這個 PDF 的作者不允許複製內容，所以不匯入。');
    if (e instanceof PdfError)
      throw new ImportError(PDF_ERRORS[e.kind] ?? '這個 PDF 讀不出來，檔案可能壞掉了。');
    if (e instanceof BadDocx) throw new ImportError('這個 Word 檔讀不出來，檔案可能壞掉了。');
    throw new ImportError('這個檔案讀不出來。');
  }
}

/* ---------- 分頁 ---------- */

export interface Part {
  title: string;
  depth: number;
  blocks: Doc[];
}

const levelOf = (b: Doc): number => (b.type === 'heading' ? Number(b.attrs?.level ?? 1) : 0);

/** 內文裡有哪幾層標題（由大到小） */
export const levelsIn = (blocks: readonly Doc[]): number[] =>
  [...new Set(blocks.map(levelOf))].filter(Boolean).sort();

/** 前 count 層的標題各開一頁；第一個標題之前的字另外一頁 */
export function splitPages(blocks: readonly Doc[], count: number, name: string): Part[] {
  const cut = levelsIn(blocks).slice(0, count);
  const parts: Part[] = [{ title: name, depth: 0, blocks: [] }];
  for (const b of blocks) {
    const depth = cut.indexOf(levelOf(b));
    const title =
      depth >= 0 ? blocksText([b]).replace(/^■\s*/, '').replace(/\s+/g, ' ').trim() : '';
    if (title) parts.push({ title: title.slice(0, LIMITS.name), depth, blocks: [] });
    else parts[parts.length - 1].blocks.push(b);
  }
  if (parts.length > 1 && !blocksText(parts[0].blocks).trim()) {
    const hasPicture = parts[0].blocks.some((b) => b.type === 'picture');
    if (!hasPicture) parts.shift();
  }
  return parts;
}

/* ---------- 放進劇本 ---------- */

/** 用到的圖存進圖片庫；傳回讀不了的張數 */
async function placePictures(parts: readonly Part[], read: Read): Promise<number> {
  const ids = new Map<string, string>();
  let bad = 0;
  for (const [id, p] of read.pictures) {
    try {
      const file = new File([p.bytes as Uint8Array<ArrayBuffer>], p.name || 'image', {
        type: p.type,
      });
      ids.set(id, (await addImageFile(assets, file, { maxSide: 1600 })).ref.id);
    } catch {
      bad++;
    }
  }
  for (const part of parts) {
    for (const b of part.blocks)
      walk(b, (n) => {
        if (n.type === 'picture')
          n.attrs = { ...n.attrs, asset: ids.get(String(n.attrs?.asset)) ?? '' };
      });
  }
  return bad;
}

/** 編輯器放不進去的組合（別的工具存的原稿）只留文字，不讓整頁變成空白 */
function fits(b: Doc): boolean {
  try {
    schema.nodeFromJSON(b).check();
    return true;
  } catch {
    return false;
  }
}

function docOf(blocks: readonly Doc[]): Doc {
  const content = blocks.flatMap((b) => (fits(b) ? [b] : readText(blocksText([b])).blocks));
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
}

/** 台詞的說話者：同名的用現有的，沒有的加進去 */
function matchSpeakers(parts: readonly Part[], read: Read, have: readonly Speaker[]): Speaker[] {
  const ids = new Map<string, string>();
  const added: Speaker[] = [];
  for (const s of read.speakers ?? []) {
    const known = have.find((h) => h.name === s.name);
    const id = known?.id ?? newId('k');
    ids.set(s.id, id);
    if (!known)
      added.push({
        id,
        name: s.name,
        tint: TINTS[1 + ((have.length + added.length) % (TINTS.length - 1))],
        image: null,
        avatar: '',
      });
  }
  for (const part of parts)
    for (const b of part.blocks)
      walk(b, (n) => {
        if (n.type !== 'sendCard') return;
        n.attrs = {
          ...n.attrs,
          id: newId('d'),
          speaker: ids.get(String(n.attrs?.speaker ?? '')) ?? '',
        };
      });
  return added;
}

export type Where = 'new' | 'here';
/** 還放得下幾頁 */
export const roomFor = (where: Where): number =>
  where === 'new' ? LIMITS.pages : Math.max(0, LIMITS.pages - workNow().pages.length);

export async function place(
  opened: Extract<Opened, { kind: 'text' }>,
  source: readonly Part[],
  where: Where,
): Promise<{ bad: number; pages: number }> {
  const parts = structuredClone(source.slice(0, roomFor(where))) as Part[];
  const bad = await placePictures(parts, opened.read);
  if (where === 'new') {
    const s = newScenario(opened.name.slice(0, LIMITS.name));
    const speakers = matchSpeakers(parts, opened.read, []);
    const pages = fixDepths(parts.map((p) => newPage(p.title, p.depth)));
    await addScenario({
      ...s,
      work: { ...s.work, pages, speakers },
      docs: Object.fromEntries(pages.map((p, i) => [p.id, docOf(parts[i].blocks)])),
      page: pages[0].id,
    });
    return { bad, pages: pages.length };
  }
  const work = workNow();
  const added = matchSpeakers(parts, opened.read, work.speakers);
  const i = Math.max(
    0,
    work.pages.findIndex((p) => p.id === useDesk.getState().page),
  );
  const base = work.pages[i].depth;
  const pages: Page[] = parts.map((p) => newPage(p.title, base + p.depth));
  pages.forEach((p, k) => {
    setDoc(p.id, docOf(parts[k].blocks));
  });
  editWork((d) => {
    d.pages.splice(subtree(work.pages, i)[1], 0, ...pages);
    d.pages = fixDepths(d.pages);
    d.speakers.push(...added);
  });
  if (pages[0]) openPage(pages[0].id);
  return { bad, pages: pages.length };
}
