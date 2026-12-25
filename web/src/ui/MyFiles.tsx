/** 「我的聲音」「剛才的日誌」…的對話框（由 MyFilesButton 用到才載入）：點一個就用；聲音可以試聽，可以留著、刪掉、關掉自動收 */
import { Pin, PinOff, Play, Square, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatBytes, matchesAccept } from '@/core/files';
import {
  FILES_KEEP,
  keepFileSet,
  listFiles,
  type MyFile,
  readFile,
  removeFiles,
  takeFiles,
} from '@/core/mine/files';
import { type FileKind, setFilesState, useFilesState } from '@/core/mine/shelf';
import { getTool } from '@/registry';
import { Button, IconButton } from './Button';
import { cn } from './cn';
import { Dialog, useConfirm } from './Dialog';
import { Field } from './Field';
import { useToast } from './Toast';
import { Toggle } from './Toggle';

export interface MyFilesProps {
  kind: FileKind;
  title: string;
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
}

const ABOUT: Record<FileKind, string> = {
  sound: '在任何工具放過、做好、錄過的聲音',
  log: '在任何工具讀過的日誌',
  motion: '在任何工具放過、做好的動作',
  model: '在任何工具放過、做好的 3D 模型',
  puzzle: '在謎題類的工具按過「下載 HTML」的謎題',
};
const nameOf = (set: readonly MyFile[]): string =>
  set.length > 1 ? `${set[0]!.name} 等 ${set.length} 個檔案` : set[0]!.name;
const when = (at: number): string =>
  new Date(at).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

/** 試聽：同時只放一個，關掉對話框就停 */
function usePreview() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const url = useRef('');
  const [on, setOn] = useState('');
  const stop = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = '';
    setOn('');
  }, []);
  useEffect(() => stop, [stop]);
  const play = async (f: MyFile) => {
    stop();
    url.current = URL.createObjectURL(await readFile(f));
    const a = new Audio(url.current);
    audio.current = a;
    a.onended = stop;
    setOn(f.id);
    await a.play();
  };
  return { on, play, stop };
}

export function MyFiles({
  kind,
  title,
  accept,
  multiple,
  onFiles,
  onClose,
  returnFocus,
}: MyFilesProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const { off } = useFilesState();
  const preview = usePreview();
  const [all, setAll] = useState<MyFile[][] | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => setAll(await listFiles(kind).catch(() => [])), [kind]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const usable = useMemo(
    () => all?.filter((set) => !accept || set.some((f) => matchesAccept(f, accept))),
    [all, accept],
  );
  const use = async (set: MyFile[]) => {
    if (busy) return;
    setBusy(true);
    preview.stop();
    try {
      onFiles(await takeFiles(set));
      if (multiple) toast({ title: `已加入「${nameOf(set)}」`, tone: 'success' });
      else onClose();
    } catch {
      toast({ title: '這個檔案已經不在了', tone: 'danger' });
      await removeFiles(set.map((f) => f.id)).catch(() => {});
      await refresh();
    } finally {
      setBusy(false);
    }
  };
  const clear = async () => {
    const some = all?.flat().filter((f) => !f.kept) ?? [];
    const ok = await confirm({
      title: `清掉 ${some.length} 個檔案？`,
      description: '留著的不會清掉。已經放進各個工具裡的不受影響。',
      confirmLabel: '清掉',
      danger: true,
    });
    if (!ok) return;
    await removeFiles(some.map((f) => f.id)).catch(() => {});
    await refresh();
  };
  return (
    <Dialog
      title={title}
      description={`${ABOUT[kind]}，只存在這個瀏覽器裡。自動留最近 ${FILES_KEEP[kind].max} 個。`}
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      returnFocus={returnFocus ?? null}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Field label="自動收進來" layout="inline">
            <Toggle
              checked={!off.includes(kind)}
              onCheckedChange={(on) =>
                setFilesState({ off: on ? off.filter((k) => k !== kind) : [...off, kind] })
              }
            />
          </Field>
          <Button
            size="sm"
            icon={<Trash2 />}
            disabled={!all?.flat().some((f) => !f.kept)}
            onClick={() => void clear()}
          >
            清掉沒有留著的
          </Button>
        </div>
      }
    >
      {usable === undefined ? (
        <p role="status" className="m-0 py-8 text-center text-sm text-muted">
          正在讀取…
        </p>
      ) : usable.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="my-files">
          {usable.map((set) => {
            const f = set[0]!;
            const name = nameOf(set);
            const kept = set.every((x) => x.kept);
            const from = getTool(f.tool)?.name;
            const size = formatBytes(set.reduce((n, x) => n + x.bytes, 0));
            const playing = preview.on === f.id;
            return (
              <li
                key={f.id}
                className={cn(
                  'flex min-w-0 items-center gap-1 rounded-md border bg-surface-2 pr-1',
                  kept ? 'border-accent' : 'border-border',
                )}
              >
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`用「${name}」`}
                  title={set.map((x) => x.name).join('\n')}
                  onClick={() => void use(set)}
                  className="focus-visible:focus-ring flex min-w-0 flex-1 flex-col rounded-md px-2.5 py-1.5 text-left hover:bg-surface-3"
                >
                  <span className="w-full truncate text-sm">{name}</span>
                  <span className="w-full truncate text-xs text-muted">
                    {[from, when(f.at), size].filter(Boolean).join('・')}
                  </span>
                </button>
                {kind === 'sound' ? (
                  <IconButton
                    size="sm"
                    label={playing ? '停止試聽' : `試聽「${name}」`}
                    icon={playing ? <Square /> : <Play />}
                    pressed={playing}
                    onClick={() =>
                      playing
                        ? preview.stop()
                        : void preview.play(f).catch(() => {
                            preview.stop();
                            toast({ title: '這個瀏覽器播不出這個格式', tone: 'warning' });
                          })
                    }
                  />
                ) : null}
                <IconButton
                  size="sm"
                  label={kept ? `不用留著「${name}」` : `留著「${name}」`}
                  icon={kept ? <PinOff /> : <Pin />}
                  pressed={kept}
                  onClick={() => void keepFileSet(set, !kept).then(refresh)}
                />
                <IconButton
                  size="sm"
                  label={`刪掉「${name}」`}
                  icon={<Trash2 />}
                  onClick={() => {
                    if (playing) preview.stop();
                    void removeFiles(set.map((x) => x.id)).then(refresh);
                  }}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 py-8 text-center text-sm text-muted">
          {all?.length ? '收著的都不是這裡能用的格式。' : '還沒有。放過或做好之後就會出現在這裡。'}
        </p>
      )}
    </Dialog>
  );
}
