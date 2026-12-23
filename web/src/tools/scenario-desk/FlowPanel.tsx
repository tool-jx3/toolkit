/** 流程圖：看劇本怎麼走。編輯時可以搬動、連線；主持時點格子就翻到那一頁 */
import {
  ArrowLeftRight,
  ArrowRightLeft,
  Check,
  ChevronDown,
  ChevronRight,
  FilePlus2,
  Maximize,
  Minus,
  Plus,
  Spline,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Button,
  cn,
  IconButton,
  SECTION_TITLE_CLASS,
  Select,
  TextInput,
  Toggle,
  useMediaQuery,
} from '@/ui';
import {
  addPages,
  arrange,
  arrow,
  boundsOf,
  edgePath,
  freeSpot,
  labelLines,
  newNode,
  type Point,
  perLine,
  shapePath,
  sizeOf,
  snap,
} from './flow';
import {
  type FlowEdge,
  type FlowNode,
  LIMITS,
  newId,
  nodeLabel,
  SHAPES,
  type Shape,
  TINTS,
  type Tint,
} from './model';
import { TINT_NAMES } from './palette';
import { usePrefs } from './send';
import { editWork, openPage, useDesk, useWork, workGesture, workNow } from './store';
import { digest, progressOf } from './text';

const NONE = '-';
const SHAPE_NAMES: Record<Shape, string> = { box: '方形', round: '圓角', diamond: '菱形' };
const ZOOM = { min: 0.25, max: 2.5 };
type Picked = { kind: 'node' | 'edge'; id: string } | null;
interface View {
  x: number;
  y: number;
  k: number;
}

export function FlowPanel() {
  const wide = useMediaQuery('(min-width: 1024px)');
  const open = usePrefs((s) => s.data.flowOpen) ?? wide;
  const host = useDesk((s) => s.host);
  const has = useWork((s) => s.data.nodes.length > 0);
  /* 主持時沒有圖就不佔位置 */
  if (host && !has) return null;
  return (
    <section
      aria-label="流程圖"
      className="min-w-0 overflow-hidden rounded-lg border border-border bg-surface"
    >
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => usePrefs.getState().patch({ flowOpen: !open })}
          className={`flex w-full items-center gap-1.5 px-3 py-2 text-left hover:bg-surface-2 focus-visible:focus-ring ${SECTION_TITLE_CLASS}`}
        >
          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          流程圖
        </button>
      </h2>
      {open ? <Flow host={host} /> : null}
    </section>
  );
}

function Flow({ host }: { host: boolean }) {
  const { nodes, edges, pages } = useWork((s) => s.data);
  const scenario = useDesk((s) => s.id);
  const here = useDesk((s) => s.page);
  const docs = useDesk((s) => s.docs);
  const sent = useDesk((s) => s.sent);
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [picked, setPicked] = useState<Picked>(null);
  /** 正在拉的連線：從哪一格、現在拉到哪裡 */
  const [wire, setWire] = useState<{ from: string; to: Point } | null>(null);
  const drag = useRef<
    | { kind: 'pan'; x: number; y: number; view: View; moved: boolean }
    | { kind: 'node'; id: string; dx: number; dy: number; moved: boolean }
    | { kind: 'wire'; from: string }
    | null
  >(null);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const node = picked?.kind === 'node' ? byId.get(picked.id) : undefined;
  const edge = picked?.kind === 'edge' ? edges.find((e) => e.id === picked.id) : undefined;

  const fitView = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const b = boundsOf(workNow().nodes);
    const k = Math.min(1, el.clientWidth / b.w, el.clientHeight / b.h);
    const scale = Math.max(ZOOM.min, k);
    setView({
      k: scale,
      x: (el.clientWidth - b.w * scale) / 2 - b.x * scale,
      y: (el.clientHeight - b.h * scale) / 2 - b.y * scale,
    });
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換一份劇本時整張圖放進畫面
  useEffect(() => {
    setPicked(null);
    fitView();
  }, [scenario, fitView]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - width) < 2) return;
      width = el.clientWidth;
      fitView();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [fitView]);

  const zoom = useCallback((factor: number, at?: Point) => {
    const el = box.current;
    if (!el) return;
    const p = at ?? { x: el.clientWidth / 2, y: el.clientHeight / 2 };
    setView((v) => {
      const k = Math.min(ZOOM.max, Math.max(ZOOM.min, v.k * factor));
      return { k, x: p.x - ((p.x - v.x) * k) / v.k, y: p.y - ((p.y - v.y) * k) / v.k };
    });
  }, []);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    /* React 的 onWheel 是 passive，不能擋住整頁捲動 */
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoom(1.0015 ** -e.deltaY, { x: e.clientX - r.left, y: e.clientY - r.top });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [zoom]);

  const world = (e: { clientX: number; clientY: number }): Point => {
    const r = box.current?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return { x: (e.clientX - r.left - view.x) / view.k, y: (e.clientY - r.top - view.y) / view.k };
  };
  const nodeAt = (p: Point) =>
    [...nodes].reverse().find((n) => {
      const { w, h } = sizeOf(n);
      return Math.abs(p.x - n.x) <= w / 2 && Math.abs(p.y - n.y) <= h / 2;
    });

  const connect = (from: string, to: string) => {
    const exists = edges.find(
      (e) => (e.from === from && e.to === to) || (e.both && e.from === to && e.to === from),
    );
    if (from === to || edges.length >= LIMITS.edges) return;
    if (exists) {
      setPicked({ kind: 'edge', id: exists.id });
      return;
    }
    const e: FlowEdge = { id: newId('e'), from, to, label: '', dashed: false, both: false };
    editWork((d) => {
      d.edges.push(e);
    });
    setPicked({ kind: 'edge', id: e.id });
  };

  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button > 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = world(e);
    const target = e.target as Element;
    if (wire) {
      /* 「從這裡連線」之後點另一格 */
      const hit = nodeAt(p);
      if (hit) connect(wire.from, hit.id);
      setWire(null);
      return;
    }
    const handle = target.closest('[data-handle]')?.getAttribute('data-handle');
    if (handle) {
      drag.current = { kind: 'wire', from: handle };
      setWire({ from: handle, to: p });
      return;
    }
    const id = target.closest('[data-node]')?.getAttribute('data-node');
    const hit = id ? byId.get(id) : undefined;
    if (hit && e.button === 0 && !host) {
      setPicked({ kind: 'node', id: hit.id });
      drag.current = { kind: 'node', id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y, moved: false };
      return;
    }
    const line = target.closest('[data-edge]')?.getAttribute('data-edge');
    if (line && !host) {
      setPicked({ kind: 'edge', id: line });
      return;
    }
    drag.current = { kind: 'pan', x: e.clientX, y: e.clientY, view, moved: false };
  };

  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) {
      if (wire) setWire({ ...wire, to: world(e) });
      return;
    }
    if (d.kind === 'pan') {
      const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
      if (!d.moved && Math.hypot(dx, dy) < 3) return;
      d.moved = true;
      setView({ ...d.view, x: d.view.x + dx, y: d.view.y + dy });
      return;
    }
    const p = world(e);
    if (d.kind === 'wire') {
      setWire({ from: d.from, to: p });
      return;
    }
    const at = { x: snap(p.x - d.dx), y: snap(p.y - d.dy) };
    const now = byId.get(d.id);
    if (!now || (now.x === at.x && now.y === at.y)) return;
    d.moved = true;
    workGesture.begin();
    editWork((w) => {
      const n = w.nodes.find((x) => x.id === d.id);
      if (n) Object.assign(n, at);
    });
  };

  const up = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    drag.current = null;
    if (d?.kind === 'wire') {
      const hit = nodeAt(world(e));
      if (hit) connect(d.from, hit.id);
      setWire(null);
    } else if (d?.kind === 'node') workGesture.commit();
    else if (d?.kind === 'pan' && !d.moved) {
      setPicked(null);
      /* 指標由整張圖接著，格子收不到 click：主持時點格子在這裡翻頁 */
      const page = host ? nodeAt(world(e))?.page : null;
      if (page) openPage(page);
    }
  };

  const remove = (what: Picked) => {
    if (!what) return;
    editWork((d) => {
      if (what.kind === 'edge') d.edges = d.edges.filter((x) => x.id !== what.id);
      else {
        d.nodes = d.nodes.filter((x) => x.id !== what.id);
        d.edges = d.edges.filter((x) => x.from !== what.id && x.to !== what.id);
      }
    });
    setPicked(null);
  };
  const editNode = (patch: Partial<FlowNode>) =>
    editWork((d) => {
      const n = d.nodes.find((x) => x.id === node?.id);
      if (n) Object.assign(n, patch);
    });
  const editEdge = (patch: Partial<FlowEdge>) =>
    editWork((d) => {
      const x = d.edges.find((y) => y.id === edge?.id);
      if (x) Object.assign(x, patch);
    });
  const add = () => {
    const free = nodes.some((n) => n.page === here) ? null : here;
    const made = newNode(freeSpot(nodes, node), free, free ? '' : '新的格子');
    editWork((d) => {
      d.nodes.push(made);
      if (node)
        d.edges.push({
          id: newId('e'),
          from: node.id,
          to: made.id,
          label: '',
          dashed: false,
          both: false,
        });
    });
    setPicked({ kind: 'node', id: made.id });
  };
  const addAll = () => {
    const next = addPages(nodes, edges, pages, (id) => digest(docs[id]).links);
    editWork((d) => {
      d.nodes = next.nodes.slice(0, LIMITS.nodes);
      const kept = new Set(d.nodes.map((n) => n.id));
      d.edges = next.edges.filter((e) => kept.has(e.from) && kept.has(e.to));
    });
    requestAnimationFrame(fitView);
  };
  const tidy = () => {
    editWork((d) => {
      d.nodes = arrange(nodes, edges);
    });
    requestAnimationFrame(fitView);
  };

  const from = wire ? byId.get(wire.from) : undefined;
  return (
    <>
      <div
        ref={box}
        data-testid="flow"
        className={cn(
          'tk-desk relative touch-none select-none overflow-hidden border-border border-y',
          nodes.length ? 'h-52 lg:h-60' : 'h-36',
        )}
      >
        <svg
          className={`sd-flow size-full ${wire ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onDoubleClick={(e) => {
            const page = nodeAt(world(e))?.page;
            if (page) openPage(page);
          }}
          onPointerCancel={() => {
            drag.current = null;
            setWire(null);
            workGesture.commit();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setWire(null);
              setPicked(null);
            }
            if (!host && (e.key === 'Delete' || e.key === 'Backspace')) {
              e.preventDefault();
              remove(picked);
            }
          }}
        >
          <title>流程圖</title>
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {edges.map((e) => {
              const [a, b] = [byId.get(e.from), byId.get(e.to)];
              if (!a || !b) return null;
              const p = edgePath(a, b);
              return (
                // biome-ignore lint/a11y/useSemanticElements: SVG 裡沒有 button
                <g
                  key={e.id}
                  data-edge={e.id}
                  data-picked={edge?.id === e.id}
                  role="button"
                  tabIndex={host ? -1 : 0}
                  aria-label={`連線：${nodeLabel(a, pages)}到${nodeLabel(b, pages)}${e.label ? `（${e.label}）` : ''}`}
                  onFocus={() => host || setPicked({ kind: 'edge', id: e.id })}
                >
                  <path d={p.d} fill="none" stroke="transparent" strokeWidth={16} />
                  <path className="edge" d={p.d} strokeDasharray={e.dashed ? '6 5' : undefined} />
                  <path className="tip" d={arrow(p.end)} />
                  {e.both ? <path className="tip" d={arrow(p.start)} /> : null}
                  {e.label ? (
                    <text className="edge-label" x={p.mid.x} y={p.mid.y + 4}>
                      {e.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
            {nodes.map((n) => {
              const text = nodeLabel(n, pages);
              const rows = labelLines(text, perLine(n));
              const at = n.page === here;
              const p = progressOf(n.page ? docs[n.page] : undefined, sent);
              const done = p.total > 0 && p.done === p.total;
              const { w, h } = sizeOf(n);
              return (
                // biome-ignore lint/a11y/useSemanticElements: SVG 裡沒有 button
                <g
                  key={n.id}
                  data-node={n.id}
                  data-tint={n.tint}
                  data-picked={!host && node?.id === n.id}
                  data-here={at}
                  role="button"
                  tabIndex={0}
                  aria-current={at ? 'page' : undefined}
                  aria-label={`${text}${done ? '（卡片都送過了）' : ''}`}
                  className={host && !n.page ? '' : 'cursor-pointer'}
                  onFocus={() => setPicked({ kind: 'node', id: n.id })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && n.page) {
                      e.preventDefault();
                      openPage(n.page);
                    }
                  }}
                >
                  <title>{text}</title>
                  <path
                    className="node"
                    d={shapePath(n)}
                    strokeDasharray={n.dashed ? '6 5' : undefined}
                  />
                  {rows.map((l, i) => (
                    <text
                      // biome-ignore lint/suspicious/noArrayIndexKey: 同一格的第幾行
                      key={i}
                      x={n.x}
                      y={n.y + 5 + (i - (rows.length - 1) / 2) * 16}
                      fontWeight={at ? 700 : 400}
                    >
                      {l}
                    </text>
                  ))}
                  {done ? (
                    <g transform={`translate(${n.x + w / 2 - 12} ${n.y - h / 2 - 8})`}>
                      <circle cx={8} cy={8} r={9} fill="var(--success)" />
                      <Check x={2} y={2} width={12} height={12} color="var(--success-contrast)" />
                    </g>
                  ) : null}
                  {!host && node?.id === n.id && !wire ? (
                    <circle
                      data-handle={n.id}
                      cx={n.x + w / 2 + 14}
                      cy={n.y}
                      r={7}
                      fill="var(--accent)"
                      className="cursor-crosshair"
                    >
                      <title>拖到另一格就會連線</title>
                    </circle>
                  ) : null}
                </g>
              );
            })}
            {from && wire ? (
              <path
                className="edge"
                d={`M${from.x} ${from.y}L${wire.to.x} ${wire.to.y}`}
                strokeDasharray="4 4"
                pointerEvents="none"
              />
            ) : null}
          </g>
        </svg>
        {nodes.length ? null : (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-muted">
            <p>把每一頁排成流程圖，分支一眼就看得懂。內文裡有連到別頁的地方會自動連線。</p>
            <Button
              className="pointer-events-auto"
              variant="primary"
              icon={<Wand2 />}
              onClick={addAll}
            >
              從頁面產生流程圖
            </Button>
          </div>
        )}
        <div className="absolute right-2 bottom-2 flex gap-1">
          <IconButton size="sm" label="縮小" icon={<Minus />} onClick={() => zoom(1 / 1.25)} />
          <IconButton size="sm" label="放大" icon={<Plus />} onClick={() => zoom(1.25)} />
          <IconButton size="sm" label="整張圖放進畫面" icon={<Maximize />} onClick={fitView} />
        </div>
      </div>
      {host ? null : (
        <div className="flex min-h-11 flex-wrap items-center gap-2 px-3 py-2 text-xs text-muted">
          {node ? (
            <>
              <TextInput
                aria-label="格子上的字"
                className="h-7 w-36"
                placeholder={nodeLabel({ ...node, label: '' }, pages)}
                value={node.label}
                maxLength={LIMITS.name}
                onFocus={workGesture.begin}
                onBlur={workGesture.commit}
                onChange={(e) => editNode({ label: e.target.value })}
              />
              <Select
                size="sm"
                className="w-36"
                aria-label="對應的頁"
                value={node.page ?? NONE}
                onValueChange={(v) => editNode({ page: v === NONE ? null : v })}
                options={[
                  { value: NONE, label: '沒有對應的頁' },
                  ...pages.map((p) => ({ value: p.id, label: p.title || '（沒有標題）' })),
                ]}
              />
              <Select
                size="sm"
                className="w-20"
                aria-label="形狀"
                value={node.shape}
                onValueChange={(shape: Shape) => editNode({ shape })}
                options={SHAPES.map((s) => ({ value: s, label: SHAPE_NAMES[s] }))}
              />
              <Select
                size="sm"
                className="w-24"
                aria-label="格子的顏色"
                value={node.tint}
                onValueChange={(tint: Tint) => editNode({ tint })}
                options={TINTS.map((t) => ({ value: t, label: TINT_NAMES[t] }))}
              />
              <Toggle
                checked={node.dashed}
                onCheckedChange={(dashed) => editNode({ dashed })}
                label="虛線"
              />
              <Button
                size="sm"
                icon={<Spline />}
                onClick={() => setWire({ from: node.id, to: { x: node.x, y: node.y } })}
              >
                {wire ? '點要連到的格子' : '從這裡連線'}
              </Button>
              <IconButton
                size="sm"
                variant="ghost"
                label="刪除這一格"
                icon={<Trash2 />}
                onClick={() => remove(picked)}
              />
            </>
          ) : edge ? (
            <>
              <TextInput
                aria-label="連線上的字"
                className="h-7 w-44"
                placeholder="連線上的字，例如「成功」"
                value={edge.label}
                maxLength={LIMITS.name}
                onFocus={workGesture.begin}
                onBlur={workGesture.commit}
                onChange={(e) => editEdge({ label: e.target.value })}
              />
              <Toggle
                checked={edge.dashed}
                onCheckedChange={(dashed) => editEdge({ dashed })}
                label="虛線"
              />
              <Button
                size="sm"
                icon={<ArrowLeftRight />}
                pressed={edge.both}
                onClick={() => editEdge({ both: !edge.both })}
              >
                雙向
              </Button>
              <Button
                size="sm"
                icon={<ArrowRightLeft />}
                onClick={() => editEdge({ from: edge.to, to: edge.from })}
              >
                反過來
              </Button>
              <IconButton
                size="sm"
                variant="ghost"
                label="刪除這條連線"
                icon={<Trash2 />}
                onClick={() => remove(picked)}
              />
            </>
          ) : (
            <>
              <Button size="sm" icon={<Plus />} onClick={add}>
                加一格
              </Button>
              {nodes.length ? (
                <>
                  <Button size="sm" icon={<FilePlus2 />} onClick={addAll}>
                    補上還沒放的頁
                  </Button>
                  <Button size="sm" icon={<Wand2 />} onClick={tidy}>
                    自動排列
                  </Button>
                  <span>
                    拖曳格子搬動；點一格，再把右邊的圓點拖到另一格就會連線；點兩下翻到那一頁。
                  </span>
                </>
              ) : null}
            </>
          )}
        </div>
      )}
    </>
  );
}
