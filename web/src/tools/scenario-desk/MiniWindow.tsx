/**
 * 小視窗：只有目前這一頁的卡片，浮在 CCFOLIA 上面按。
 * Chrome、Edge 的電腦版用「一直在最上面」的小視窗（Document Picture-in-Picture），其他瀏覽器開一般的小視窗。
 */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn, IconButton } from '@/ui';
import type { Outcome } from './actions';
import { CardButtons, CardMeta } from './blocks';
import { CARD_NAMES } from './model';
import { CARD_TINTS } from './palette';
import { stepPage, useDesk, useWork } from './store';
import { cardText, digest } from './text';

interface PictureInPicture {
  requestWindow(o: { width: number; height: number }): Promise<Window>;
}
const pip = (): PictureInPicture | undefined =>
  (window as Window & { documentPictureInPicture?: PictureInPicture }).documentPictureInPicture;

const SIZE = { width: 380, height: 620 };

function dress(win: Window): void {
  for (const el of document.head.querySelectorAll('style, link[rel="stylesheet"]')) {
    const copy = el.cloneNode(true) as HTMLElement;
    /* 新視窗的網址是 about:blank，相對路徑要換成完整的 */
    if (el instanceof HTMLLinkElement) (copy as HTMLLinkElement).href = el.href;
    win.document.head.append(copy);
  }
  const root = win.document.documentElement;
  root.lang = 'zh-Hant-TW';
  const theme = document.documentElement.dataset.theme;
  if (theme) root.dataset.theme = theme;
  win.document.title = '卡片';
}

export type OpenResult = 'open' | 'blocked';

export function useMiniWindow() {
  const [win, setWin] = useState<Window | null>(null);
  const open = useCallback(async (): Promise<OpenResult> => {
    if (win && !win.closed) {
      win.focus();
      return 'open';
    }
    let next: Window | null = null;
    try {
      next = (await pip()?.requestWindow(SIZE)) ?? null;
    } catch {
      /* 不給開時改用一般的小視窗 */
    }
    next ??= window.open('', '', `popup,width=${SIZE.width},height=${SIZE.height}`);
    if (!next) return 'blocked';
    dress(next);
    next.addEventListener('pagehide', () => setWin(null));
    setWin(next);
    return 'open';
  }, [win]);
  const close = useCallback(() => {
    win?.close();
    setWin(null);
  }, [win]);
  useEffect(() => {
    if (!win) return;
    /* 這一頁關掉時小視窗也沒有用了 */
    const bye = () => win.close();
    window.addEventListener('pagehide', bye);
    /* 主題跟著這一頁 */
    const watch = new MutationObserver(() => {
      const t = document.documentElement.dataset.theme;
      if (t) win.document.documentElement.dataset.theme = t;
      else delete win.document.documentElement.dataset.theme;
    });
    watch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => {
      window.removeEventListener('pagehide', bye);
      watch.disconnect();
    };
  }, [win]);
  return { win, open, close };
}

export function MiniWindow({ win }: { win: Window }) {
  return createPortal(<Mini win={win} />, win.document.body);
}

export function Mini({ win }: { win: Window }) {
  const pages = useWork((s) => s.data.pages);
  const here = useDesk((s) => s.page);
  const doc = useDesk((s) => s.docs[s.page]);
  const sent = useDesk((s) => s.sent);
  const [note, setNote] = useState<{ id: string; text: string; ok: boolean } | null>(null);
  const index = pages.findIndex((p) => p.id === here);
  const { cards } = digest(doc);
  useEffect(() => {
    if (!note?.ok) return;
    const t = setTimeout(() => setNote(null), 1800);
    return () => clearTimeout(t);
  }, [note]);
  const done = (id: string) => (o: Outcome) =>
    setNote({
      id,
      ok: o.ok,
      text: o.ok ? (o.how === 'copy' ? '已複製，到聊天欄貼上' : '已送到 Discord') : o.why,
    });
  return (
    <div className="flex h-dvh flex-col bg-bg text-fg">
      <header className="flex items-center gap-1 border-border border-b bg-surface px-2 py-1.5">
        <IconButton
          size="sm"
          variant="ghost"
          noTooltip
          label="上一頁"
          icon={<ChevronLeft />}
          disabled={index <= 0}
          onClick={() => stepPage(-1)}
        />
        <h1 className="min-w-0 flex-1 truncate text-center font-bold text-sm">
          {pages[index]?.title || '（沒有標題）'}
        </h1>
        <IconButton
          size="sm"
          variant="ghost"
          noTooltip
          label="下一頁"
          icon={<ChevronRight />}
          disabled={index === pages.length - 1}
          onClick={() => stepPage(1)}
        />
      </header>
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
        {cards.map((c) => (
          <li
            key={c.id}
            data-tint={CARD_TINTS[c.kind]}
            data-sent={!!sent[c.id]}
            className="sd-box px-2.5 py-2"
          >
            <div className="flex items-center gap-1">
              <span className="flex min-w-0 flex-1 flex-col">
                <strong className="truncate text-sm">{c.title || CARD_NAMES[c.kind]}</strong>
                <CardMeta card={c} />
              </span>
              <CardButtons card={c} win={() => win} onDone={done(c.id)} />
            </div>
            <p className="sd-body mt-1 line-clamp-3 whitespace-pre-line text-sm">
              {cardText(c.node)}
            </p>
            <p role="status" className={cn('text-xs', note?.ok ? 'text-success' : 'text-danger')}>
              {note?.id === c.id ? note.text : null}
            </p>
          </li>
        ))}
        {cards.length ? null : (
          <li className="p-4 text-center text-sm text-muted">這一頁沒有卡片。</li>
        )}
      </ul>
    </div>
  );
}
