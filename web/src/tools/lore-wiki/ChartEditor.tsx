/** 編輯關係圖：拖曳排人、連線、線的樣子 */
import { ArrowLeftRight, Cable, Network, Plus, Trash2, UserPlus } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  Button,
  cn,
  Dialog,
  Field,
  Notice,
  Section,
  Segmented,
  TextInput,
  useConfirm,
  useMediaQuery,
  useToast,
} from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { type PictureHandle, PictureHandles } from '@/ui/PictureHandles';
import { chartPicture, layoutChart, tidyChart, whoIs } from './chart';
import { assets, useBitmaps } from './images';
import {
  CHART_BACKS,
  CHART_SIZES,
  type Chart,
  type ChartEdge,
  type ChartNode,
  type ChartSize,
  KIND_NAMES,
  LINE_DIRS,
  LINE_STYLES,
  type LineDir,
  type LineStyle,
  MAX,
  NODE_SHAPES,
  type NodeShape,
  newEdge,
  newNode,
  type WikiDoc,
} from './model';
import { editChart, removeChart, tool } from './store';

const F = createDocFields(tool);
const SHAPE_NAMES: Record<NodeShape, string> = {
  circle: '圓',
  rounded: '方',
  diamond: '菱形',
  hexagon: '六角',
};
const STYLE_NAMES: Record<LineStyle, string> = {
  solid: '實線',
  dashed: '虛線',
  dotted: '點線',
  wavy: '波浪',
  zigzag: '鋸齒',
};
const DIR_NAMES: Record<LineDir, string> = { one: '單向', both: '雙向', none: '沒有箭頭' };
const SIZE_NAMES: Record<ChartSize, string> = {
  wide: '橫 3:2',
  long: '橫 16:9',
  square: '正方',
  tall: '直 3:4',
};
const BACK_NAMES: Record<(typeof CHART_BACKS)[number], string> = {
  plain: '素色',
  dots: '點',
  grid: '方格',
  rings: '同心圓',
};
const PAPERS = [
  '#f7f5f0',
  '#ffffff',
  '#eef3ee',
  '#fbeef1',
  '#1d212a',
  '#16203a',
  '#2a1418',
] as const;

const chartOf = (d: WikiDoc, id: string) => d.charts.find((c) => c.id === id);
const onChart = <V,>(id: string, get: (c: Chart) => V, set: (c: Chart, v: V) => void, none: V) => ({
  get: (d: WikiDoc): V => {
    const c = chartOf(d, id);
    return c ? get(c) : none;
  },
  set: (d: WikiDoc, v: V) => {
    const c = chartOf(d, id);
    if (c) set(c, v);
  },
});
const onNode = <K extends keyof ChartNode>(chart: string, id: string, key: K, none: ChartNode[K]) =>
  onChart(
    chart,
    (c) => c.nodes.find((n) => n.id === id)?.[key] ?? none,
    (c, v) => {
      const n = c.nodes.find((x) => x.id === id);
      if (n) n[key] = v;
    },
    none,
  );
const onEdge = <K extends keyof ChartEdge>(chart: string, id: string, key: K, none: ChartEdge[K]) =>
  onChart(
    chart,
    (c) => c.edges.find((e) => e.id === id)?.[key] ?? none,
    (c, v) => {
      const e = c.edges.find((x) => x.id === id);
      if (e) e[key] = v;
    },
    none,
  );

export function ChartEditor({ chart }: { chart: Chart }) {
  const pages = tool.use((d) => d.pages);
  const confirm = useConfirm();
  const toast = useToast();
  const wide = useMediaQuery('(min-width: 1280px)');
  const [pick, setPick] = useState<string | null>(null);
  /** 連線中：第一個人 */
  const [wire, setWire] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [w, h] = CHART_SIZES[chart.size];
  const images = useMemo(
    () => [...new Set(chart.nodes.flatMap((n) => whoIs(n, pages).face?.image.id ?? []))],
    [chart.nodes, pages],
  );
  const bitmaps = useBitmaps(images);
  const picture = useMemo(() => chartPicture(chart, pages, bitmaps), [chart, pages, bitmaps]);
  const layout = useMemo(() => layoutChart(chart, pages), [chart, pages]);
  const node = chart.nodes.find((n) => n.id === pick);
  const edge = chart.edges.find((e) => e.id === pick);
  const nameOf = (id: string) => {
    const n = chart.nodes.find((x) => x.id === id);
    return n ? whoIs(n, pages).name : '';
  };

  /** 剛連到的人：滑鼠按下時已經連好，放開時的那一下不要又改選他 */
  const wired = useRef('');
  const select = (id: string) => {
    if (wired.current === id) {
      wired.current = '';
      return;
    }
    wired.current = '';
    const target = chart.nodes.find((n) => n.id === id);
    if (wire === '' && target) {
      setWire(id);
      setPick(id);
      return;
    }
    if (wire && target && wire !== id) {
      if (chart.edges.length >= MAX.edges) {
        toast({ title: `最多 ${MAX.edges} 條線`, tone: 'warning' });
        return;
      }
      const e = newEdge(wire, id);
      editChart(chart.id, (c) => {
        c.edges.push({ ...e, color: c.nodes.find((n) => n.id === wire)?.color ?? e.color });
      });
      setWire(null);
      setPick(e.id);
      wired.current = id;
      return;
    }
    setPick(id);
  };
  const handles: PictureHandle[] = [
    ...layout.edges.map(({ edge: e, mid }) => ({
      id: e.id,
      label: `關係：${nameOf(e.from)}和${nameOf(e.to)}${e.label ? `（${e.label}）` : ''}`,
      x: mid.x,
      y: mid.y,
      w: Math.max(70, e.label.length * 22 + 30),
      h: 44,
    })),
    ...layout.nodes.map(({ node: n, who }) => ({
      id: n.id,
      label: who.name,
      x: n.x,
      y: n.y + 14,
      w: n.size * 1.08,
      h: n.size * 1.08 + 28,
    })),
  ];
  const move = (id: string, x: number, y: number) =>
    editChart(chart.id, (c) => {
      const n = c.nodes.find((k) => k.id === id);
      if (n) {
        n.x = x;
        n.y = Math.max(0, y - 14);
        return;
      }
      /* 拖線上的字：往旁邊彎 */
      const e = c.edges.find((k) => k.id === id);
      const shown = layout.edges.find((k) => k.edge.id === id);
      const a = c.nodes.find((k) => k.id === e?.from);
      const b = c.nodes.find((k) => k.id === e?.to);
      if (!e || !a || !b || !shown) return;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const by = ((x - shown.mid.x) * -(b.y - a.y) + (y - shown.mid.y) * (b.x - a.x)) / len;
      e.bend = Math.round(Math.min(400, Math.max(-400, e.bend + by)));
    });
  const tidy = () => {
    const at = tidyChart(chart);
    editChart(chart.id, (c) => {
      c.nodes.forEach((n, i) => {
        const q = at[i];
        if (q) Object.assign(n, q);
      });
      for (const e of c.edges) e.bend = 0;
    });
  };
  const remove = () => {
    if (!pick) return;
    editChart(chart.id, (c) => {
      c.nodes = c.nodes.filter((n) => n.id !== pick);
      c.edges = c.edges.filter((e) => e.id !== pick && e.from !== pick && e.to !== pick);
    });
    setPick(null);
    setWire(null);
  };

  return (
    <div className="grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button icon={<UserPlus />} onClick={() => setAdding(true)} data-testid="add-people">
            放人進來
          </Button>
          <Button
            icon={<Cable />}
            pressed={wire !== null}
            disabled={chart.nodes.length < 2}
            data-testid="wire"
            onClick={() => setWire(wire === null ? (node ? node.id : '') : null)}
          >
            連線
          </Button>
          <Button icon={<Network />} disabled={!chart.nodes.length} onClick={tidy}>
            排整齊
          </Button>
          <Button icon={<Trash2 />} disabled={!node && !edge} onClick={remove}>
            刪掉選到的
          </Button>
        </div>
        {wire !== null ? (
          <Notice tone="info">
            {wire ? `從「${nameOf(wire)}」連到誰？按另一個人。` : '先按第一個人，再按第二個人。'}
          </Notice>
        ) : null}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: 只是接住把手冒上來的按鍵 */}
        <div
          onKeyDown={(e) => {
            wired.current = '';
            if (e.key === 'Delete' || e.key === 'Backspace') {
              if ((e.target as Element).closest('fieldset')) {
                e.preventDefault();
                remove();
              }
            }
            if (e.key === 'Escape') setWire(null);
          }}
        >
          <PictureStage picture={picture} label="關係圖" testId="chart-canvas" sharp>
            <PictureHandles
              label="人與關係，可以拖曳"
              width={w}
              height={h}
              items={handles}
              selectedId={pick}
              onSelect={select}
              onMove={move}
              gesture={tool.gesture}
            />
          </PictureStage>
        </div>
        {chart.nodes.length ? (
          <p className="m-0 text-xs text-muted">
            拖曳人可以移動，拖曳線上的字可以讓線彎一點。選到之後在{wide ? '右邊' : '下面'}改。
          </p>
        ) : (
          <Notice tone="info">還是空的。按「放人進來」選角色頁，或放一個還沒有頁面的人。</Notice>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        {node ? <NodePanel key={node.id} chart={chart} node={node} /> : null}
        {edge ? (
          <EdgePanel
            key={edge.id}
            chart={chart}
            edge={edge}
            names={[nameOf(edge.from), nameOf(edge.to)]}
          />
        ) : null}
        <Section title="這張圖" persistKey="lore-wiki:chart">
          <div className="flex flex-col gap-3">
            <F.Text
              label="標題"
              maxLength={MAX.title}
              {...onChart(
                chart.id,
                (c) => c.title,
                (c, v) => {
                  c.title = v;
                },
                '',
              )}
            />
            <F.Switch
              label="不公開"
              hint="匯出的網頁不會有這張圖"
              {...onChart(
                chart.id,
                (c) => c.secret,
                (c, v) => {
                  c.secret = v;
                },
                false,
              )}
            />
            <F.Pick
              label="大小"
              {...onChart(
                chart.id,
                (c) => c.size,
                (c, v) => {
                  const [fw, fh] = CHART_SIZES[c.size];
                  const [tw, th] = CHART_SIZES[v];
                  for (const n of c.nodes) {
                    n.x = Math.round((n.x / fw) * tw);
                    n.y = Math.round((n.y / fh) * th);
                  }
                  c.size = v;
                },
                'wide' as ChartSize,
              )}
              options={(Object.keys(CHART_SIZES) as ChartSize[]).map((s) => ({
                value: s,
                label: `${SIZE_NAMES[s]}（${CHART_SIZES[s].join(' × ')}）`,
              }))}
            />
            <Field label="底色">
              <div className="flex flex-wrap gap-1.5">
                {PAPERS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`底色 ${c}`}
                    aria-pressed={chart.back === c}
                    onClick={() =>
                      editChart(chart.id, (x) => {
                        x.back = c;
                      })
                    }
                    className="size-7 cursor-pointer rounded-sm border border-border-strong focus-visible:focus-ring aria-pressed:outline-2 aria-pressed:outline-accent"
                    style={{ background: c }}
                  />
                ))}
              </div>
            </Field>
            <F.Color
              label="自訂底色"
              {...onChart(
                chart.id,
                (c) => c.back,
                (c, v) => {
                  c.back = v;
                },
                '#ffffff',
              )}
            />
            <F.Seg
              label="底紋"
              {...onChart(
                chart.id,
                (c) => c.pattern,
                (c, v) => {
                  c.pattern = v;
                },
                'plain' as Chart['pattern'],
              )}
              options={CHART_BACKS.map((b) => ({ value: b, label: BACK_NAMES[b] }))}
            />
            <Button
              size="sm"
              className="self-start"
              icon={<Trash2 />}
              onClick={async () => {
                if (
                  await confirm({
                    title: `刪除「${chart.title}」？`,
                    description: '按復原可以拿回來。',
                    confirmLabel: '刪除',
                    danger: true,
                  })
                )
                  removeChart(chart.id);
              }}
            >
              刪除這張圖
            </Button>
          </div>
        </Section>
        <Section title="存成圖片" persistKey="lore-wiki:chart-out" defaultOpen={false}>
          <PictureExport current={{ name: chart.title, picture }} />
        </Section>
      </div>
      <PeopleDialog
        open={adding}
        onClose={() => setAdding(false)}
        chart={chart}
        onAdded={(id) => setPick(id)}
      />
    </div>
  );
}

function PeopleDialog({
  open,
  onClose,
  chart,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  chart: Chart;
  onAdded: (id: string) => void;
}) {
  const pages = tool.use((d) => d.pages);
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const inside = new Set(chart.nodes.map((n) => n.page));
  const left = pages
    .filter((p) => !inside.has(p.id) && p.title.includes(query.trim()))
    .sort((a, b) => Number(b.kind === 'chara') - Number(a.kind === 'chara'));
  const room = MAX.nodes - chart.nodes.length;
  const put = () => {
    const [w, h] = CHART_SIZES[chart.size];
    const count = chart.nodes.length;
    const people = [
      ...picked.map((page) => ({ page, name: '' })),
      ...(name.trim() ? [{ page: '', name: name.trim() }] : []),
    ].slice(0, room);
    const made = people.map((p, i) => {
      /* 繞著中間排一圈，不會全疊在一起 */
      const k = count + i;
      const t = k * 2.4;
      const r = Math.min(0.36, 0.13 + k * 0.045);
      return newNode(
        k,
        Math.round(w / 2 + Math.cos(t) * w * r),
        Math.round(h / 2 - 20 + Math.sin(t) * h * r),
        p.page,
        p.name,
      );
    });
    if (made.length)
      editChart(chart.id, (c) => {
        c.nodes.push(...made);
      });
    const last = made.at(-1);
    if (last) onAdded(last.id);
    setPicked([]);
    setName('');
    setQuery('');
    onClose();
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="放人進來"
      description={`最多 ${MAX.nodes} 個人，還可以放 ${room} 個。`}
      footer={
        <Button
          variant="primary"
          icon={<Plus />}
          disabled={(!picked.length && !name.trim()) || room < 1}
          onClick={put}
          data-testid="people-ok"
        >
          放進去
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="從頁面選（可以選好幾個）">
          <TextInput
            placeholder="找一頁"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Field>
        <ul className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2" aria-label="頁面">
          {left.map((p) => {
            const on = picked.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setPicked(on ? picked.filter((x) => x !== p.id) : [...picked, p.id])
                  }
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2 rounded-sm border border-border px-2 py-1.5 text-left text-sm hover:border-accent focus-visible:focus-ring',
                    on && 'border-accent bg-accent-soft',
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{p.title}</span>
                  <span className="text-xs text-muted">{KIND_NAMES[p.kind]}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {left.length ? null : <p className="m-0 text-sm text-muted">沒有還沒放進來的頁。</p>}
        <Field label="還沒有頁面的人">
          <TextInput
            placeholder="名字"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
      </div>
    </Dialog>
  );
}

function NodePanel({ chart, node }: { chart: Chart; node: ChartNode }) {
  const pages = tool.use((d) => d.pages);
  const page = pages.find((p) => p.id === node.page);
  const NONE = '-';
  return (
    <Section title={`人：${whoIs(node, pages).name}`} fixed>
      <div className="flex flex-col gap-3" data-testid="node-panel">
        <F.Pick
          label="連到哪一頁"
          get={(d) => chartOf(d, chart.id)?.nodes.find((n) => n.id === node.id)?.page || NONE}
          set={(d, v) => {
            const n = chartOf(d, chart.id)?.nodes.find((x) => x.id === node.id);
            if (n) n.page = v === NONE ? '' : v;
          }}
          options={[
            { value: NONE, label: '沒有頁面' },
            ...pages.map((p) => ({ value: p.id, label: p.title })),
          ]}
        />
        <F.Text
          label="顯示的名字"
          placeholder={page?.title ?? '名字'}
          maxLength={60}
          {...onNode(chart.id, node.id, 'name', '')}
        />
        <F.Text
          label="名字下面的小字"
          placeholder="職業、立場"
          maxLength={60}
          {...onNode(chart.id, node.id, 'sub', '')}
        />
        <F.Slide
          label="大小"
          min={60}
          max={260}
          unit="px"
          {...onNode(chart.id, node.id, 'size', 130)}
        />
        <F.Seg
          label="外形"
          {...onNode(chart.id, node.id, 'shape', 'circle')}
          options={NODE_SHAPES.map((s) => ({ value: s, label: SHAPE_NAMES[s] }))}
        />
        <F.Color label="顏色" {...onNode(chart.id, node.id, 'color', '#5b6472')} />
        <Field label={page?.info.image ? '換一張圖（不換就用頁面的）' : '圖'}>
          <DocImage
            assets={assets}
            value={node.image}
            library="item"
            onChange={(v) =>
              editChart(chart.id, (c) => {
                const n = c.nodes.find((x) => x.id === node.id);
                if (n) n.image = v;
              })
            }
          />
        </Field>
      </div>
    </Section>
  );
}

function EdgePanel({
  chart,
  edge,
  names,
}: {
  chart: Chart;
  edge: ChartEdge;
  names: [string, string];
}) {
  return (
    <Section title={`關係：${names[0]}和${names[1]}`} fixed>
      <div className="flex flex-col gap-3" data-testid="edge-panel">
        <F.Text
          label="線上的字"
          placeholder="青梅竹馬、仇人…"
          maxLength={60}
          testId="edge-label"
          {...onEdge(chart.id, edge.id, 'label', '')}
        />
        <Field label="箭頭">
          <Segmented
            aria-label="箭頭"
            fullWidth
            value={edge.dir}
            onValueChange={(v) =>
              editChart(chart.id, (c) => {
                const e = c.edges.find((x) => x.id === edge.id);
                if (e) e.dir = v;
              })
            }
            options={LINE_DIRS.map((d) => ({ value: d, label: DIR_NAMES[d] }))}
          />
        </Field>
        {edge.dir === 'one' ? (
          <Button
            size="sm"
            className="self-start"
            icon={<ArrowLeftRight />}
            onClick={() =>
              editChart(chart.id, (c) => {
                const e = c.edges.find((x) => x.id === edge.id);
                if (!e) return;
                const from = e.from;
                e.from = e.to;
                e.to = from;
                e.bend = -e.bend;
              })
            }
          >
            改成從「{names[1]}」指向「{names[0]}」
          </Button>
        ) : null}
        <F.Seg
          label="線"
          {...onEdge(chart.id, edge.id, 'style', 'solid')}
          options={LINE_STYLES.map((s) => ({ value: s, label: STYLE_NAMES[s] }))}
        />
        <F.Color label="顏色" {...onEdge(chart.id, edge.id, 'color', '#4a4f58')} />
        <F.Slide
          label="粗細"
          min={1}
          max={12}
          unit="px"
          {...onEdge(chart.id, edge.id, 'width', 4)}
        />
        <F.Slide label="往旁邊彎" min={-400} max={400} {...onEdge(chart.id, edge.id, 'bend', 0)} />
      </div>
    </Section>
  );
}
