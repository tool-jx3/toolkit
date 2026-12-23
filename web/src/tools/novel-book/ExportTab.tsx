/** 匯出：印刷設定、PDF、PNG */
import { useState } from 'react';
import { loadAssetBitmaps } from '@/core/assets';
import { mmToDots } from '@/core/paged/units';
import { ExportPanel, Field, Section, Segmented, Show, TextInput } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { type Book, pageLabel } from './book';
import { bookName, bookPdf, bookPng, DPI_CHOICES } from './exporting';
import { assets, imageIds, paperOf, tool } from './model';
import { readRange } from './range';
import { useBookCtx } from './useBook';

const F = createDocFields(tool);
type Scope = 'all' | 'page' | 'range';

const pagesOf = (b: Book, scope: Scope, page: number, range: string): number[] | null => {
  if (scope === 'all') return b.pages.map((_, i) => i);
  if (scope === 'page') return b.pages[page] ? [page] : null;
  return readRange(range, b.pages.length);
};

export function ExportTab() {
  const { book, page, fontLoading } = useBookCtx();
  const out = tool.use((d) => d.output);
  const [scope, setScope] = useState<Scope>('all');
  const [range, setRange] = useState('');
  const [dpi, setDpi] = useState('300');
  const [format, setFormat] = useState('pdf');
  const list = pagesOf(book, scope, page, range);
  const paper = paperOf(book.doc.page);
  const px = { w: mmToDots(paper.w, Number(dpi)), h: mmToDots(paper.h, Number(dpi)) };
  const bad = scope === 'range' && range.trim() && !list;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title="印刷" persistKey="novel-book:print">
        <F.Seg<'0' | '3' | '5'>
          label="出血"
          hint={
            out.bleed
              ? 'PDF 每邊多出這麼多，裁切的位置寫在檔案裡。'
              : '送印刷廠時多半要 3 mm；自己印、在螢幕上看用「沒有」。'
          }
          get={(d) => String(d.output.bleed) as '0' | '3' | '5'}
          set={(d, x) => {
            d.output.bleed = Number(x);
          }}
          options={[
            { value: '0', label: '沒有' },
            { value: '3', label: '3 mm' },
            { value: '5', label: '5 mm' },
          ]}
        />
        <F.Switch
          label="包含封面和封底"
          get={(d) => d.output.covers}
          set={(d, x) => {
            d.output.covers = x;
          }}
        />
        <F.Switch
          label="圖片轉成灰階"
          hint="內頁單色印刷時用。"
          get={(d) => d.output.gray}
          set={(d, x) => {
            d.output.gray = x;
          }}
        />
      </Section>
      <Section title="紙和字的顏色" persistKey="novel-book:colors">
        <F.Color
          label="紙"
          get={(d) => d.output.paper}
          set={(d, x) => {
            d.output.paper = x;
          }}
        />
        <F.Color
          label="字"
          get={(d) => d.output.ink}
          set={(d, x) => {
            d.output.ink = x;
          }}
        />
        <F.Switch
          label="匯出時也用這些顏色"
          hint="在螢幕上看的 PDF 可以打開；要印的話關著，匯出就是白紙黑字。"
          get={(d) => d.output.colors}
          set={(d, x) => {
            d.output.colors = x;
          }}
        />
      </Section>
      <ExportPanel
        headerShortcut
        formats={[
          {
            id: 'pdf',
            label: 'PDF',
            sized: false,
            description: '一頁一頁的書，字是真的文字。',
          },
          { id: 'png', label: 'PNG', sized: false, description: '一頁一張圖，好幾頁包成 ZIP。' },
        ]}
        settings={{ format, fps: 30, plays: 0, scale: 1, quantize: false }}
        onSettingsChange={(s) => setFormat(s.format)}
        resetKey={book}
        extra={
          <div className="flex min-w-0 flex-col gap-3">
            <Field label="哪幾頁">
              <Segmented<Scope>
                fullWidth
                value={scope}
                onValueChange={setScope}
                options={[
                  { value: 'all', label: '全部' },
                  { value: 'page', label: '這一頁' },
                  { value: 'range', label: '選幾頁' },
                ]}
              />
            </Field>
            <Show when={scope === 'range'}>
              <Field
                label="頁"
                hint={`從前面數第幾張，1 到 ${book.pages.length}。`}
                error={bad ? '寫成「3-10」或「1,4,8-12」。' : undefined}
              >
                <TextInput
                  value={range}
                  placeholder="1-10"
                  onChange={(e) => setRange(e.target.value)}
                />
              </Field>
            </Show>
            <Show when={format === 'png'}>
              <Field
                label="解析度"
                hint={`一頁 ${Math.round(px.w).toLocaleString('en-US')} × ${Math.round(px.h).toLocaleString('en-US')} px，不含出血。`}
              >
                <Segmented
                  fullWidth
                  value={dpi}
                  onValueChange={setDpi}
                  options={DPI_CHOICES.map((n) => ({ value: String(n), label: `${n} dpi` }))}
                />
              </Field>
            </Show>
          </div>
        }
        onExport={async (s, { signal, onProgress }) => {
          if (book.error) throw new Error(book.error);
          if (!book.pages.length) throw new Error('還沒有內容。先在「原稿」貼上小說。');
          if (fontLoading) throw new Error('字型還在下載，等一下再按一次。');
          const pages = pagesOf(book, scope, page, range);
          if (!pages?.length) throw new Error('要匯出的頁沒有填對。寫成「3-10」或「1,4,8-12」。');
          const progress = (done: number, total: number) => onProgress(done / total);
          const suffix =
            scope === 'all'
              ? ''
              : `-${pageLabel(pages[0])}${pages.length > 1 ? `-${pageLabel(pages[pages.length - 1])}` : ''}`;
          if (s.format === 'pdf') {
            const r = await bookPdf(book, pages, { signal, onProgress: progress });
            return {
              blob: new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }),
              fileName: `${bookName(book)}${suffix}.pdf`,
              details: [
                { label: '頁數', value: `${pages.length} 頁` },
                {
                  label: '紙張',
                  value: `${paper.w} × ${paper.h} mm${out.bleed ? `，出血 ${out.bleed} mm` : ''}`,
                },
                ...(r.missing
                  ? [{ label: '沒印出來的字', value: `${r.missing}（找不到有這些字的字型）` }]
                  : []),
              ],
            };
          }
          const images = await loadAssetBitmaps(assets, imageIds(book.doc));
          const r = await bookPng(book, pages, Number(dpi), images, {
            signal,
            onProgress: progress,
          });
          return {
            blob: r.blob,
            fileName: r.name,
            details: [
              { label: '張數', value: `${pages.length} 張` },
              { label: '每張', value: `${r.width} × ${r.height} px` },
            ],
          };
        }}
      />
    </div>
  );
}
