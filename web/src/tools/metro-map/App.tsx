/**
 * 路線圖：放站、接線、45 度自動走線，做虛構城市的捷運與鐵路圖；玩家版與主持人版、車廂路線條、站名牌。
 * 規格：docs/refactor/specs/metro-map.md。
 */
import { GitBranch, Plus, Trash2 } from 'lucide-react';
import { type PointerEvent, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Chips,
  Field,
  FieldRow,
  IconButton,
  Notice,
  Section,
  Segmented,
  Select,
  SortableList,
  Tabs,
  TextArea,
  useToast,
} from '@/ui';
import { DocToolShell, type NamedPicture, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { distToSegment, findRoute, type P, type View } from './layout';
import {
  type Anchor,
  addLine,
  addStation,
  appendNames,
  BENDS,
  CELL,
  type Direction,
  LIMITS,
  type Line,
  linkStation,
  type MetroDoc,
  removeStation,
  type State,
  type Station,
  segKey,
  tool,
} from './model';
import {
  boardLine,
  boardStation,
  boardStops,
  mapPicture,
  signPicture,
  stripPicture,
} from './picture';

const F = createDocFields(tool);
const range = (k: keyof typeof LIMITS) => ({ min: LIMITS[k][0], max: LIMITS[k][1], step: 1 });

type Kind = 'pl' | 'gm' | 'strip' | 'sign';
type Mode = 'move' | 'add' | 'link';
type TabId = 'lines' | 'station' | 'look' | 'board' | 'export';

const KINDS: { value: Kind; label: string }[] = [
  { value: 'gm', label: '主持人版' },
  { value: 'pl', label: '玩家版' },
  { value: 'strip', label: '車廂路線條' },
  { value: 'sign', label: '站名牌' },
];
const KIND_NAME: Record<Kind, string> = {
  gm: '主持人版',
  pl: '玩家版',
  strip: '車廂路線條',
  sign: '站名牌',
};
const STATES: { value: State; label: string }[] = [
  { value: 'open', label: '一般' },
  { value: 'closed', label: '停用' },
  { value: 'phantom', label: '不存在' },
];
const BEND_LABEL = {
  diag: '先斜後直',
  straight: '先直後斜',
  middle: '斜的在中間',
  direct: '直接拉直線',
};

const USAGE = [
  '在圖上拖車站移動位置；線會自動走水平、垂直與 45 度，站名會避開線。點一段線可以換轉彎的方式。',
  '「加站」：先選一條線，在空白的地方點一下就加一站並接上；點線的中間會插在兩站之間。',
  '「接線」：依序點車站，接到選好的線上；點最後一站拿掉、點第一站變成環狀。',
  '「路線」分頁可以一次貼很多站名；已經有的同名車站會直接接上，變成轉乘站。',
  '「不存在」的車站與路線只有主持人版看得到；玩家版可以整個隱藏、把站名塗掉，或照常顯示。',
  '預覽上方切換「車廂路線條」「站名牌」，在「車廂與站牌」分頁選哪條線、停在哪一站。',
];

const clampTo = (v: number, max: number) => Math.min(max, Math.max(0, v));
const snap = (v: number) => Math.round(v * 2) / 2;

/* ---------- 圖上的編輯層 ---------- */

interface EditState {
  mode: Mode;
  line: string;
  station: string | null;
  segment: string | null;
}

function MapEditor({
  d,
  view,
  edit,
  setEdit,
}: {
  d: MetroDoc;
  view: View;
  edit: EditState;
  setEdit: (p: Partial<EditState>) => void;
}) {
  const toast = useToast();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const { picture, origin, layout } = useMemo(() => mapPicture(d, view), [d, view]);
  const toCell = (e: { clientX: number; clientY: number }): P => {
    const m = svg.current?.getScreenCTM()?.inverse();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: (p.x - origin.x) / CELL, y: (p.y - origin.y) / CELL };
  };
  const line = d.lines.find((l) => l.id === edit.line);

  const addAt = (e: PointerEvent, insert?: { a: string; b: string }) => {
    const p = toCell(e);
    const x = snap(p.x);
    const y = snap(p.y);
    if (x < 0 || y < 0 || x > d.cols || y > d.rows) return;
    let made: Station | null = null;
    tool.edit((n) => {
      made = addStation(n, x, y);
      const l = n.lines.find((o) => o.id === edit.line);
      if (!made || !l) return;
      const id = (made as Station).id;
      if (insert) {
        for (let i = 0; i < l.stops.length; i++) {
          const a = l.stops[i] as string;
          const b = (l.stops[i + 1] ?? (l.loop ? l.stops[0] : undefined)) as string | undefined;
          if (b && segKey(a, b) === segKey(insert.a, insert.b)) {
            l.stops.splice(i + 1, 0, id);
            return;
          }
        }
      }
      l.stops.push(id);
    });
    if (made) setEdit({ station: (made as Station).id, segment: null });
    else toast({ title: '車站太多了，不能再加', tone: 'warning' });
  };

  const stationDown = (e: PointerEvent<SVGElement>, s: Station) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (edit.mode === 'link') {
      if (!line) {
        toast({ title: '先在「路線」分頁加一條線', tone: 'warning' });
        return;
      }
      tool.edit((n) => {
        const l = n.lines.find((o) => o.id === line.id);
        if (l) linkStation(l, s.id);
      });
      setEdit({ station: s.id, segment: null });
      return;
    }
    const p = toCell(e);
    drag.current = { id: s.id, dx: s.x - p.x, dy: s.y - p.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setEdit({ station: s.id, segment: null });
  };
  const stationMove = (e: PointerEvent<SVGElement>) => {
    const g = drag.current;
    if (!g) return;
    const p = toCell(e);
    const x = clampTo(snap(p.x + g.dx), d.cols);
    const y = clampTo(snap(p.y + g.dy), d.rows);
    const now = tool.now().stations.find((s) => s.id === g.id);
    if (!now || (now.x === x && now.y === y)) return;
    if (!g.moved) {
      g.moved = true;
      tool.gesture.begin();
    }
    tool.edit((n) => {
      const s = n.stations.find((o) => o.id === g.id);
      if (s) Object.assign(s, { x, y });
    });
  };
  const stationUp = () => {
    if (drag.current?.moved) tool.gesture.commit();
    drag.current = null;
  };
  const nudge = (s: Station, dx: number, dy: number) =>
    tool.edit((n) => {
      const o = n.stations.find((v) => v.id === s.id);
      if (o) Object.assign(o, { x: clampTo(o.x + dx, n.cols), y: clampTo(o.y + dy, n.rows) });
    });
  const removeAt = (s: Station) => {
    tool.edit((n) => removeStation(n, s.id));
    setEdit({ station: null });
  };

  return (
    <PictureStage
      picture={picture}
      label="路線圖"
      testId="metro-canvas"
      maxViewportHeight="calc(100dvh - 12rem)"
    >
      <svg
        ref={svg}
        className="absolute inset-0 size-full"
        viewBox={`0 0 ${picture.width} ${picture.height}`}
        aria-label="路線圖的編輯區"
        data-testid="metro-editor"
      >
        <g transform={`translate(${origin.x} ${origin.y})`}>
          <rect
            x={-origin.x}
            y={-origin.y}
            width={picture.width}
            height={picture.height}
            className={
              edit.mode === 'add' ? 'cursor-crosshair fill-transparent' : 'fill-transparent'
            }
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              if (edit.mode === 'add') addAt(e);
              else setEdit({ station: null, segment: null });
            }}
          />
          {layout.segments.map((s) => (
            <polyline
              key={s.key}
              points={s.pts.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              strokeWidth={Math.max(22, s.lines.length * d.lineWidth * 1.2)}
              className={
                edit.segment === s.key
                  ? 'cursor-pointer stroke-accent/40'
                  : 'cursor-pointer stroke-transparent hover:stroke-accent/20'
              }
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                if (edit.mode === 'add') {
                  addAt(e, s.lines.includes(edit.line) ? s : undefined);
                  return;
                }
                const p = toCell(e);
                const q = { x: p.x * CELL, y: p.y * CELL };
                /* 並排的線：點到哪一條附近就選哪一條 */
                let near = s.lines[0] as string;
                let best = Number.POSITIVE_INFINITY;
                for (const l of layout.lines)
                  if (s.lines.includes(l.line.id))
                    for (let i = 0; i + 1 < l.pts.length; i++) {
                      const v = distToSegment(q, l.pts[i] as P, l.pts[i + 1] as P);
                      if (v < best) {
                        best = v;
                        near = l.line.id;
                      }
                    }
                setEdit({ segment: s.key, station: null, line: near });
              }}
            />
          ))}
          {layout.stations.map(({ station: s, dots }) => {
            const p = dots.length
              ? {
                  x: dots.reduce((a, b) => a + b.p.x, 0) / dots.length,
                  y: dots.reduce((a, b) => a + b.p.y, 0) / dots.length,
                }
              : { x: s.x * CELL, y: s.y * CELL };
            return (
              // biome-ignore lint/a11y/useSemanticElements: SVG 的形狀沒辦法用 button 元素
              <circle
                key={s.id}
                cx={p.x}
                cy={p.y}
                r={18}
                role="button"
                tabIndex={0}
                aria-label={`車站 ${s.name || s.id}`}
                aria-pressed={edit.station === s.id}
                strokeWidth={3}
                className={`cursor-pointer touch-none fill-transparent outline-none focus-visible:stroke-accent ${
                  edit.station === s.id
                    ? 'stroke-accent'
                    : 'stroke-transparent hover:stroke-accent/50'
                }`}
                onPointerDown={(e) => stationDown(e, s)}
                onPointerMove={stationMove}
                onPointerUp={stationUp}
                onPointerCancel={stationUp}
                onKeyDown={(e) => {
                  const k = e.key;
                  const step = e.shiftKey ? 0.5 : 1;
                  if (k === 'ArrowLeft') nudge(s, -step, 0);
                  else if (k === 'ArrowRight') nudge(s, step, 0);
                  else if (k === 'ArrowUp') nudge(s, 0, -step);
                  else if (k === 'ArrowDown') nudge(s, 0, step);
                  else if (k === 'Delete' || k === 'Backspace') removeAt(s);
                  else if (k === 'Enter' || k === ' ') setEdit({ station: s.id, segment: null });
                  else return;
                  e.preventDefault();
                }}
              />
            );
          })}
        </g>
      </svg>
    </PictureStage>
  );
}

/* ---------- 路線 ---------- */

const DIRS: { value: Direction; label: string }[] = [
  { value: 'e', label: '往右' },
  { value: 'se', label: '往右下' },
  { value: 's', label: '往下' },
  { value: 'sw', label: '往左下' },
  { value: 'w', label: '往左' },
  { value: 'nw', label: '往左上' },
  { value: 'n', label: '往上' },
  { value: 'ne', label: '往右上' },
];

const onLine =
  <V,>(id: string, fn: (l: Line, v: V) => void) =>
  (d: MetroDoc, v: V) => {
    const l = d.lines.find((o) => o.id === id);
    if (l) fn(l, v);
  };
const lineOf = (d: MetroDoc, id: string) => d.lines.find((l) => l.id === id);

function LineFields({ id, setEdit }: { id: string; setEdit: (p: Partial<EditState>) => void }) {
  const toast = useToast();
  const line = tool.use((d) => lineOf(d, id));
  const stations = tool.use((d) => d.stations);
  const [names, setNames] = useState('');
  const [dir, setDir] = useState<Direction>('e');
  if (!line) return null;
  const by = new Map(stations.map((s) => [s.id, s]));
  const rows = line.stops.map((sid, i) => ({ key: `${i}-${sid}`, sid, i }));
  return (
    <>
      <Section title="這條線" persistKey="metro-map:line">
        <FieldRow columns={2}>
          <F.Text
            label="名稱"
            maxLength={30}
            get={(d) => lineOf(d, id)?.name ?? ''}
            set={onLine(id, (l, v) => {
              l.name = v;
            })}
          />
          <F.Text
            label="代號"
            hint="站號用，例如 R → R01。"
            maxLength={4}
            get={(d) => lineOf(d, id)?.code ?? ''}
            set={onLine(id, (l, v) => {
              l.code = v;
            })}
          />
        </FieldRow>
        <F.Color
          label="顏色"
          get={(d) => lineOf(d, id)?.color ?? '#000000'}
          set={onLine(id, (l, v) => {
            l.color = v;
          })}
        />
        <F.Seg<State>
          label="狀態"
          hint="「不存在」的線只有主持人版看得到。"
          options={STATES}
          get={(d) => lineOf(d, id)?.state ?? 'open'}
          set={onLine(id, (l, v) => {
            l.state = v;
          })}
        />
        <F.Switch
          label="環狀"
          get={(d) => lineOf(d, id)?.loop ?? false}
          set={onLine(id, (l, v) => {
            l.loop = v;
          })}
        />
        <F.Switch
          label="是支線"
          hint="不編站號、不列在圖例。"
          get={(d) => lineOf(d, id)?.branch ?? false}
          set={onLine(id, (l, v) => {
            l.branch = v;
          })}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<GitBranch />}
            onClick={() => {
              let made = '';
              tool.edit((d) => {
                const from = lineOf(d, id);
                made = (from && addLine(d, from)?.id) || '';
              });
              if (made) setEdit({ line: made, mode: 'link', segment: null });
            }}
          >
            加一條支線
          </Button>
          <Button
            icon={<Trash2 />}
            onClick={() => {
              tool.edit((d) => {
                d.lines = d.lines.filter((l) => l.id !== id);
              });
              setEdit({ line: tool.now().lines[0]?.id ?? '', segment: null });
            }}
          >
            刪掉這條線
          </Button>
        </div>
      </Section>
      <Section title={`停靠的站（${line.stops.length}）`} persistKey="metro-map:stops">
        <SortableList
          aria-label="停靠的站"
          items={rows}
          getId={(r) => r.key}
          mode="drop"
          onMove={(a, b) =>
            tool.edit((d) => {
              const l = lineOf(d, id);
              if (!l) return;
              const [x] = l.stops.splice(a, 1);
              if (x) l.stops.splice(b, 0, x);
            })
          }
          onSelect={(key) => setEdit({ station: key.slice(key.indexOf('-') + 1), segment: null })}
          empty={
            <p className="m-0 text-sm text-muted">
              還沒有站。用下面的欄位貼站名，或在圖上「加站」。
            </p>
          }
          renderItem={(r) => (
            <div className="flex min-w-0 items-center gap-2 py-1 pl-1">
              <span className="min-w-0 flex-1 truncate text-sm">
                {by.get(r.sid)?.name || '（沒有名字）'}
              </span>
              <Button
                size="sm"
                variant={line.skips.includes(r.sid) ? 'primary' : 'ghost'}
                aria-pressed={line.skips.includes(r.sid)}
                onClick={() =>
                  tool.edit((d) => {
                    const l = lineOf(d, id);
                    if (!l) return;
                    l.skips = l.skips.includes(r.sid)
                      ? l.skips.filter((x) => x !== r.sid)
                      : [...l.skips, r.sid];
                  })
                }
              >
                不停
              </Button>
              <IconButton
                size="sm"
                label={`從這條線拿掉 ${by.get(r.sid)?.name ?? ''}`}
                icon={<Trash2 />}
                onClick={() =>
                  tool.edit((d) => {
                    const l = lineOf(d, id);
                    if (!l) return;
                    l.stops.splice(r.i, 1);
                    l.skips = l.skips.filter((x) => l.stops.includes(x));
                  })
                }
              />
            </div>
          )}
        />
        <Field label="一次加好幾站" hint="一行一站，或用頓號、逗號分開。同名的站會接成轉乘站。">
          <TextArea
            rows={3}
            value={names}
            onChange={(e) => setNames(e.target.value)}
            data-testid="metro-names"
          />
        </Field>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field label="往哪個方向排">
              <Select<Direction> value={dir} onValueChange={setDir} options={DIRS} />
            </Field>
          </div>
          <Button
            icon={<Plus />}
            disabled={!names.trim()}
            onClick={() => {
              let n = 0;
              tool.edit((d) => {
                const l = lineOf(d, id);
                if (l) n = appendNames(d, l, names.split(/[\n、,，;；]+/), dir, 4);
              });
              toast({ title: `加了 ${n} 站`, tone: n ? 'success' : 'warning' });
              if (n) setNames('');
            }}
          >
            加站
          </Button>
        </div>
      </Section>
    </>
  );
}

function LinesTab({
  edit,
  setEdit,
}: {
  edit: EditState;
  setEdit: (p: Partial<EditState>) => void;
}) {
  const lines = tool.use((d) => d.lines);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="路線" persistKey="metro-map:lines">
        {lines.length ? (
          <Field label="編輯哪一條">
            <Select
              value={edit.line}
              onValueChange={(v) => setEdit({ line: v, segment: null })}
              options={lines.map((l) => ({
                value: l.id,
                label: `${l.code ? `${l.code} ` : ''}${l.name || '未命名'}${l.branch ? '（支線）' : ''}`,
              }))}
              data-testid="metro-line"
            />
          </Field>
        ) : null}
        <Button
          icon={<Plus />}
          onClick={() => {
            let made = '';
            tool.edit((d) => {
              made = addLine(d)?.id ?? '';
            });
            if (made) setEdit({ line: made, mode: 'add', segment: null });
          }}
        >
          加一條線
        </Button>
      </Section>
      {edit.line ? <LineFields key={edit.line} id={edit.line} setEdit={setEdit} /> : null}
    </div>
  );
}

/* ---------- 車站 ---------- */

const stationOf = (d: MetroDoc, id: string) => d.stations.find((s) => s.id === id);
const onStation =
  <V,>(id: string, fn: (s: Station, v: V) => void) =>
  (d: MetroDoc, v: V) => {
    const s = stationOf(d, id);
    if (s) fn(s, v);
  };

const ANCHOR_LABEL: Record<Anchor, string> = {
  auto: '自動',
  e: '右邊',
  w: '左邊',
  n: '上面',
  s: '下面',
  ne: '右上',
  se: '右下',
  nw: '左上',
  sw: '左下',
};

function StationTab({
  edit,
  setEdit,
}: {
  edit: EditState;
  setEdit: (p: Partial<EditState>) => void;
}) {
  const stations = tool.use((d) => d.stations);
  const bends = tool.use((d) => d.bends);
  const id = edit.station ?? '';
  const station = stations.find((s) => s.id === id);
  const [a = '', b = ''] = (edit.segment ?? '').split('|');
  const names = [a, b].map((x) => stations.find((s) => s.id === x)?.name || '？');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="車站" persistKey="metro-map:station">
        <Field label="編輯哪一站">
          <Select
            value={id}
            placeholder="在圖上點一站，或從這裡選"
            onValueChange={(v) => setEdit({ station: v, segment: null })}
            options={stations.map((s) => ({ value: s.id, label: s.name || `（${s.id}）` }))}
          />
        </Field>
        {station ? (
          <>
            <F.Text
              label="站名"
              testId="metro-station-name"
              maxLength={30}
              get={(d) => stationOf(d, id)?.name ?? ''}
              set={onStation(id, (s, v) => {
                s.name = v;
              })}
            />
            <F.Text
              label="小字"
              hint="外文名、舊名。"
              maxLength={40}
              get={(d) => stationOf(d, id)?.sub ?? ''}
              set={onStation(id, (s, v) => {
                s.sub = v;
              })}
            />
            <F.Seg<State>
              label="狀態"
              options={STATES}
              get={(d) => stationOf(d, id)?.state ?? 'open'}
              set={onStation(id, (s, v) => {
                s.state = v;
              })}
            />
            <F.Text
              label="主持人筆記"
              hint="只印在主持人版的下面。"
              rows={2}
              maxLength={200}
              get={(d) => stationOf(d, id)?.note ?? ''}
              set={onStation(id, (s, v) => {
                s.note = v;
              })}
            />
            <F.Pick<Anchor>
              label="站名放哪裡"
              get={(d) => stationOf(d, id)?.anchor ?? 'auto'}
              set={onStation(id, (s, v) => {
                s.anchor = v;
              })}
              options={(Object.keys(ANCHOR_LABEL) as Anchor[]).map((v) => ({
                value: v,
                label: ANCHOR_LABEL[v],
              }))}
            />
            <FieldRow columns={2}>
              <F.Num
                label="橫的位置"
                min={0}
                max={tool.now().cols}
                step={0.5}
                get={(d) => stationOf(d, id)?.x ?? 0}
                set={onStation(id, (s, v) => {
                  s.x = v;
                })}
              />
              <F.Num
                label="直的位置"
                min={0}
                max={tool.now().rows}
                step={0.5}
                get={(d) => stationOf(d, id)?.y ?? 0}
                set={onStation(id, (s, v) => {
                  s.y = v;
                })}
              />
            </FieldRow>
            <Button
              icon={<Trash2 />}
              onClick={() => {
                tool.edit((d) => removeStation(d, id));
                setEdit({ station: null });
              }}
            >
              刪掉這一站
            </Button>
          </>
        ) : null}
      </Section>
      {edit.segment ? (
        <Section title="轉彎" persistKey="metro-map:bend">
          <Field label={`${names[0]}－${names[1]}`} hint="先斜先直從第一個站名算起。">
            <Select
              value={bends[edit.segment] ?? 'auto'}
              onValueChange={(v) =>
                tool.edit((d) => {
                  const k = edit.segment as string;
                  if (v === 'auto') delete d.bends[k];
                  else d.bends[k] = v as (typeof BENDS)[number];
                })
              }
              options={[
                { value: 'auto', label: '自動' },
                ...BENDS.map((v) => ({ value: v as string, label: BEND_LABEL[v] })),
              ]}
              data-testid="metro-bend"
            />
          </Field>
        </Section>
      ) : null}
    </div>
  );
}

/* ---------- 外觀、車廂與站牌 ---------- */

const THEMES = [
  { value: 'light', label: '白底', paper: '#fbfaf5', ink: '#22252b' },
  { value: 'dark', label: '深色', paper: '#171a21', ink: '#eceff4' },
  { value: 'old', label: '舊海報', paper: '#eadfc3', ink: '#3a2b1c' },
  { value: 'blue', label: '藍圖', paper: '#123a5c', ink: '#e6f1fa' },
];

function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="文字" persistKey="metro-map:text">
        <F.Text label="標題" maxLength={60} {...F.on('title')} />
        <F.Text label="小標" maxLength={80} {...F.on('subtitle')} />
        <F.Text label="停用的站寫什麼" maxLength={12} {...F.on('closedText')} />
        <F.Seg
          label="玩家版的「不存在的車站」"
          {...F.on('phantom')}
          options={[
            { value: 'hide', label: '隱藏' },
            { value: 'smudge', label: '塗掉站名' },
            { value: 'show', label: '照常顯示' },
          ]}
        />
      </Section>
      <Section title="外觀" persistKey="metro-map:look">
        <Chips
          aria-label="配色"
          items={THEMES.map(({ value, label }) => ({ value, label }))}
          onPick={(v) => {
            const t = THEMES.find((x) => x.value === v);
            if (t) tool.edit((d) => void Object.assign(d, { paper: t.paper, ink: t.ink }));
          }}
        />
        <FieldRow columns={2}>
          <F.Color label="底色" {...F.on('paper')} />
          <F.Color label="文字" {...F.on('ink')} />
        </FieldRow>
        <F.Slide label="線的粗細" {...range('lineWidth')} unit="px" {...F.on('lineWidth')} />
        <F.Slide label="站名大小" {...range('labelSize')} unit="px" {...F.on('labelSize')} />
        <F.Seg
          label="車站的記號"
          {...F.on('marker')}
          options={[
            { value: 'ring', label: '空心圓' },
            { value: 'dot', label: '實心圓' },
          ]}
        />
        <F.Switch label="顯示站號" {...F.on('numbers')} />
        <F.Switch label="顯示圖例" {...F.on('legend')} />
        <FieldRow columns={2}>
          <F.Num
            label="寬"
            {...range('cols')}
            unit="格"
            get={(d) => d.cols}
            set={(d, v) => {
              d.cols = v;
              for (const s of d.stations) s.x = Math.min(s.x, v);
            }}
          />
          <F.Num
            label="高"
            {...range('rows')}
            unit="格"
            get={(d) => d.rows}
            set={(d, v) => {
              d.rows = v;
              for (const s of d.stations) s.y = Math.min(s.y, v);
            }}
          />
        </FieldRow>
      </Section>
    </div>
  );
}

function BoardTab({ view, setView }: { view: View; setView: (v: View) => void }) {
  const d = tool.use((x) => x);
  const line = boardLine(d, view);
  const stops = line ? boardStops(d, line, view).filter((x) => !x.skip) : [];
  const at = line ? boardStops(d, line, view)[boardStation(d, line, view)]?.s.id : undefined;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="車廂路線條與站名牌" persistKey="metro-map:board">
        <Field label="給誰看">
          <Segmented<View>
            value={view}
            onValueChange={setView}
            fullWidth
            options={[
              { value: 'pl', label: '玩家' },
              { value: 'gm', label: '主持人' },
            ]}
          />
        </Field>
        <Field label="哪條線">
          <Select
            value={line?.id ?? ''}
            placeholder="還沒有線"
            onValueChange={(v) =>
              tool.edit((x) => {
                x.board.line = v;
              })
            }
            options={d.lines
              .filter((l) => l.stops.length > 1 && (view === 'gm' || l.state !== 'phantom'))
              .map((l) => ({ value: l.id, label: l.name || l.code || '未命名' }))}
          />
        </Field>
        <Field label="停在哪一站">
          <Select
            value={at ?? ''}
            placeholder="沒有車站"
            onValueChange={(v) =>
              tool.edit((x) => {
                x.board.station = v;
              })
            }
            options={[...new Map(stops.map(({ s }) => [s.id, s])).values()].map((s) => ({
              value: s.id,
              label: s.name || `（${s.id}）`,
            }))}
          />
        </Field>
        <F.Switch
          label="往反方向開"
          get={(x) => x.board.reverse}
          set={(x, v) => {
            x.board.reverse = v;
          }}
        />
      </Section>
      <RouteFinder d={d} />
    </div>
  );
}

function RouteFinder({ d }: { d: MetroDoc }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [all, setAll] = useState(false);
  const name = (id?: string) => d.stations.find((s) => s.id === id)?.name || '？';
  const legs = useMemo(() => (from && to ? findRoute(d, from, to, all) : null), [d, from, to, all]);
  const options = d.stations.map((s) => ({ value: s.id, label: s.name || `（${s.id}）` }));
  return (
    <Section title="怎麼搭車" persistKey="metro-map:route" defaultOpen={false}>
      <FieldRow columns={2}>
        <Field label="從">
          <Select value={from} placeholder="選一站" onValueChange={setFrom} options={options} />
        </Field>
        <Field label="到">
          <Select value={to} placeholder="選一站" onValueChange={setTo} options={options} />
        </Field>
      </FieldRow>
      <Field label="算進不存在的線與站">
        <Segmented
          value={all ? 'yes' : 'no'}
          onValueChange={(v) => setAll(v === 'yes')}
          fullWidth
          options={[
            { value: 'no', label: '不算' },
            { value: 'yes', label: '算' },
          ]}
        />
      </Field>
      {from && to && from !== to ? (
        <p className="m-0 text-sm" data-testid="metro-route">
          {legs
            ? `${legs
                .map(
                  (l) =>
                    `搭${l.line.name || l.line.code || '未命名'}從${name(l.stops[0])}到${name(l.stops[l.stops.length - 1])}（${l.stops.length - 1} 站）`,
                )
                .join('，轉')}。`
            : '搭不到：沒有線連過去，或車站停用。'}
        </p>
      ) : null}
    </Section>
  );
}

/* ---------- 匯出 ---------- */

function pictureOf(d: MetroDoc, kind: Kind, board: View) {
  return kind === 'strip'
    ? stripPicture(d, board)
    : kind === 'sign'
      ? signPicture(d, board)
      : mapPicture(d, kind).picture;
}

function ExportTab({ d, kind, board }: { d: MetroDoc; kind: Kind; board: View }) {
  const picture = useMemo(() => pictureOf(d, kind, board), [d, kind, board]);
  const base = d.title.trim() || '路線圖';
  return (
    <PictureExport
      current={{ name: `${base}-${KIND_NAME[kind]}`, picture }}
      bundle={{
        label: '全部打包（ZIP，含每條線的路線條）',
        name: base,
        build: () => {
          const pictures: NamedPicture[] = [
            { name: '1-玩家版', picture: mapPicture(d, 'pl').picture },
            { name: '2-主持人版', picture: mapPicture(d, 'gm').picture },
          ];
          for (const l of d.lines) {
            if (l.state === 'phantom' || l.stops.length < 2) continue;
            const one = { ...d, board: { ...d.board, line: l.id } };
            const name = l.name || l.code || l.id;
            pictures.push({
              name: `車廂路線條-${pictures.length - 1}-${name}`,
              picture: stripPicture(one, 'pl'),
            });
          }
          pictures.push({ name: '站名牌', picture: signPicture(d, 'pl') });
          return { pictures };
        },
      }}
    />
  );
}

export function App() {
  const now = tool.use((d) => d);
  const d = useDeferredValue(now);
  const [kind, setKind] = useState<Kind>('gm');
  const [board, setBoard] = useState<View>('pl');
  const [tab, setTab] = useState<TabId>('lines');
  const [edit, set] = useState<EditState>(() => ({
    mode: 'move',
    line: tool.now().lines[0]?.id ?? '',
    station: null,
    segment: null,
  }));
  const setEdit = (p: Partial<EditState>) => {
    set((e) => ({ ...e, ...p }));
    if (p.station || p.segment) setTab((t) => (t === 'export' || t === 'board' ? t : 'station'));
  };
  /* 復原或開檔後，選著的線、站可能不在了 */
  useEffect(() => {
    set((e) => ({
      ...e,
      line: now.lines.some((l) => l.id === e.line) ? e.line : (now.lines[0]?.id ?? ''),
      station: now.stations.some((s) => s.id === e.station) ? e.station : null,
      segment: e.segment?.split('|').every((x) => now.stations.some((s) => s.id === x))
        ? e.segment
        : null,
    }));
  }, [now.lines, now.stations]);
  const line = now.lines.find((l) => l.id === edit.line);
  const map = kind === 'pl' || kind === 'gm';
  const boardPicture = useMemo(
    () => (kind === 'strip' || kind === 'sign' ? pictureOf(d, kind, board) : null),
    [d, kind, board],
  );
  return (
    <DocToolShell
      tool={tool}
      usage={USAGE}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'lines', label: '路線', content: <LinesTab edit={edit} setEdit={setEdit} /> },
            {
              value: 'station',
              label: '車站',
              content: <StationTab edit={edit} setEdit={setEdit} />,
            },
            { value: 'look', label: '外觀', content: <LookTab /> },
            {
              value: 'board',
              label: '車廂與站牌',
              content: <BoardTab view={board} setView={setBoard} />,
            },
            {
              value: 'export',
              label: '匯出',
              content: <ExportTab d={d} kind={kind} board={board} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<Kind>
              aria-label="看哪一張"
              value={kind}
              onValueChange={(v) => {
                setKind(v);
                if (v === 'strip' || v === 'sign') setTab((t) => (t === 'export' ? t : 'board'));
              }}
              options={KINDS}
            />
            {map ? (
              <Segmented<Mode>
                aria-label="在圖上做什麼"
                value={edit.mode}
                onValueChange={(mode) => setEdit({ mode })}
                options={[
                  { value: 'move', label: '移動' },
                  { value: 'add', label: '加站' },
                  { value: 'link', label: '接線' },
                ]}
              />
            ) : null}
          </div>
          {map && edit.mode !== 'move' ? (
            <Notice tone="info">
              {line
                ? edit.mode === 'add'
                  ? `點空白的地方，在「${line.name || '未命名'}」後面加一站；點線的中間會插進去。`
                  : `依序點車站，接到「${line.name || '未命名'}」後面；再點最後一站拿掉，點第一站變成環狀。`
                : '先在「路線」分頁加一條線。'}
            </Notice>
          ) : null}
          {boardPicture ? (
            <PictureStage picture={boardPicture} label={KIND_NAME[kind]} testId="metro-board" />
          ) : (
            <MapEditor d={d} view={kind as View} edit={edit} setEdit={setEdit} />
          )}
        </div>
      }
    />
  );
}
