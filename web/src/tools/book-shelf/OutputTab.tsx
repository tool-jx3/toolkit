/** 匯出：分享連結、書架圖、CSV、文字 */
import { FileSpreadsheet, Link2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { downloadText } from '@/core/files';
import { shareHashLength, shareTooLong } from '@/core/share';
import type { Picture } from '@/core/vector';
import { Button, Section, TextOutputPanel } from '@/ui';
import { PictureExport } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ShareLinkDialog } from '@/ui/InteractiveHtmlDialog';
import { booksCsv } from './csv';
import { type Book, KIND_LABEL, nameOf, tool } from './model';
import { encodeList, SHARE_MAX } from './share';
import { S } from './strings';

const F = createDocFields(tool);

export function listText(title: string, books: readonly Book[]): string {
  return [
    title.trim(),
    ...books.map(
      (b) =>
        `・${nameOf(b)}（${[b.system.trim(), KIND_LABEL[b.kind], b.wish ? '想買' : ''].filter(Boolean).join('、')}）`,
    ),
  ]
    .filter(Boolean)
    .join('\n');
}

export function OutputTab({ books, picture }: { books: readonly Book[]; picture: Picture }) {
  const all = tool.use((d) => d.books);
  const title = tool.use((d) => d.title);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const name = title.trim() || S.name;
  const url = useMemo(
    () =>
      open
        ? `${location.origin}${location.pathname}${location.search}${encodeList(title, books)}`
        : null,
    [open, title, books],
  );
  const tooLong = !!url && shareTooLong(url.slice(url.indexOf('#')), SHARE_MAX);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="書單" persistKey="book-shelf:out">
        <F.Text label="標題" maxLength={60} {...F.on('title')} />
        <p className="m-0 text-muted text-sm" data-testid="shelf-scope">
          分享、圖片和文字都是右邊清單上的 {books.length} 本，先用搜尋和篩選挑好。
        </p>
        <Button
          ref={button}
          variant="primary"
          icon={<Link2 />}
          disabled={!books.length}
          onClick={() => setOpen(true)}
        >
          分享書單
        </Button>
      </Section>
      <PictureExport current={{ name, picture }} disabled={books.length ? null : '清單上沒有書'} />
      <Section title="試算表" persistKey="book-shelf:csv">
        <Button
          icon={<FileSpreadsheet />}
          disabled={!all.length}
          onClick={() => downloadText(booksCsv(all), `${name}.csv`, 'text/csv;charset=utf-8')}
        >
          下載 CSV（全部 {all.length} 本）
        </Button>
        <p className="m-0 text-muted text-sm">
          價格、備註、借給誰都在裡面。在另一台裝置的「加書 → 貼上清單」放進去，會和那邊的書合併。
        </p>
      </Section>
      <TextOutputPanel title="文字版" text={books.length ? listText(title, books) : ''} />
      <ShareLinkDialog
        open={open}
        onOpenChange={setOpen}
        url={url}
        tooLong={tooLong}
        maxLength={SHARE_MAX}
        returnFocus={button.current}
        data-testid="shelf-share"
        strings={{
          title: '分享書單',
          lead: `${books.length} 本書的書名、系列、系統、類型，紙本或電子，是不是想買的。`,
          note: '內容都在連結裡，不經過伺服器。之後改了書架，要重新分享一次。',
          generating: '正在做連結…',
          tooLong: `書太多，連結放不下（${
            url ? shareHashLength(url.slice(url.indexOf('#'))).toLocaleString('en-US') : ''
          } 字，上限 ${SHARE_MAX.toLocaleString('en-US')} 字）。先用篩選挑一部分再分享。`,
          link: '連結',
          copy: '複製連結',
          copied: '已複製連結',
          count: (n, max) =>
            `內容 ${n.toLocaleString('en-US')} 字（上限 ${max.toLocaleString('en-US')} 字）`,
          open: '開啟連結',
        }}
      />
    </div>
  );
}
