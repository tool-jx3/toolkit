/**
 * 複製文字用的工具（顏文字、文字裝飾）共用：放得進外框的文字、可以點也可以直接複製的小卡、一排選項按鈕，
 * 以及「收藏與最近複製」（另外一份存檔，不跟著工具的復原；可以存成文字檔、讀回來）。
 */
import { Copy, Download, FolderOpen, Heart, Plus, X } from 'lucide-react';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { copyText, downloadText, pickFiles, readAsText } from '@/core/files';
import { asArray, asRecord, createDocTool } from '@/core/storage';
import { joinArts, splitArts, widestEm } from '@/core/textart';
import { Button, IconButton } from './Button';
import { cn, PRESSED_CLASS } from './cn';
import { Field } from './Field';
import { Section } from './Section';
import { Segmented } from './Segmented';
import { TextArea } from './TextInput';
import { useToast } from './Toast';

let ctx: CanvasRenderingContext2D | null | undefined;
/** 最寬的一行有幾 em：用這一頁的字型量；量不了（測試環境）用粗估的 */
function measureEm(text: string): number {
  if (ctx === undefined) {
    ctx = document.createElement('canvas').getContext('2d');
    if (ctx) ctx.font = `100px ${getComputedStyle(document.body).fontFamily}`;
  }
  const wide = Math.max(...text.split('\n').map((l) => ctx?.measureText(l).width ?? 0)) / 100;
  return Math.max(1, wide, ctx ? 0 : widestEm(text));
}
/**
 * 字級照最寬的一行縮，不換行；外框要有 `@container`。
 * 字型之後才載入時寬度會差一點，所以多留 8%。
 */
export const fitStyle = (text: string, max: number, min: number): CSSProperties => ({
  fontSize: `clamp(${min}px, calc(90cqw / ${(measureEm(text) * 1.08).toFixed(2)}), ${max}px)`,
});

/** 大的預覽 */
export function TextHero({
  text,
  max = 64,
  testId,
}: {
  text: string;
  max?: number;
  testId?: string;
}) {
  return (
    <div className="tk-desk @container flex min-h-52 min-w-0 items-center overflow-x-auto rounded-lg border border-border px-2 py-6">
      <output
        data-testid={testId}
        className="m-auto block select-all whitespace-pre text-left leading-tight"
        style={fitStyle(text, max, 9)}
      >
        {text}
      </output>
    </div>
  );
}

/** 一個可以點的小卡，右邊可以直接複製 */
export function TextCard({
  text,
  on,
  onPick,
  onCopy,
  extra,
}: {
  text: string;
  /** 就是現在這一個 */
  on: boolean;
  onPick: () => void;
  onCopy: () => void;
  extra?: ReactNode;
}) {
  return (
    <li
      className={cn(
        'flex min-w-0 items-stretch rounded-md border transition-colors',
        on ? PRESSED_CLASS : 'border-border bg-surface hover:border-accent',
      )}
    >
      <button
        type="button"
        onClick={onPick}
        aria-current={on || undefined}
        className="@container flex min-h-14 min-w-0 flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-md px-1 py-1.5 focus-visible:outline-2 focus-visible:outline-focus"
      >
        <span className="whitespace-pre text-left leading-tight" style={fitStyle(text, 17, 6)}>
          {text}
        </span>
      </button>
      <span className="flex shrink-0 flex-col justify-center">
        <IconButton
          label={`複製 ${text}`}
          icon={<Copy />}
          variant="ghost"
          size="sm"
          noTooltip
          onClick={onCopy}
        />
        {extra}
      </span>
    </li>
  );
}

/** 一排可以選的小按鈕（單選） */
export function Pills<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: readonly { value: V; label: string }[];
  onChange: (v: V) => void;
}) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <Button
          key={o.value}
          size="sm"
          pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </Button>
      ))}
    </fieldset>
  );
}
export const optionsOf = <V extends string>(ids: readonly V[], label: Record<V, string>) =>
  ids.map((value) => ({ value, label: label[value] }));

export const MAX_KEPT = 300;
export const MAX_RECENT = 40;
type View = 'kept' | 'recent';
export interface Shelf<T> {
  kept: T[];
  recent: T[];
}

/**
 * 收藏與最近複製。在模組最上層呼叫一次；`id` 用 `<工具 id>:shelf`，備份與存不進去的提醒才認得是哪個工具的。
 * `asItem` 整理讀回來的一筆，`fromText` 把文字檔裡的一段變成一筆。
 */
export function createTextShelf<T extends object>({
  id,
  fileName,
  textOf,
  asItem,
  fromText,
}: {
  id: string;
  fileName: string;
  textOf: (item: T) => string;
  asItem: (raw: unknown) => T;
  fromText: (text: string) => T;
}) {
  const unique = (list: readonly T[], max: number): T[] => {
    const seen = new Set<string>();
    const out: T[] = [];
    for (const x of list) {
      const t = textOf(x);
      if (!t || seen.has(t)) continue;
      seen.add(t);
      if (out.length < max) out.push(x);
    }
    return out;
  };
  const shelf = createDocTool<Shelf<T>>({
    id,
    initial: () => ({ kept: [], recent: [] }),
    normalize: (raw) => {
      const d = asRecord(raw);
      return {
        kept: unique(asArray(d.kept).map(asItem), MAX_KEPT),
        recent: unique(asArray(d.recent).map(asItem), MAX_RECENT),
      };
    },
  });

  function useCopy(): (item: T) => Promise<void> {
    const toast = useToast();
    return async (item) => {
      const text = textOf(item);
      const ok = await copyText(text).then(
        (v) => v !== false,
        () => false,
      );
      if (ok)
        shelf.edit((d) => {
          d.recent = unique([item, ...d.recent], MAX_RECENT);
        });
      toast(
        ok
          ? { title: '已複製', tone: 'success', replace: true }
          : { title: '複製失敗，瀏覽器擋住了剪貼簿', tone: 'danger' },
      );
    };
  }

  /** 預覽下面的「複製」「收藏」 */
  function Actions({ item, testId }: { item: T; testId: string }) {
    const text = textOf(item);
    const loved = shelf.use((d) => d.kept.some((x) => textOf(x) === text));
    const copy = useCopy();
    const toast = useToast();
    return (
      <>
        <Button
          variant="primary"
          size="lg"
          icon={<Copy />}
          data-testid={`${testId}-copy`}
          onClick={() => void copy(item)}
        >
          複製
        </Button>
        <Button
          size="lg"
          icon={<Heart className={loved ? 'fill-current' : undefined} />}
          pressed={loved}
          data-testid={`${testId}-keep`}
          onClick={() => {
            if (!loved && shelf.now().kept.length >= MAX_KEPT) {
              toast({ title: `最多收藏 ${MAX_KEPT} 個`, tone: 'warning' });
              return;
            }
            shelf.edit((d) => {
              d.kept = loved ? d.kept.filter((x) => textOf(x) !== text) : [item, ...d.kept];
            });
          }}
        >
          收藏
        </Button>
      </>
    );
  }

  /** 「收藏」分頁 */
  function Panel({
    current,
    onPick,
    testId,
    columns = 2,
  }: {
    /** 現在的文字（標出來） */
    current: string;
    onPick: (item: T) => void;
    testId: string;
    columns?: 1 | 2;
  }) {
    const [view, setView] = useState<View>('kept');
    const [paste, setPaste] = useState('');
    const { kept, recent } = shelf.use((d) => d);
    const copy = useCopy();
    const toast = useToast();
    const list = view === 'kept' ? kept : recent;
    const add = (text: string): boolean => {
      const next = splitArts(text).map(fromText);
      if (!next.length) {
        toast({ title: '裡面沒有文字', tone: 'warning' });
        return false;
      }
      const all = unique([...shelf.now().kept, ...next], Number.POSITIVE_INFINITY);
      const before = shelf.now().kept.length;
      shelf.edit((d) => {
        d.kept = all.slice(0, MAX_KEPT);
      });
      const added = shelf.now().kept.length - before;
      const left = all.length - MAX_KEPT;
      toast({
        title: added ? `加了 ${added} 個` : '這些都收藏過了',
        description: left > 0 ? `最多收藏 ${MAX_KEPT} 個，有 ${left} 個放不下。` : undefined,
        tone: left > 0 || !added ? 'warning' : 'success',
      });
      return true;
    };
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Segmented<View>
          aria-label="看哪一份"
          value={view}
          onValueChange={setView}
          fullWidth
          options={[
            { value: 'kept', label: `收藏（${kept.length}）` },
            { value: 'recent', label: `最近複製（${recent.length}）` },
          ]}
        />
        {list.length ? (
          <ul
            className={cn('m-0 grid list-none gap-1.5 p-0', columns === 2 && 'grid-cols-2')}
            data-testid={`${testId}-shelf`}
          >
            {list.map((x) => {
              const text = textOf(x);
              return (
                <TextCard
                  key={text}
                  text={text}
                  on={text === current}
                  onPick={() => onPick(x)}
                  onCopy={() => void copy(x)}
                  extra={
                    <IconButton
                      label={`拿掉 ${text}`}
                      icon={<X />}
                      variant="ghost"
                      size="sm"
                      noTooltip
                      onClick={() =>
                        shelf.edit((d) => {
                          d[view] = d[view].filter((y) => textOf(y) !== text);
                        })
                      }
                    />
                  }
                />
              );
            })}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted">
            {view === 'kept' ? '還沒有。按預覽下面的「收藏」就會放進來。' : '還沒有複製過。'}
          </p>
        )}
        <Section title="搬到別的裝置" persistKey={id} defaultOpen={false}>
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<Download />}
              disabled={!kept.length}
              data-testid={`${testId}-save`}
              onClick={() => downloadText(joinArts(kept.map(textOf)), fileName)}
            >
              收藏存成文字檔
            </Button>
            <Button
              icon={<FolderOpen />}
              onClick={async () => {
                const [file] = await pickFiles({ accept: '.txt,text/plain' });
                if (file) add(await readAsText(file));
              }}
            >
              讀文字檔
            </Button>
          </div>
          <Field label="貼上一串" hint="一行一個；有好幾行的，每個中間空一行。">
            <TextArea
              rows={3}
              value={paste}
              data-testid={`${testId}-paste`}
              onChange={(e) => setPaste(e.target.value)}
            />
          </Field>
          <Button
            icon={<Plus />}
            disabled={!paste.trim()}
            data-testid={`${testId}-paste-add`}
            onClick={() => {
              if (add(paste)) setPaste('');
            }}
          >
            加進收藏
          </Button>
        </Section>
      </div>
    );
  }

  return { shelf, useCopy, Actions, Panel };
}
