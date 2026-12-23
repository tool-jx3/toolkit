/**
 * 密碼鎖：一道一道解開的鎖（數字、文字、方向、圖形、轉盤、圖案），匯出成玩家的 HTML。
 * 規格：docs/refactor/specs/lock-maker.md。
 */
import { Code2, Copy, Download, Eraser, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addImageFile, importAssetFiles, referencedAssetIds } from '@/core/assets';
import { copyText, downloadBlob, readAsDataUrl, safeFileName } from '@/core/files';
import { pageImageSaves } from '@/core/storage';
import { emblemName } from '@/core/vector/emblems';
import {
  Button,
  Field,
  ImageDrop,
  Notice,
  NumberInput,
  Section,
  Select,
  Tabs,
  useToast,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemGlyph, EmblemPicker } from '@/ui/EmblemPicker';
import { InteractiveHtmlDialog } from '@/ui/InteractiveHtmlDialog';
import { PickList, pickedIndex } from '@/ui/PickList';
import {
  ARROW_NAME,
  ARROWS,
  answerProblem,
  answerText,
  choices,
  DIAL_SIZE,
  KINDS,
  type LockKind,
} from './answers';
import { mountLocks } from './engine';
import {
  answerOf,
  buildConfig,
  buildHtml,
  firstProblem,
  gmText,
  htmlFileName,
  playCss,
  playLibs,
} from './exportHtml';
import {
  assets,
  LIMITS,
  type LockDef,
  type LocksDoc,
  lockName,
  MAX_LOCKS,
  newLock,
  THEMES,
  tool,
} from './model';
import { KIND_INFO, S, THEME_LABEL } from './strings';

const F = createDocFields(tool);
const lockOf = (d: LocksDoc, id: string) => d.locks.find((l) => l.id === id);
const editLock = (id: string, fn: (l: LockDef) => void) =>
  tool.edit((d) => {
    const l = lockOf(d, id);
    if (l) fn(l);
  });
const setAnswer = (id: string, kind: LockKind, v: string) =>
  editLock(id, (l) => {
    l.answers[kind] = v;
  });

/* ---------- 答案 ---------- */

/** 按順序的答案（方向、圖案）：按鈕加一個，另外兩顆退一格、清掉 */
function SequenceButtons({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" disabled={!value.length} onClick={() => onChange(value.slice(0, -1))}>
        退一個
      </Button>
      <Button size="sm" icon={<Eraser />} disabled={!value.length} onClick={() => onChange([])}>
        清掉
      </Button>
    </div>
  );
}

const PAD_BUTTON =
  'flex items-center justify-center rounded-md border border-border-strong bg-input transition-colors hover:border-accent disabled:opacity-50';

function ArrowsAnswer({ lock }: { lock: LockDef }) {
  const seq = [...lock.answers.arrows];
  const set = (v: string[]) => setAnswer(lock.id, 'arrows', v.join(''));
  return (
    <Field label="答案" hint="照順序按，最多 12 個。">
      <div className="flex min-w-0 flex-col gap-2">
        <output className="text-sm" data-testid="lock-answer">
          {answerText(answerOf(lock)) || '（還沒有）'}
        </output>
        <div className="flex flex-wrap gap-2">
          {ARROWS.map((c) => (
            <button
              key={c}
              type="button"
              className={`${PAD_BUTTON} h-10 min-w-12 px-3 text-sm`}
              disabled={seq.length >= 12}
              onClick={() => set([...seq, c])}
            >
              {ARROW_NAME[c]}
            </button>
          ))}
        </div>
        <SequenceButtons value={seq} onChange={set} />
      </div>
    </Field>
  );
}

function PatternAnswer({ lock }: { lock: LockDef }) {
  const seq = lock.answers.pattern.split(',').filter(Boolean);
  const set = (v: string[]) => setAnswer(lock.id, 'pattern', v.join(','));
  const xy = (n: string): [number, number] => [
    (Number(n) % 3) * 56 + 24,
    Math.floor(Number(n) / 3) * 56 + 24,
  ];
  return (
    <Field label="答案" hint="照順序點，至少 3 個點；玩家從哪一頭開始連都算對。">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="relative size-40">
          <svg viewBox="0 0 160 160" aria-hidden="true" className="absolute inset-0 text-accent">
            <polyline
              points={seq.map((n) => xy(n).join(',')).join(' ')}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity="0.45"
            />
          </svg>
          {Array.from({ length: 9 }, (_, i) => {
            const at = seq.indexOf(String(i));
            const [x, y] = xy(String(i));
            return (
              <button
                key={`dot-${x}-${y}`}
                type="button"
                aria-label={`第 ${i + 1} 個點${at >= 0 ? `，第 ${at + 1} 個連` : ''}`}
                aria-pressed={at >= 0}
                className={`${PAD_BUTTON} absolute size-10 rounded-full text-sm ${at >= 0 ? 'border-accent font-bold text-accent' : ''}`}
                style={{ left: x - 20, top: y - 20 }}
                onClick={() => {
                  if (at >= 0) {
                    set(seq.slice(0, at));
                    return;
                  }
                  /* 直直跨過中間的點：玩家連的時候中間那點也會算進去 */
                  const last = Number(seq[seq.length - 1] ?? Number.NaN);
                  const mid = (last + i) / 2;
                  const over =
                    seq.length > 0 &&
                    Math.abs((last % 3) - (i % 3)) % 2 === 0 &&
                    Math.abs(Math.floor(last / 3) - Math.floor(i / 3)) % 2 === 0;
                  set([
                    ...seq,
                    ...(over && !seq.includes(String(mid)) ? [String(mid)] : []),
                    String(i),
                  ]);
                }}
              >
                {at >= 0 ? at + 1 : ''}
              </button>
            );
          })}
        </div>
        <SequenceButtons value={seq} onChange={set} />
      </div>
    </Field>
  );
}

function DialAnswer({ lock }: { lock: LockDef }) {
  const nums = lock.answers.dial.split(',').filter(Boolean).map(Number);
  const set = (v: number[]) => setAnswer(lock.id, 'dial', v.join(','));
  return (
    <>
      {nums.map((n, i) => (
        <Field
          // biome-ignore lint/suspicious/noArrayIndexKey: 第幾個就是它的身分
          key={i}
          label={`第 ${i + 1} 個：往${i % 2 ? '左' : '右'}轉到`}
        >
          <NumberInput
            min={0}
            max={DIAL_SIZE - 1}
            value={n}
            onChange={tool.gesture.live((v: number) => set(nums.map((x, j) => (j === i ? v : x))))}
            onCommit={tool.gesture.commit}
          />
        </Field>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          icon={<Plus />}
          disabled={nums.length >= 5}
          onClick={() => set([...nums, 10])}
        >
          加一個數字
        </Button>
        <Button size="sm" disabled={nums.length <= 2} onClick={() => set(nums.slice(0, -1))}>
          少一個
        </Button>
      </div>
    </>
  );
}

function SymbolsAnswer({ lock }: { lock: LockDef }) {
  const seq = lock.answers.symbols.split(',').filter(Boolean);
  const set = (v: string[]) => setAnswer(lock.id, 'symbols', v.join(','));
  return (
    <>
      <Field label="答案" hint="照順序按，最多 8 個；同一個可以按好幾次。">
        <div className="flex min-w-0 flex-col gap-2">
          <output className="text-sm" data-testid="lock-answer">
            {answerText(answerOf(lock)) || '（還沒有）'}
          </output>
          <div className="grid w-fit grid-cols-3 gap-2">
            {lock.symbols.map((id) => (
              <button
                key={id}
                type="button"
                title={emblemName(id)}
                aria-label={`按「${emblemName(id)}」`}
                className={`${PAD_BUTTON} size-12`}
                disabled={seq.length >= 8}
                onClick={() => set([...seq, id])}
              >
                <EmblemGlyph id={id} className="size-7" />
              </button>
            ))}
          </div>
          <SequenceButtons value={seq} onChange={set} />
        </div>
      </Field>
      <Field label="換按鈕的圖案" hint="答案裡的圖案會跟著換。">
        <div className="grid w-fit grid-cols-3 gap-2">
          {lock.symbols.map((id, i) => (
            <EmblemPicker
              key={id}
              compact
              value={id}
              aria-label={`第 ${i + 1} 個按鈕`}
              onChange={(next) => {
                if (!next || lock.symbols.includes(next)) return;
                editLock(lock.id, (l) => {
                  l.symbols[i] = next;
                  l.answers.symbols = seq.map((x) => (x === id ? next : x)).join(',');
                });
              }}
            />
          ))}
        </div>
      </Field>
    </>
  );
}

function AnswerFields({ lock }: { lock: LockDef }) {
  const { id, kind } = lock;
  if (kind === 'digits')
    return (
      <F.Text
        label="答案"
        hint="2～8 位數字。"
        maxLength={8}
        testId="lock-answer"
        get={(d) => lockOf(d, id)?.answers.digits ?? ''}
        set={(d, v) => {
          const l = lockOf(d, id);
          if (l) l.answers.digits = v.normalize('NFKC').replace(/\D/g, '');
        }}
      />
    );
  if (kind === 'text')
    return (
      <F.Text
        label="答案"
        hint="一行一個，每一個都算對，最多 8 個。"
        rows={3}
        maxLength={200}
        testId="lock-answer"
        get={(d) => lockOf(d, id)?.answers.text ?? ''}
        set={(d, v) => {
          const l = lockOf(d, id);
          if (l) l.answers.text = v;
        }}
      />
    );
  if (kind === 'arrows') return <ArrowsAnswer lock={lock} />;
  if (kind === 'pattern') return <PatternAnswer lock={lock} />;
  if (kind === 'dial') return <DialAnswer lock={lock} />;
  return <SymbolsAnswer lock={lock} />;
}

/* ---------- 設定 ---------- */

function LockForm({ lock, index }: { lock: LockDef; index: number }) {
  const toast = useToast();
  const { id, kind } = lock;
  const problem = answerProblem(answerOf(lock));
  const many = choices(answerOf(lock));
  const text = (key: 'label' | 'clue' | 'hint' | 'message') => ({
    get: (d: LocksDoc) => lockOf(d, id)?.[key] ?? '',
    set: (d: LocksDoc, v: string) => {
      const l = lockOf(d, id);
      if (l) l[key] = v;
    },
  });
  const add = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const added = await addImageFile(assets, file, { maxSide: 1600 });
      editLock(id, (l) => {
        l.image = added.ref;
      });
      if (!added.persisted)
        toast({ title: '這張圖沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
    } catch {
      toast({ title: `讀不了「${file.name}」`, tone: 'danger' });
    }
  };
  return (
    <>
      <Section title={`第 ${index + 1} 道：題目與答案`} persistKey="lock-maker:puzzle">
        <Field label="種類" hint={KIND_INFO[kind].desc}>
          <Select<LockKind>
            value={kind}
            data-testid="lock-kind"
            onValueChange={(v) =>
              editLock(id, (l) => {
                l.kind = v;
              })
            }
            options={KINDS.map((k) => ({ value: k, label: KIND_INFO[k].name }))}
          />
        </Field>
        <F.Text label="名稱" maxLength={40} placeholder="例如：保險箱" {...text('label')} />
        <F.Text
          label="題目"
          hint="玩家一開始就看得到。"
          rows={3}
          maxLength={400}
          {...text('clue')}
        />
        <AnswerFields key={`${id}-${kind}`} lock={lock} />
        {kind === 'arrows' || kind === 'symbols' ? (
          <F.Switch
            label="告訴玩家有幾個"
            get={(d) => lockOf(d, id)?.showLength ?? true}
            set={(d, v) => {
              const l = lockOf(d, id);
              if (l) l.showLength = v;
            }}
          />
        ) : null}
        {problem ? (
          <Notice tone="warning">{problem}</Notice>
        ) : many ? (
          <p className="m-0 text-xs text-muted">一共 {many.toLocaleString('zh-TW')} 種可能。</p>
        ) : null}
      </Section>
      <Section title={`第 ${index + 1} 道：提示與獎勵`} persistKey="lock-maker:prize">
        <F.Text label="提示" hint="不寫就沒有提示。" rows={2} maxLength={300} {...text('hint')} />
        <F.Text
          label="打開後看到的字"
          rows={4}
          maxLength={1500}
          testId="lock-message"
          {...text('message')}
        />
        <ImageDrop
          library="item"
          label="打開後看到的圖片"
          hint="可以不放。"
          onFiles={(f) => pageImageSaves().track(add(f))}
        />
        {lock.image ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{lock.image.name || '圖片'}</span>
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() =>
                editLock(id, (l) => {
                  l.image = null;
                })
              }
            >
              拿掉
            </Button>
          </div>
        ) : null}
      </Section>
    </>
  );
}

function LocksTab({ selected, select }: { selected: string; select: (id: string) => void }) {
  const locks = tool.use((d) => d.locks);
  const index = pickedIndex(locks, selected);
  const lock = locks[index] as LockDef;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`鎖（${locks.length}）`} persistKey="lock-maker:list">
        <PickList
          aria-label="鎖的順序"
          items={locks}
          selectedId={selected}
          onSelect={select}
          onItems={(fn) => tool.edit((d) => fn(d.locks))}
          create={() => newLock({ label: `第 ${locks.length + 1} 道鎖` })}
          name={(l, i) => `${i + 1}. ${lockName(l, i)}`}
          meta={(l) => KIND_INFO[l.kind].name}
          max={MAX_LOCKS}
          min={1}
          addLabel="加一道鎖"
          removeLabel="刪掉這一道"
        />
      </Section>
      <LockForm lock={lock} index={index} />
    </div>
  );
}

function AllTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="開頭" persistKey="lock-maker:intro">
        <F.Text label="標題" maxLength={60} testId="lock-title" {...F.on('title')} />
        <F.Text label="說明" rows={3} maxLength={600} {...F.on('intro')} />
      </Section>
      <Section title="規則" persistKey="lock-maker:rules">
        <F.Slide
          label="答錯幾次才給看提示"
          hint="0 是一開始就看得到。"
          min={LIMITS.hintAfter[0]}
          max={LIMITS.hintAfter[1]}
          unit="次"
          {...F.on('hintAfter')}
        />
        <F.Slide
          label="每答錯 3 次要等"
          hint="0 是不用等；讓玩家不要亂猜。"
          min={LIMITS.wait[0]}
          max={LIMITS.wait[1]}
          step={5}
          unit="秒"
          {...F.on('wait')}
        />
      </Section>
      <Section title="外觀" persistKey="lock-maker:look">
        <F.Seg
          label="材質"
          {...F.on('theme')}
          options={THEMES.map((t) => ({ value: t, label: THEME_LABEL[t] }))}
        />
        <F.Color label="強調色" {...F.on('accent')} />
      </Section>
    </div>
  );
}

/** 用到的圖片讀成 data URL；圖片沒換就不重讀 */
async function readImages(d: LocksDoc): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const l of d.locks) {
    if (!l.image || out.has(l.image.id)) continue;
    const blob = await assets.get(l.image.id);
    if (!blob) throw new Error(`找不到「${l.image.name || '圖片'}」，請重新放一次。`);
    out.set(l.image.id, await readAsDataUrl(blob));
  }
  return out;
}

function OutputTab() {
  const toast = useToast();
  const d = tool.use((x) => x);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const build = useCallback(async () => buildHtml(d, await readImages(d)), [d]);
  const problem = firstProblem(d);
  const gm = gmText(d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="給玩家" persistKey="lock-maker:html">
        {problem ? <Notice tone="warning">{problem}</Notice> : null}
        <Button
          ref={trigger}
          variant="primary"
          icon={<Code2 />}
          disabled={!!problem}
          onClick={() => setOpen(true)}
          data-testid="lock-html"
        >
          玩家的 HTML
        </Button>
      </Section>
      <Section title="主持人的答案表" persistKey="lock-maker:gm">
        <pre
          className="m-0 max-h-80 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-surface-2 p-3 text-xs"
          data-testid="lock-gm"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: 內容會捲動，鍵盤要捲得到
          tabIndex={0}
        >
          {gm}
        </pre>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Copy />}
            onClick={async () => {
              const ok = await copyText(gm);
              toast(
                ok
                  ? { title: '已複製答案表', tone: 'success' }
                  : { title: '複製失敗，請改用下載', tone: 'danger' },
              );
            }}
          >
            複製
          </Button>
          <Button
            icon={<Download />}
            onClick={() =>
              downloadBlob(
                new Blob([gm], { type: 'text/plain;charset=utf-8' }),
                safeFileName(`${d.title.trim() || S.name}-答案表.txt`),
              )
            }
          >
            下載文字檔
          </Button>
        </div>
      </Section>
      <InteractiveHtmlDialog
        open={open}
        onOpenChange={setOpen}
        strings={S.html}
        build={build}
        fileName={htmlFileName(d)}
        returnFocus={trigger.current}
        data-testid="lock-html-dialog"
      />
    </div>
  );
}

/* ---------- 試玩 ---------- */

function TryOut({ from, setFrom }: { from: number; setFrom: (n: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const d = tool.use((x) => x);
  const start = Math.min(from, d.locks.length - 1);
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重新開始
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let handle: ReturnType<typeof mountLocks> | null = null;
    let live = true;
    const t = setTimeout(() => {
      void readImages(d)
        .then((images) => buildConfig(d, images, { from: start, iterations: 1000 }))
        .then(
          (config) => {
            if (!live) return;
            setError(null);
            el.removeAttribute('data-done');
            handle = mountLocks(el, config, playLibs);
          },
          (e: unknown) => {
            if (live) setError(e instanceof Error ? e.message : String(e));
          },
        );
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
      handle?.destroy();
    };
  }, [d, start, round]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="從第幾道開始" className="w-56">
          <Select
            value={String(start)}
            onValueChange={(v) => setFrom(Number(v))}
            options={d.locks.map((l, i) => ({
              value: String(i),
              label: `${i + 1}. ${lockName(l, i)}`,
            }))}
          />
        </Field>
        <Button onClick={() => setRound((n) => n + 1)}>重新開始</Button>
      </div>
      {error ? <Notice tone="warning">{error}</Notice> : null}
      <style>{playCss('#lock-play')}</style>
      <div id="lock-play" ref={root} data-testid="lock-play" hidden={!!error} />
    </div>
  );
}

export function App() {
  const first = tool.use((d) => d.locks[0]?.id ?? '');
  const count = tool.use((d) => d.locks.length);
  const [selected, setSelected] = useState(first);
  const [from, setFrom] = useState(0);
  const select = useMemo(
    () => (id: string) => {
      setSelected(id);
      const i = tool.now().locks.findIndex((l) => l.id === id);
      setFrom(Math.max(0, i));
    },
    [],
  );
  useEffect(() => {
    if (from >= count) setFrom(count - 1);
  }, [from, count]);
  useEffect(() => {
    const t = setTimeout(() => {
      void assets
        .gcStale(referencedAssetIds(tool.store, (x) => x.locks.map((l) => l.image?.id)))
        .catch(() => undefined);
    }, 5000);
    return () => clearTimeout(t);
  }, []);
  const ids = (d: LocksDoc) => [
    ...new Set(d.locks.flatMap((l): string[] => (l.image ? [l.image.id] : []))),
  ];
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      getFiles={async () => assets.exportFiles(ids(tool.now()))}
      beforeLoad={async (next, files) => {
        await importAssetFiles(assets, files.entries());
        for (const id of ids(next))
          if (!(await assets.get(id))) throw new Error('專案檔裡少了圖片。');
      }}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="locks"
          items={[
            {
              value: 'locks',
              label: '鎖',
              content: <LocksTab selected={selected} select={select} />,
            },
            { value: 'all', label: '整體', content: <AllTab /> },
            { value: 'output', label: '匯出', content: <OutputTab /> },
          ]}
        />
      }
      preview={<TryOut from={from} setFrom={setFrom} />}
    />
  );
}
