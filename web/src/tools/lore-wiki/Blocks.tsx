/** 特別區塊在編輯器裡的樣子（Tiptap 的 NodeView）；讀起來的樣子在 render.ts */
import { NodeViewContent, type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import {
  ArrowDown,
  ArrowUp,
  ChartNetwork,
  ExternalLink,
  LayoutGrid,
  Plus,
  Trash2,
  Ungroup,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { TINT_NAMES, TINTS, type Tint } from '@/core/tiptap/tints';
import { Button, ColorField, IconButton, NumberInput, Segmented, Select, Slider } from '@/ui';
import {
  ABILITY_MAX,
  type Abilities,
  abilitiesHtml,
  PANEL_KINDS,
  PANEL_NAMES,
  type PanelKind,
  readAbilities,
  readPageList,
  readTimeline,
  SET_COLORS,
  type TimeRow,
} from './blocks';
import { useImageUrl } from './images';
import { KIND_NAMES, KINDS } from './model';
import { goTo, tool } from './store';

const plainInput =
  'h-7 min-w-0 rounded-sm border border-transparent bg-transparent px-1.5 text-sm text-fg placeholder:text-muted hover:border-border-strong focus:border-border-strong focus:outline-none';
const boxInput =
  'h-7 min-w-0 rounded-sm border border-border-strong bg-input px-1.5 text-sm text-fg placeholder:text-muted focus-visible:focus-ring';

/** 方塊的外框：標題與刪除 */
function Frame({
  icon,
  label,
  onDelete,
  children,
  tools,
}: {
  icon?: ReactNode;
  label: string;
  onDelete: () => void;
  children: ReactNode;
  tools?: ReactNode;
}) {
  return (
    <NodeViewWrapper>
      <div contentEditable={false} className="lw-box flex flex-col gap-2 text-sm">
        <div className="flex flex-wrap items-center gap-2" data-drag-handle>
          <span className="flex items-center gap-1.5 font-bold text-muted [&_svg]:size-4">
            {icon}
            {label}
          </span>
          <span className="ml-auto flex items-center gap-1">
            {tools}
            <IconButton
              size="sm"
              variant="ghost"
              icon={<Trash2 />}
              label={`刪掉這個${label}`}
              onClick={onDelete}
            />
          </span>
        </div>
        {children}
      </div>
    </NodeViewWrapper>
  );
}

export function PanelView({ node, updateAttributes, editor, getPos }: NodeViewProps) {
  const { kind, title, sub, open, tint } = node.attrs as {
    kind: PanelKind;
    title: string;
    sub: string;
    open: boolean;
    tint: Tint;
  };
  const unwrap = () => {
    const pos = getPos();
    if (pos === undefined) return;
    editor.view.dispatch(editor.state.tr.replaceWith(pos, pos + node.nodeSize, node.content));
    editor.commands.focus();
  };
  return (
    <NodeViewWrapper>
      <section className="lw-box" data-kind={kind} data-tint={tint} data-testid="panel">
        <div contentEditable={false} className="mb-1 flex flex-wrap items-center gap-1">
          <Select
            size="sm"
            className="w-28"
            aria-label="框的種類"
            value={kind}
            onValueChange={(v: PanelKind) => updateAttributes({ kind: v })}
            options={PANEL_KINDS.map((k) => ({ value: k, label: PANEL_NAMES[k] }))}
          />
          <input
            aria-label="框的標題"
            placeholder="標題"
            value={title}
            maxLength={200}
            onChange={(e) => updateAttributes({ title: e.target.value })}
            className={`${plainInput} min-w-32 flex-1 font-bold`}
          />
          {kind === 'secret' ? null : (
            <>
              <input
                aria-label="框的副標題"
                placeholder="副標題，例如：有劇透"
                value={sub}
                maxLength={200}
                onChange={(e) => updateAttributes({ sub: e.target.value })}
                className={`${plainInput} min-w-24 flex-1 text-xs`}
              />
              <Select
                size="sm"
                className="w-24"
                aria-label="框的顏色"
                value={tint}
                onValueChange={(v: Tint) => updateAttributes({ tint: v })}
                options={TINTS.map((t) => ({
                  value: t,
                  label: t === 'none' ? '灰' : TINT_NAMES[t],
                }))}
              />
            </>
          )}
          {kind === 'fold' ? (
            <Button size="sm" pressed={open} onClick={() => updateAttributes({ open: !open })}>
              一開始就打開
            </Button>
          ) : null}
          <IconButton
            size="sm"
            variant="ghost"
            icon={<Ungroup />}
            label="拆掉框，留下內容"
            onClick={unwrap}
          />
        </div>
        {kind === 'secret' ? (
          <p contentEditable={false} className="mb-1 text-xs text-muted">
            只有自己看得到，匯出的網頁與連結都不會放。
          </p>
        ) : null}
        <NodeViewContent className="lw-body" />
      </section>
    </NodeViewWrapper>
  );
}

export function PictureView({ node, updateAttributes, selected, deleteNode }: NodeViewProps) {
  const { asset, alt, width, align } = node.attrs;
  const url = useImageUrl(asset);
  return (
    <NodeViewWrapper>
      {url ? (
        <img
          src={url}
          alt={alt}
          style={{
            width: `${width}%`,
            marginInline: align === 'center' ? 'auto' : align === 'right' ? 'auto 0' : undefined,
          }}
          className="block rounded-md"
        />
      ) : (
        <p className="rounded-md border border-border border-dashed p-4 text-sm text-muted">
          {url === null ? '讀取圖片…' : '找不到這張圖，可能已經從這個瀏覽器清掉了。'}
        </p>
      )}
      {selected ? (
        <div contentEditable={false} className="mt-2 flex flex-wrap items-center gap-2">
          <span className="w-40">
            <Slider
              aria-label="圖片的寬度"
              value={width}
              min={10}
              max={100}
              step={5}
              unit="%"
              onChange={(v) => updateAttributes({ width: v })}
            />
          </span>
          <Segmented
            size="sm"
            aria-label="圖片的位置"
            value={align as string}
            onValueChange={(v) => updateAttributes({ align: v })}
            options={[
              { value: 'left', label: '靠左' },
              { value: 'center', label: '置中' },
              { value: 'right', label: '靠右' },
            ]}
          />
          <input
            aria-label="圖片的說明"
            placeholder="圖片的說明"
            value={alt}
            maxLength={300}
            onChange={(e) => updateAttributes({ alt: e.target.value })}
            className={`${boxInput} min-w-40 flex-1`}
          />
          <IconButton
            size="sm"
            variant="ghost"
            icon={<Trash2 />}
            label="刪掉這張圖"
            onClick={deleteNode}
          />
        </div>
      ) : alt ? (
        <p contentEditable={false} className="text-center text-xs text-muted">
          {alt}
        </p>
      ) : null}
    </NodeViewWrapper>
  );
}

export function AbilitiesView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const a = readAbilities(node.attrs);
  const set = (p: Partial<Abilities>) => updateAttributes(p);
  const setValue = (s: number, i: number, v: number) =>
    set({
      sets: a.sets.map((x, k) =>
        k === s ? { ...x, values: x.values.map((o, j) => (j === i ? v : o)) } : x,
      ),
    });
  return (
    <Frame
      label="能力圖"
      onDelete={deleteNode}
      tools={
        <Segmented
          size="sm"
          aria-label="能力圖的樣子"
          value={a.style}
          onValueChange={(style) => set({ style })}
          options={[
            { value: 'radar', label: '多角形' },
            { value: 'bars', label: '長條' },
          ]}
        />
      }
    >
      <div className="flex flex-wrap items-start gap-3">
        <div
          className="lw-preview min-w-56 flex-1"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: blocks.ts 產生，字都跳脫過
          dangerouslySetInnerHTML={{ __html: abilitiesHtml(a) }}
        />
        <div className="flex min-w-60 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <input
              aria-label="能力圖的標題"
              placeholder="標題"
              value={a.title}
              maxLength={60}
              onChange={(e) => set({ title: e.target.value })}
              className={`${boxInput} flex-1`}
            />
            <span className="shrink-0 text-xs text-muted">最高</span>
            <span className="w-20">
              <NumberInput
                aria-label="最高的數值"
                value={a.max}
                min={1}
                max={9999}
                onChange={(max) => set({ max })}
              />
            </span>
          </div>
          {selected || a.sets.length > 1 || a.sets[0]?.name
            ? a.sets.map((s, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 第幾組
                <div key={i} className="flex items-center gap-1">
                  <span className="w-24 shrink-0">
                    <ColorField
                      value={s.color}
                      onChange={(color) =>
                        set({ sets: a.sets.map((x, k) => (k === i ? { ...x, color } : x)) })
                      }
                    />
                  </span>
                  <input
                    aria-label={`第 ${i + 1} 組的名稱`}
                    placeholder={`第 ${i + 1} 組的名稱`}
                    value={s.name}
                    maxLength={40}
                    onChange={(e) =>
                      set({
                        sets: a.sets.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)),
                      })
                    }
                    className={`${boxInput} flex-1`}
                  />
                  {a.sets.length > 1 ? (
                    <IconButton
                      size="sm"
                      variant="ghost"
                      icon={<X />}
                      label={`拿掉第 ${i + 1} 組`}
                      onClick={() => set({ sets: a.sets.filter((_, k) => k !== i) })}
                    />
                  ) : null}
                </div>
              ))
            : null}
          {a.labels.map((label, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 第幾項
            <div key={i} className="flex items-center gap-1">
              <input
                aria-label={`第 ${i + 1} 項的名稱`}
                value={label}
                maxLength={20}
                onChange={(e) =>
                  set({ labels: a.labels.map((x, k) => (k === i ? e.target.value : x)) })
                }
                className={`${boxInput} w-20 flex-1`}
              />
              {a.sets.map((s, k) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 第幾組
                <span key={k} className="w-20 shrink-0">
                  <NumberInput
                    aria-label={`${s.name || `第 ${k + 1} 組`}的${label || `第 ${i + 1} 項`}`}
                    value={s.values[i] ?? 0}
                    min={0}
                    max={a.max}
                    onChange={(v) => setValue(k, i, v)}
                  />
                </span>
              ))}
              <IconButton
                size="sm"
                variant="ghost"
                icon={<X />}
                label={`拿掉「${label}」`}
                disabled={a.labels.length <= 1}
                onClick={() =>
                  set({
                    labels: a.labels.filter((_, k) => k !== i),
                    sets: a.sets.map((s) => ({ ...s, values: s.values.filter((_, k) => k !== i) })),
                  })
                }
              />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<Plus />}
              disabled={a.labels.length >= ABILITY_MAX.labels}
              onClick={() =>
                set({
                  labels: [...a.labels, ''],
                  sets: a.sets.map((s) => ({ ...s, values: [...s.values, 0] })),
                })
              }
            >
              加一項
            </Button>
            <Button
              size="sm"
              icon={<Plus />}
              disabled={a.sets.length >= ABILITY_MAX.sets}
              onClick={() =>
                set({
                  sets: [
                    ...a.sets,
                    {
                      name: '',
                      color: SET_COLORS[a.sets.length] ?? SET_COLORS[0],
                      values: a.labels.map(() => 0),
                    },
                  ],
                })
              }
            >
              加一組來比較
            </Button>
          </div>
        </div>
      </div>
    </Frame>
  );
}

export function TimelineView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const rows = readTimeline(node.attrs);
  const set = (next: TimeRow[]) => updateAttributes({ rows: next });
  const put = (i: number, p: Partial<TimeRow>) =>
    set(rows.map((r, k) => (k === i ? { ...r, ...p } : r)));
  const swap = (i: number, j: number) => {
    const next = [...rows];
    const [a, b] = [next[i], next[j]];
    if (!a || !b) return;
    next[i] = b;
    next[j] = a;
    set(next);
  };
  return (
    <Frame label="年表" onDelete={deleteNode}>
      {rows.map((r, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 第幾列
        <div key={i} className="flex flex-wrap items-start gap-1">
          <input
            aria-label={`第 ${i + 1} 列的時間`}
            placeholder="時間"
            value={r.when}
            maxLength={60}
            onChange={(e) => put(i, { when: e.target.value })}
            className={`${boxInput} w-28`}
          />
          <textarea
            aria-label={`第 ${i + 1} 列發生的事`}
            placeholder="發生的事，可以用 [[頁面]]"
            value={r.what}
            rows={Math.max(1, Math.ceil(r.what.length / 34))}
            maxLength={1000}
            onChange={(e) => put(i, { what: e.target.value.replace(/\n/g, ' ') })}
            className={`${boxInput} h-auto! min-w-40 flex-1 resize-none py-1 leading-normal`}
          />
          <IconButton
            size="sm"
            variant="ghost"
            icon={<ArrowUp />}
            label={`第 ${i + 1} 列往上`}
            disabled={!i}
            onClick={() => swap(i, i - 1)}
          />
          <IconButton
            size="sm"
            variant="ghost"
            icon={<ArrowDown />}
            label={`第 ${i + 1} 列往下`}
            disabled={i === rows.length - 1}
            onClick={() => swap(i, i + 1)}
          />
          <IconButton
            size="sm"
            variant="ghost"
            icon={<X />}
            label={`拿掉第 ${i + 1} 列`}
            onClick={() => set(rows.filter((_, k) => k !== i))}
          />
        </div>
      ))}
      <Button
        size="sm"
        className="self-start"
        icon={<Plus />}
        disabled={rows.length >= 100}
        onClick={() => set([...rows, { when: '', what: '' }])}
      >
        加一列
      </Button>
    </Frame>
  );
}

export function PageListView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const a = readPageList(node.attrs);
  const pages = tool.use((d) => d.pages);
  const tags = [...new Set(pages.flatMap((x) => x.tags))];
  const found = pages.filter(
    (x) => (a.kind === 'all' || x.kind === a.kind) && (!a.tag || x.tags.includes(a.tag)),
  );
  return (
    <Frame icon={<LayoutGrid />} label="頁面清單" onDelete={deleteNode}>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          size="sm"
          className="w-28"
          aria-label="列哪一類"
          value={a.kind}
          onValueChange={(kind) => updateAttributes({ kind })}
          options={[
            { value: 'all', label: '全部' },
            ...KINDS.map((k) => ({ value: k, label: KIND_NAMES[k] })),
          ]}
        />
        <Select
          size="sm"
          className="w-32"
          aria-label="只列有這個標籤的"
          value={a.tag || '-'}
          onValueChange={(t) => updateAttributes({ tag: t === '-' ? '' : t })}
          options={[
            { value: '-', label: '不分標籤' },
            ...[...new Set([...tags, a.tag])]
              .filter(Boolean)
              .map((t) => ({ value: t, label: `#${t}` })),
          ]}
        />
        <span className="text-xs text-muted">
          {found.length
            ? `會列出 ${found.length} 頁，之後新加的也會自動出現`
            : '還沒有符合的頁，加了就會自動出現'}
        </span>
      </div>
    </Frame>
  );
}

export function ChartBlockView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const charts = tool.use((d) => d.charts);
  const now = charts.find((c) => c.id === node.attrs.chart);
  return (
    <Frame icon={<ChartNetwork />} label="關係圖" onDelete={deleteNode}>
      {charts.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <Select
            size="sm"
            className="w-56"
            aria-label="放哪一張關係圖"
            placeholder="選一張關係圖"
            value={now?.id ?? ''}
            onValueChange={(chart) => updateAttributes({ chart })}
            options={charts.map((c) => ({ value: c.id, label: c.title }))}
          />
          {now ? (
            <Button size="sm" icon={<ExternalLink />} onClick={() => goTo(`c:${now.id}`, 'edit')}>
              去改這張圖
            </Button>
          ) : null}
        </div>
      ) : (
        <span className="text-xs text-muted">還沒有關係圖。在左邊的清單按「加關係圖」。</span>
      )}
    </Frame>
  );
}

export function NoteView({ node, updateAttributes, selected }: NodeViewProps) {
  return (
    <NodeViewWrapper as="span" className="relative">
      <sup className="cursor-pointer rounded-sm bg-accent-soft px-1 text-xs text-accent">註</sup>
      {selected ? (
        <span
          contentEditable={false}
          className="absolute top-full left-0 z-20 flex w-64 max-w-[70vw] flex-col gap-1 rounded-md border border-border bg-surface p-2 shadow-2"
        >
          <textarea
            ref={(el) => {
              if (el && !node.attrs.text) el.focus();
            }}
            aria-label="註腳的內容"
            placeholder="註腳的內容"
            rows={3}
            value={node.attrs.text}
            maxLength={2000}
            onChange={(e) => updateAttributes({ text: e.target.value.replace(/\n/g, ' ') })}
            className={`${boxInput} h-auto! w-full py-1 leading-normal`}
          />
        </span>
      ) : null}
    </NodeViewWrapper>
  );
}
