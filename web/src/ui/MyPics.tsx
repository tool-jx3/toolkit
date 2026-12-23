/** 「我的圖」的對話框（由 MyPicsButton 用到才載入）：放過的圖與做好的成品，點一張就用；可以留著、刪掉、關掉自動收 */
import { Pin, PinOff, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatBytes, matchesAccept } from '@/core/files';
import { keepPic, listPics, type MyPic, PICS_MAX, removePics, takePic } from '@/core/mine/pics';
import { setPicsState, usePicsState } from '@/core/mine/shelf';
import { getTool } from '@/registry';
import { Button, IconButton } from './Button';
import { cn } from './cn';
import { Dialog, useConfirm } from './Dialog';
import { Field } from './Field';
import { Segmented } from './Segmented';
import { useToast } from './Toast';
import { Toggle } from './Toggle';

export interface MyPicsProps {
  accept?: string;
  multiple?: boolean;
  onFile: (file: File) => void;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
}

type Show = 'all' | 'made' | 'put' | 'kept';
const SHOWS: readonly { value: Show; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'made', label: '做好的' },
  { value: 'put', label: '放過的' },
  { value: 'kept', label: '留著的' },
];
const EMPTY: Record<Show, string> = {
  all: '還沒有圖。在任何工具放一張圖或匯出成品，就會出現在這裡。',
  made: '還沒有做好的圖。在任何工具匯出、下載或複製圖片，就會出現在這裡。',
  put: '還沒有放過的圖。',
  kept: '還沒有留著的圖。按圖釘就不會被自動清掉。',
};
const passes = (p: MyPic, show: Show): boolean =>
  show === 'all' || (show === 'kept' ? p.kept : p.made === (show === 'made'));

function Thumb({ pic }: { pic: MyPic }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(pic.thumb);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [pic.thumb]);
  return (
    <span className="checker flex aspect-square w-full items-center justify-center overflow-hidden">
      {url ? <img src={url} alt="" className="max-h-full max-w-full object-contain" /> : null}
    </span>
  );
}

export function MyPics({ accept, multiple, onFile, onClose, returnFocus }: MyPicsProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const { off } = usePicsState();
  const [all, setAll] = useState<MyPic[] | null>(null);
  const [show, setShow] = useState<Show>('all');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => setAll(await listPics().catch(() => [])), []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const usable = useMemo(
    () => all?.filter((p) => !accept || matchesAccept({ name: p.name, type: p.type }, accept)),
    [all, accept],
  );
  const list = usable?.filter((p) => passes(p, show));
  const use = async (p: MyPic) => {
    if (busy) return;
    setBusy(true);
    try {
      onFile(await takePic(p));
      if (multiple) toast({ title: `已加入「${p.name}」`, tone: 'success' });
      else onClose();
    } catch {
      toast({ title: '這張圖已經不在了', tone: 'danger' });
      await removePics([p.id]).catch(() => {});
      await refresh();
    } finally {
      setBusy(false);
    }
  };
  const clear = async () => {
    const some = all?.filter((p) => !p.kept) ?? [];
    const ok = await confirm({
      title: `清掉 ${some.length} 張圖？`,
      description: '留著的不會清掉。已經放進各個工具裡的圖不受影響。',
      confirmLabel: '清掉',
      danger: true,
    });
    if (!ok) return;
    await removePics(some.map((p) => p.id)).catch(() => {});
    await refresh();
  };
  return (
    <Dialog
      title="我的圖"
      description={`在任何工具放過的圖、做好的成品，只存在這個瀏覽器裡。自動留最近 ${PICS_MAX} 張。`}
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      size="lg"
      returnFocus={returnFocus ?? null}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Field label="自動收進來" layout="inline">
            <Toggle checked={!off} onCheckedChange={(on) => setPicsState({ off: !on })} />
          </Field>
          <Button
            size="sm"
            icon={<Trash2 />}
            disabled={!all?.some((p) => !p.kept)}
            onClick={() => void clear()}
          >
            清掉沒有留著的
          </Button>
        </div>
      }
    >
      <div className="flex min-w-0 flex-col gap-3">
        <Segmented<Show>
          size="sm"
          className="self-start"
          aria-label="列出哪些圖"
          value={show}
          onValueChange={setShow}
          options={SHOWS}
        />
        {list === undefined ? (
          <p role="status" className="m-0 py-8 text-center text-sm text-muted">
            正在讀取…
          </p>
        ) : list.length ? (
          <ul
            className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2 p-0"
            data-testid="my-pics"
          >
            {list.map((p) => {
              const from = getTool(p.tool)?.name;
              return (
                <li
                  key={p.id}
                  className={cn(
                    'relative flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-2',
                    p.kept ? 'border-accent' : 'border-border',
                  )}
                >
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`用「${p.name}」`}
                    title={`${p.name}\n${p.width} × ${p.height}，${formatBytes(p.bytes)}`}
                    onClick={() => void use(p)}
                    className="focus-visible:focus-ring flex min-w-0 flex-col text-left hover:bg-surface-3"
                  >
                    <Thumb pic={p} />
                    <span className="flex w-full min-w-0 flex-col px-1.5 pt-1 text-xs">
                      <span className="truncate">{p.name}</span>
                      <span className="truncate text-muted">
                        {from ?? `${p.width} × ${p.height}`}
                      </span>
                    </span>
                  </button>
                  <div className="flex justify-end px-0.5 pb-0.5">
                    <IconButton
                      size="sm"
                      label={p.kept ? `不用留著「${p.name}」` : `留著「${p.name}」`}
                      icon={p.kept ? <PinOff /> : <Pin />}
                      pressed={p.kept}
                      onClick={() => void keepPic(p, !p.kept).then(refresh)}
                    />
                    <IconButton
                      size="sm"
                      label={`刪掉「${p.name}」`}
                      icon={<Trash2 />}
                      onClick={() => void removePics([p.id]).then(refresh)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="m-0 py-8 text-center text-sm text-muted">
            {usable?.length || !all?.length ? EMPTY[show] : '收著的圖都不是這裡能用的格式。'}
          </p>
        )}
      </div>
    </Dialog>
  );
}
