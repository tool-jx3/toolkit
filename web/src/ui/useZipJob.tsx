/**
 * 做一件要一陣子的打包（一整套圖、房間 ZIP）：進度、取消、完成後下載與通知。同時只做一件。
 * 2026-12-24 從 collage-set 搬出來，和 verdict-cutin 共用。
 *
 *   const zip = useZipJob();
 *   {zip.notice}
 *   <Button disabled={zip.busy} loading={zip.id === 'set'} onClick={() => void zip.run('set', async (p) => ({ bytes, name }))}>…</Button>
 */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { downloadBlob, safeFileName } from '@/core/files';
import { Button } from './Button';
import { Notice } from './Notice';
import { ProgressBar } from './ProgressBar';
import { useToast } from './Toast';

export interface ZipProgress {
  signal: AbortSignal;
  onProgress: (ratio: number, label: string) => void;
}
export interface ZipResult {
  bytes: Uint8Array;
  /** 檔名主體 */
  name: string;
  /** 做好了但要提醒的事 */
  note?: string;
}
export interface ZipJob {
  /** 正在做哪一件（沒有時 null） */
  id: string | null;
  busy: boolean;
  run: (id: string, job: (p: ZipProgress) => Promise<ZipResult>) => Promise<void>;
  /** 進度與取消；沒有在做時是 null */
  notice: ReactNode;
}
export function useZipJob(): ZipJob {
  const toast = useToast();
  const [state, setState] = useState<{ id: string; ratio: number; label: string } | null>(null);
  const ctl = useRef<AbortController | null>(null);
  /* 離開這一頁就停下來 */
  useEffect(() => () => ctl.current?.abort(), []);
  const run: ZipJob['run'] = async (id, job) => {
    if (ctl.current) return;
    const c = new AbortController();
    ctl.current = c;
    setState({ id, ratio: 0, label: '準備中' });
    try {
      const r = await job({
        signal: c.signal,
        onProgress: (ratio, label) => setState({ id, ratio, label }),
      });
      const name = `${safeFileName(r.name)}.zip`;
      downloadBlob(new Blob([r.bytes as BlobPart], { type: 'application/zip' }), name);
      toast({ title: `已下載 ${name}`, description: r.note, tone: r.note ? 'warning' : 'success' });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        toast({
          title: '匯出失敗',
          description: e instanceof Error ? e.message : undefined,
          tone: 'danger',
        });
    } finally {
      ctl.current = null;
      setState(null);
    }
  };
  return {
    id: state?.id ?? null,
    busy: state !== null,
    run,
    notice: state ? (
      <Notice
        tone="progress"
        action={
          <Button size="sm" onClick={() => ctl.current?.abort()}>
            取消
          </Button>
        }
      >
        <span className="flex min-w-0 flex-col gap-1.5">
          <span>{state.label}</span>
          <ProgressBar value={state.ratio} label="匯出進度" />
        </span>
      </Notice>
    ) : null,
  };
}
