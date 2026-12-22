/** 地圖上面的兩列：工具（與它的選項）、樓層分頁與檢視（規格 F01、F02、F09、F40） */
import {
  EyeOff,
  Hexagon,
  LayoutGrid,
  Magnet,
  Maximize,
  MousePointer2,
  Pencil,
  Plus,
  Square,
  Stamp,
  Waypoints,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import {
  Button,
  cn,
  IconButton,
  PRESSED_CLASS,
  Segmented,
  Select,
  Slider,
  useTheme,
  useToast,
  withShortcut,
} from '@/ui';
import { addPage, arrangePage } from './actions';
import { boardHandle, fitBoard } from './boardHandle';
import type { Audience } from './edition';
import { pageTitle } from './listing';
import { INKS, SHAPES, SYMBOLS } from './model';
import { drawThumb } from './SymbolField';
import {
  goPage,
  pageOf,
  patchView,
  setTool,
  type ToolId,
  useDoc,
  useUi,
  useView,
  type ViewState,
} from './store';
import { S } from './strings';

const T = S.tools;

const TOOL_ITEMS: readonly { id: ToolId; key: string; icon: ReactNode }[] = [
  { id: 'select', key: 'v', icon: <MousePointer2 /> },
  { id: 'place', key: 'r', icon: <Square /> },
  { id: 'poly', key: 'p', icon: <Hexagon /> },
  { id: 'route', key: 'c', icon: <Waypoints /> },
  { id: 'pen', key: 'd', icon: <Pencil /> },
  { id: 'mark', key: 's', icon: <Stamp /> },
];
export const TOOL_KEYS = TOOL_ITEMS.map(({ id, key }) => ({ id, key }));

function SymbolThumb({ id }: { id: (typeof SYMBOLS)[number] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [theme] = useTheme();
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換深淺色時字色跟著變，要重畫
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) drawThumb(ctx, id);
  }, [id, theme]);
  return <canvas ref={ref} width={56} height={56} aria-hidden className="size-7" />;
}

/** 目前工具的選項；沒有選項時是操作的提示 */
function ToolOptions({ tool, view }: { tool: ToolId; view: ViewState }) {
  if (tool === 'place')
    return (
      <Select
        size="sm"
        className="w-28"
        aria-label={S.place.shape}
        value={view.shape}
        onValueChange={(shape) => patchView({ shape })}
        options={SHAPES.filter((v) => v !== 'poly').map((v) => ({ value: v, label: S.shapes[v] }))}
      />
    );
  if (tool === 'pen')
    return (
      <>
        <Segmented
          size="sm"
          aria-label={S.doodle.ink}
          value={view.ink}
          onValueChange={(ink) => patchView({ ink })}
          options={INKS.map((v) => ({ value: v, label: S.inks[v] }))}
        />
        <Slider
          className="w-44"
          aria-label={S.doodle.width}
          value={view.penWidth}
          min={1}
          max={40}
          unit="px"
          onChange={(penWidth) => patchView({ penWidth })}
        />
      </>
    );
  if (tool === 'mark')
    return (
      <div
        role="toolbar"
        aria-label={S.mark.pick}
        className="flex min-w-0 flex-1 basis-full gap-1 overflow-x-auto py-0.5"
      >
        {SYMBOLS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={view.symbol === id}
            aria-label={S.symbols[id]}
            title={S.symbols[id]}
            onClick={() => patchView({ symbol: id })}
            className={cn(
              'focus-visible:focus-ring shrink-0 rounded-md border p-1 text-fg',
              view.symbol === id ? PRESSED_CLASS : 'border-transparent hover:bg-surface-3',
            )}
          >
            <SymbolThumb id={id} />
          </button>
        ))}
      </div>
    );
  return null;
}

export function Toolbar() {
  const tool = useUi((s) => s.tool);
  const from = useUi((s) => s.from);
  const view = useView((s) => s.data);
  const toast = useToast();
  const gm = view.audience === 'gm';
  const hint = !gm
    ? S.board.playerNote
    : tool === 'route' && from
      ? S.board.hints.routeFrom
      : S.board.hints[tool];
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <div
          role="toolbar"
          aria-label={T.aria}
          className="flex min-w-0 flex-wrap items-center gap-1"
        >
          {TOOL_ITEMS.map((t) => (
            <Button
              key={t.id}
              size="sm"
              icon={t.icon}
              pressed={gm && tool === t.id}
              disabled={!gm}
              title={withShortcut(T[t.id], t.key)}
              onClick={() => setTool(t.id)}
              data-testid={`tool-${t.id}`}
            >
              {T[t.id]}
            </Button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <IconButton
            size="sm"
            label={withShortcut(T.snap, 'g')}
            icon={<Magnet />}
            pressed={view.snap}
            onClick={() => patchView({ snap: !view.snap })}
          />
          <IconButton
            size="sm"
            label={T.arrange}
            icon={<LayoutGrid />}
            disabled={!gm}
            onClick={() => {
              const reason = arrangePage();
              toast({
                title: reason ?? S.arrange.done,
                tone: reason ? 'warning' : 'success',
                replace: true,
              });
              if (!reason) fitBoard();
            }}
          />
          <IconButton
            size="sm"
            label={withShortcut(T.zoomOut, '-')}
            icon={<ZoomOut />}
            onClick={() => boardHandle.current?.zoomBy(0.8)}
          />
          <IconButton
            size="sm"
            label={withShortcut(T.zoomIn, '+')}
            icon={<ZoomIn />}
            onClick={() => boardHandle.current?.zoomBy(1.25)}
          />
          <IconButton
            size="sm"
            label={withShortcut(T.fit, 'f')}
            icon={<Maximize />}
            onClick={fitBoard}
          />
        </div>
      </div>
      <div className="flex min-h-8 min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
        {gm ? <ToolOptions tool={tool} view={view} /> : null}
        <p className="m-0 min-w-0 flex-1 basis-56 text-xs text-muted" data-testid="board-hint">
          {hint}
        </p>
      </div>
    </div>
  );
}

/** 樓層分頁＋GM 版／玩家版 */
export function PageBar() {
  const doc = useDoc((s) => s.data);
  const pageId = useView((s) => s.data.pageId);
  const audience = useView((s) => s.data.audience);
  const toast = useToast();
  const page = pageOf(doc, pageId);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <nav aria-label={S.pages.aria} className="flex min-w-0 flex-1 basis-40 flex-wrap gap-1">
        {doc.pages.map((p, i) => (
          <Button
            key={p.id}
            size="sm"
            className="max-w-48"
            pressedLook={p.id === page.id}
            aria-current={p.id === page.id ? 'page' : undefined}
            onClick={() => goPage(p.id)}
            data-testid="page-tab"
          >
            <span className="truncate">{pageTitle(p, i)}</span>
            {p.secret ? <EyeOff aria-label={S.page.secret} className="size-3.5" /> : null}
          </Button>
        ))}
        <IconButton
          size="sm"
          label={S.pages.add}
          icon={<Plus />}
          onClick={() => {
            const reason = addPage();
            if (reason) toast({ title: reason, tone: 'warning', replace: true });
          }}
        />
      </nav>
      <Segmented<Audience>
        size="sm"
        aria-label={T.audience}
        value={audience}
        onValueChange={(v) => {
          setTool('select');
          patchView({ audience: v });
        }}
        options={[
          { value: 'gm', label: T.gm },
          { value: 'player', label: T.player },
        ]}
      />
    </div>
  );
}
