/** 「我的作品」的對話框（由 ProjectMenu 用到才載入）：現在的內容存一份、換成另一份、改名、更新、刪掉 */
import { FileText, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatBytes } from '@/core/files';
import { isQuotaError } from '@/core/image/store';
import {
  freeName,
  listWorks,
  removeWork,
  renameWork,
  saveWork,
  type Work,
} from '@/core/storage/works';
import { getTool } from '@/registry';
import { Button, IconButton } from './Button';
import { Dialog, useConfirm } from './Dialog';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

/** 現在的內容做成的專案檔 */
export interface ProjectPack {
  name: string;
  content: string | Uint8Array;
  /** 內容裡的標題（沒有就空字串） */
  title: string;
}
export interface WorksDialogProps {
  toolId: string;
  pack: () => Promise<ProjectPack | null>;
  /** 換上一份；回傳有沒有換成 */
  open: (file: File, name: string) => Promise<boolean>;
  openDisabled?: boolean;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
}

const THUMB = 160;
/**
 * 預覽區最大的那張畫布縮成小圖；沒有畫布、讀不到、整張空白（WebGL 畫完就清掉的）時沒有。
 */
async function pageThumb(): Promise<Blob | null> {
  try {
    const [src] = [...document.querySelectorAll<HTMLCanvasElement>('main canvas')]
      .map((c) => ({ c, box: c.getBoundingClientRect() }))
      .filter(({ c, box }) => c.width > 0 && c.height > 0 && box.width * box.height > 80 * 80)
      .sort((a, b) => b.box.width * b.box.height - a.box.width * a.box.height);
    if (!src) return null;
    const k = Math.min(1, THUMB / Math.max(src.c.width, src.c.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.c.width * k));
    c.height = Math.max(1, Math.round(src.c.height * k));
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src.c, 0, 0, c.width, c.height);
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    if (!data.some((v, i) => i % 4 === 3 && v > 0)) return null;
    return await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.8));
  } catch {
    return null;
  }
}

const when = (ms: number): string =>
  new Date(ms).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

function Thumb({ blob }: { blob: Blob | null }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return (
    <span className="checker flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border">
      {blob && url ? (
        <img src={url} alt="" className="max-h-full max-w-full object-contain" />
      ) : (
        <FileText aria-hidden className="size-6 text-muted" />
      )}
    </span>
  );
}

export function WorksDialog({
  toolId,
  pack,
  open,
  openDisabled,
  onClose,
  returnFocus,
}: WorksDialogProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const [works, setWorks] = useState<Work[] | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const refresh = useCallback(
    async () => setWorks(await listWorks(toolId).catch(() => [])),
    [toolId],
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);
  /* 小圖在對話框剛開的時候抓：預覽還是現在的樣子 */
  const thumb = useRef<Promise<Blob | null>>(null);
  thumb.current ??= pageThumb();

  /** 做一件事：做的時候按鈕停用，失敗時說明 */
  const run = async (failed: string, job: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await job();
    } catch (e) {
      toast({
        title: failed,
        description: isQuotaError(e)
          ? '瀏覽器的空間不夠，請先刪掉不要的作品。'
          : e instanceof Error
            ? e.message
            : undefined,
        tone: 'danger',
      });
    } finally {
      await refresh();
      setBusy(false);
    }
  };
  const store = (over?: Work) =>
    run('沒有存成', async () => {
      const p = await pack();
      if (!p) return;
      const zip = typeof p.content !== 'string';
      const file = new Blob([p.content as string | Uint8Array<ArrayBuffer>], {
        type: zip ? 'application/zip' : 'application/json',
      });
      const used = works?.map((w) => w.name) ?? [];
      const saved = await saveWork(toolId, {
        id: over?.id,
        name:
          over?.name ?? freeName(name.trim() || p.title || getTool(toolId)?.name || '作品', used),
        file,
        fileName: p.name,
        thumb: (await thumb.current) ?? null,
      });
      setName('');
      toast({ title: `已存好「${saved.name}」`, tone: 'success' });
    });
  const change = async (w: Work) => {
    const ok = await confirm({
      title: `換成「${w.name}」？`,
      description: '現在的內容會被取代。還要用的話，先按「存一份」。',
      confirmLabel: '換過去',
    });
    if (!ok) return;
    await run('沒有換成', async () => {
      if (await open(new File([w.file], w.fileName, { type: w.file.type }), w.name)) onClose();
    });
  };
  const update = async (w: Work) => {
    const ok = await confirm({
      title: `把「${w.name}」更新成現在的內容？`,
      description: `${when(w.at)} 存的那份會被蓋掉。`,
      confirmLabel: '更新',
    });
    if (ok) await store(w);
  };
  const remove = async (w: Work) => {
    const ok = await confirm({
      title: `刪掉「${w.name}」？`,
      description: '刪掉之後不能復原。',
      confirmLabel: '刪掉',
      danger: true,
    });
    if (ok) await run('沒有刪成', () => removeWork(toolId, w.id));
  };
  const rename = async () => {
    if (!editing) return;
    const next = editing.name.trim();
    const old = works?.find((w) => w.id === editing.id);
    setEditing(null);
    if (next && old && next !== old.name)
      await run('沒有改成', () => renameWork(toolId, old.id, next.slice(0, 80)));
  };
  return (
    <Dialog
      title="我的作品"
      description="同一個工具可以存好幾份，隨時換回來。只存在這個瀏覽器裡；要換電腦請用「存成專案檔」。"
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      size="md"
      returnFocus={returnFocus ?? null}
    >
      <div className="flex min-w-0 flex-col gap-4">
        <form
          className="flex min-w-0 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void store();
          }}
        >
          <TextInput
            aria-label="這份作品的名字"
            placeholder="名字（可以不填）"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-w-0 flex-1"
          />
          <Button type="submit" variant="primary" disabled={busy || works === null}>
            存一份
          </Button>
        </form>
        {works === null ? (
          <p role="status" className="m-0 text-center text-sm text-muted">
            正在讀取…
          </p>
        ) : works.length ? (
          <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="works">
            {works.map((w) => (
              <li
                key={w.id}
                className="flex min-w-0 items-center gap-3 rounded-md border border-border bg-surface-2 p-2"
              >
                <Thumb blob={w.thumb} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  {editing?.id === w.id ? (
                    <TextInput
                      autoFocus
                      aria-label="改名"
                      maxLength={80}
                      value={editing.name}
                      onChange={(e) => setEditing({ id: w.id, name: e.target.value })}
                      onBlur={() => void rename()}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing) return;
                        if (e.key === 'Enter') void rename();
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          e.stopPropagation();
                          setEditing(null);
                        }
                      }}
                    />
                  ) : (
                    <span className="truncate text-sm font-medium" title={w.name}>
                      {w.name}
                    </span>
                  )}
                  <span className="text-xs text-muted tabular-nums">
                    {when(w.at)}・{formatBytes(w.file.size)}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    size="sm"
                    disabled={busy || openDisabled}
                    aria-label={`換成「${w.name}」`}
                    onClick={() => void change(w)}
                  >
                    換成這份
                  </Button>
                  <IconButton
                    size="sm"
                    label={`把「${w.name}」更新成現在的內容`}
                    icon={<RefreshCw />}
                    disabled={busy}
                    onClick={() => void update(w)}
                  />
                  <IconButton
                    size="sm"
                    label={`改「${w.name}」的名字`}
                    icon={<Pencil />}
                    disabled={busy}
                    onClick={() => setEditing({ id: w.id, name: w.name })}
                  />
                  <IconButton
                    size="sm"
                    label={`刪掉「${w.name}」`}
                    icon={<Trash2 />}
                    disabled={busy}
                    onClick={() => void remove(w)}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-center text-sm text-muted">
            還沒有存過。現在的內容想留著、又想做另一個的時候，在這裡存一份。
          </p>
        )}
      </div>
    </Dialog>
  );
}
