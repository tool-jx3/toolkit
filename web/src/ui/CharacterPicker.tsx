/** 「我的角色」的對話框（由 CharacterPickButton 用到才載入） */
import { UserRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { imageFile, type MyCharacter, readCharacters } from '@/core/characters';
import { getTool } from '@/registry';
import { Button } from './Button';
import { Dialog } from './Dialog';
import type { LazyDialogProps } from './LazyPick';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

export interface CharacterPick {
  /** 自己的工具 id：自己的角色不列 */
  tool: string;
  /** 挑了會帶什麼過來（對話框的說明） */
  fills: string;
  /** `file`＝立繪原圖，檔名是角色的名字；沒有圖時是 null */
  onPick: (c: MyCharacter, file: File | null) => void | Promise<void>;
  /** 一定要有圖的工具：沒有圖的不能挑 */
  needImage?: boolean;
  /** 挑完不關，可以接著挑下一位 */
  multiple?: boolean;
}
const about = (c: MyCharacter): string =>
  [
    c.job,
    c.height === null ? '' : `${c.height} cm`,
    c.stats.length ? `能力值 ${c.stats.length} 項` : '',
    c.from.map((t) => getTool(t)?.name).join('、'),
  ]
    .filter(Boolean)
    .join('・');

function Face({ who, onMissing }: { who: MyCharacter; onMissing: () => void }) {
  const [url, setUrl] = useState('');
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換人才重讀
  useEffect(() => {
    let made = '';
    let on = true;
    void imageFile(who).then((f) => {
      if (!on) return;
      if (f) {
        made = URL.createObjectURL(f);
        setUrl(made);
      } else if (who.image) onMissing();
    });
    return () => {
      on = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [who]);
  return (
    <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-surface-3 text-muted">
      {url ? (
        <img src={url} alt="" className="size-full object-cover object-top" />
      ) : (
        <UserRound aria-hidden className="size-5" />
      )}
    </span>
  );
}

export function CharacterPicker({
  title,
  tool,
  fills,
  onPick,
  needImage,
  multiple,
  onClose,
  returnFocus,
}: CharacterPick & LazyDialogProps) {
  const toast = useToast();
  const [all] = useState(() => readCharacters(tool));
  const [find, setFind] = useState('');
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const shown = useMemo(() => {
    const word = find.trim().toLowerCase();
    return all.filter((c) => `${c.name} ${c.player} ${c.job}`.toLowerCase().includes(word));
  }, [all, find]);
  const pick = async (c: MyCharacter) => {
    setBusy(true);
    try {
      await onPick(c, await imageFile(c));
      toast({ title: `「${c.name}」拿過來了`, tone: 'success', replace: true });
      if (!multiple) onClose();
    } catch {
      toast({ title: `「${c.name}」沒有拿過來`, tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      title={title}
      description={`在別的工具裡做過的角色，同名的合成一位。會帶：${fills}。`}
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      returnFocus={returnFocus ?? null}
      footer={multiple && all.length ? <Button onClick={onClose}>挑好了</Button> : undefined}
    >
      {all.length ? (
        <div className="flex min-w-0 flex-col gap-3">
          {all.length > 6 ? (
            <TextInput
              type="search"
              aria-label="找一位角色"
              placeholder="名字、玩家、職業"
              value={find}
              onChange={(e) => setFind(e.target.value)}
            />
          ) : null}
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="my-characters">
            {shown.map((c) => {
              const none = needImage && (!c.image || gone.has(c.id));
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-label={`用「${c.name}」`}
                    disabled={busy || none}
                    onClick={() => void pick(c)}
                    className="focus-visible:focus-ring flex w-full min-w-0 items-center gap-2.5 rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-left hover:bg-surface-3 disabled:opacity-60"
                  >
                    <Face who={c} onMissing={() => setGone((s) => new Set(s).add(c.id))} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex min-w-0 items-center gap-1.5 text-sm">
                        {c.color ? (
                          <span
                            aria-hidden
                            className="size-3 shrink-0 rounded-full border border-border"
                            style={{ background: c.color }}
                          />
                        ) : null}
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="truncate text-xs text-muted">
                        {none ? '沒有圖' : about(c)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {shown.length ? null : <p className="m-0 text-sm text-muted">沒有符合的角色。</p>}
        </div>
      ) : (
        <p className="m-0 text-sm text-muted">
          還沒有。在
          {['pc-roster', 'coc-sheet', 'relation-chart', 'height-board']
            .filter((t) => t !== tool)
            .map((t) => getTool(t)?.name)
            .join('、')}
          這些工具加過角色，這裡就會有。
        </p>
      )}
    </Dialog>
  );
}
