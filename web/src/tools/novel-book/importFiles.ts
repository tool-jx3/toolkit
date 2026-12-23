/** 選檔、拖放進來的稿子放進文件：TXT／MD 加在後面，原作的檔換掉整份（都可以復原） */
import { decodeText } from '@/core/files';
import { fromBiblio, isBiblio, splitChapters } from './importText';
import { CHAPTERS_MAX, newChapter, tool } from './model';

export interface ImportResult {
  title: string;
  description?: string;
  tone: 'success' | 'danger' | 'warning';
  /** 加進來的第一章（打開它） */
  open?: string;
}

const base = (name: string) => name.replace(/\.[^.]+$/, '');

export async function importFiles(files: readonly File[]): Promise<ImportResult> {
  const bad: string[] = [];
  const added: ReturnType<typeof newChapter>[] = [];
  let bookTitle = '';
  for (const f of files) {
    const { text } = decodeText(await f.arrayBuffer(), { fallbacks: ['big5', 'shift_jis'] });
    if (/\.json$/i.test(f.name)) {
      try {
        const raw: unknown = JSON.parse(text);
        if (!isBiblio(raw)) throw new Error();
        const doc = fromBiblio(raw);
        const pictures = Array.isArray((raw as { illustrations?: unknown }).illustrations);
        tool.replace(doc);
        return {
          title: `讀了 ${doc.chapters.length} 章和版面設定`,
          description: pictures ? '圖片要到「圖片」重新放一次。' : undefined,
          tone: 'success',
          open: doc.chapters[0]?.id,
        };
      } catch {
        bad.push(f.name);
        continue;
      }
    }
    if (!text.trim()) {
      bad.push(f.name);
      continue;
    }
    const r = splitChapters(text);
    bookTitle ||= r.title;
    /* 沒有章名的單獨一份：檔名當章名（好幾個檔一起放＝一個檔一章） */
    if (r.chapters.length === 1 && !r.chapters[0].title && files.length > 1)
      r.chapters[0].title = base(f.name);
    added.push(...r.chapters.map((c) => newChapter(c.title, c.body)));
  }
  if (!added.length)
    return {
      title: `讀不了「${bad.join('」「')}」`,
      description: '可以放 TXT、Markdown，和ビブリオPDF 存的 JSON。',
      tone: 'danger',
    };
  tool.edit((d) => {
    d.chapters = [...d.chapters.filter((c) => c.title.trim() || c.body.trim()), ...added].slice(
      0,
      CHAPTERS_MAX,
    );
    if (!d.title.trim() && bookTitle) d.title = bookTitle;
  });
  return {
    title: `加了 ${added.length} 章`,
    description: bad.length ? `讀不了「${bad.join('」「')}」。` : undefined,
    tone: bad.length ? 'warning' : 'success',
    open: added[0].id,
  };
}
