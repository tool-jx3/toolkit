/**
 * 開啟 PDF：檢查 → 交給引擎（core/pdf 的 Worker）→ 一頁一頁讀文字的位置。
 * 讀好才換掉畫面上的那一份；讀到一半又開別的檔時，先前的作廢。
 */
import { createPdfClient, type PageText, PdfError, precheckSource } from '@/core/pdf';
import { looksJapanese, markRunningHeads, toSheet } from '@/core/pdf/reading/runs';
import { useReader } from './store';
import { S } from './strings';

let client: ReturnType<typeof createPdfClient> | null = null;
export function engine() {
  client ??= createPdfClient({ name: 'PDF 分欄閱讀器' });
  return client;
}

let turn = 0;

class CopyForbidden extends Error {}

function message(e: unknown): string {
  if (e instanceof CopyForbidden) return S.copyForbidden;
  return (e instanceof PdfError ? S.errors[e.kind] : undefined) ?? S.errorOther;
}

export async function openFile(file: File): Promise<void> {
  const mine = ++turn;
  const id = `book-${mine}`;
  const stale = () => mine !== turn;
  const set = useReader.setState;
  set({ loading: { done: 0, total: 0 }, error: null });
  try {
    await precheckSource(file).catch((e) => {
      throw e instanceof PdfError ? e : new PdfError('unreadable', String(e));
    });
    const { pages, copyAllowed } = await engine().open(id, file);
    /* 作者不允許複製：不讀內容 */
    if (!copyAllowed) throw new CopyForbidden();

    const texts: PageText[] = [];
    for (let page = 1; page <= pages && !stale(); page++) {
      texts.push(await engine().text(id, page));
      if (page % 5 === 0 || page === 1)
        set(stale() ? {} : { loading: { done: page, total: pages } });
    }
    if (stale()) {
      await engine().close(id);
      return;
    }
    const japanese = looksJapanese(texts);
    const sheets = texts.map((t, i) => toSheet(i + 1, t, japanese));
    markRunningHeads(sheets);
    const old = useReader.getState().book;
    set({
      book: { id, name: file.name, sheets },
      overrides: {},
      loading: null,
    });
    if (old) await engine().close(old.id);
  } catch (e) {
    void engine()
      .close(id)
      .catch(() => {});
    if (!stale()) set({ loading: null, error: message(e) });
  }
}
