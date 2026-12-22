/**
 * 星域圖：六角格的星圖，隨機產生星系、行星、勢力與航線，再逐格修改；主持人版與玩家版、星系檔案、算航程。
 * 規格：docs/refactor/specs/star-map.md。
 */
import { Dices, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { type KeyboardEvent, useDeferredValue, useMemo, useRef, useState } from 'react';
import {
  Button,
  Field,
  FieldRow,
  IconButton,
  Notice,
  Section,
  Segmented,
  Select,
  Tabs,
  useToast,
} from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  type Density,
  type Faction,
  generateSector,
  type LaneKind,
  MAX_FACTIONS,
  MAX_WORLDS,
  type NameStyle,
  type SectorOptions,
  type Seen,
  type System,
  type World,
} from './generate';
import { type Cell, coord, corner } from './hex';
import {
  addSystem,
  at,
  LIMITS,
  laneDays,
  removeSystem,
  rerollSystem,
  resize,
  routeKey,
  type StarDoc,
  THEMES,
  type ThemeId,
  toggleRoute,
  tool,
  type View,
} from './model';
import { cardPicture, findPath, handbook, mapPicture, VIEW_NAME } from './picture';
import {
  FACTION_COLORS,
  LEVELS,
  PEOPLE,
  STAR_IDS,
  STARS,
  type StarId,
  WORLD_KINDS,
  WORLDS,
  type WorldKind,
} from './words';

const F = createDocFields(tool);
const NONE = '-';
type Mode = 'pick' | 'move' | 'link';
type What = 'map' | 'card';

const USAGE = [
  '「星域」分頁調格數、星系多寡、勢力數，按「產生新的星域」整張重來；不喜歡就再按，或用復原回到上一張。',
  '點一格選星系，在「星系」分頁改名字、星的種類、行星與傳聞；點空的格子可以加一個星系。',
  '「搬移」：先點星系，再點空的格子。「接航線」：先點一個星系，再點另一個；已經有航線就會拿掉。',
  '每個星系可以設定玩家知道多少：全部、只知道有一顆星、完全不知道。玩家版的圖會跟著變。',
  '「航程」分頁算兩個星系之間怎麼走最快，也可以用玩家知道的航線算。',
  '預覽上方切換主持人版與玩家版、星圖與單一星系的檔案。「匯出」可以整組打包成 ZIP，含主持人手冊。',
];

/* ---------- 圖上的編輯層 ---------- */

interface Pick {
  cell: Cell | null;
  /** 搬移、接航線時先點的那一個 */
  first: string | null;
}

function MapEditor({
  d,
  view,
  mode,
  pick,
  setPick,
  path,
}: {
  d: StarDoc;
  view: View;
  mode: Mode;
  pick: Pick;
  setPick: (p: Pick) => void;
  path: readonly string[] | undefined;
}) {
  const toast = useToast();
  const svg = useRef<SVGSVGElement>(null);
  const { picture, origin } = useMemo(() => mapPicture(d, view, path), [d, view, path]);
  const { cols, rows } = d.options;
  const act = (cell: Cell) => {
    const here = at(d, cell);
    const first = d.systems.find((s) => s.id === pick.first);
    if (mode === 'move' && first && !here) {
      tool.edit((n) => {
        const s = n.systems.find((v) => v.id === first.id);
        if (s) Object.assign(s, { x: cell.x, y: cell.y });
      });
      setPick({ cell, first: null });
      return;
    }
    if (mode === 'link' && first && here && here.id !== first.id) {
      let on = false;
      tool.edit((n) => {
        on = toggleRoute(n, first.id, here.id);
      });
      toast({
        title: `${on ? '接上' : '拿掉'}航線：${first.name || coord(first)}－${here.name || coord(here)}`,
        tone: 'success',
      });
      setPick({ cell, first: here.id });
      return;
    }
    setPick({ cell, first: mode === 'pick' ? null : (here?.id ?? null) });
  };
  const key = (e: KeyboardEvent, cell: Cell) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      e.key
    ];
    if (e.key === 'Enter' || e.key === ' ') act(cell);
    else if (step) {
      const x = Math.min(cols - 1, Math.max(0, cell.x + (step[0] as number)));
      const y = Math.min(rows - 1, Math.max(0, cell.y + (step[1] as number)));
      svg.current?.querySelector<SVGElement>(`[data-cell="${x},${y}"]`)?.focus();
    } else return;
    e.preventDefault();
  };
  const tab = pick.cell ?? { x: 0, y: 0 };
  const cells: Cell[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push({ x, y });
  return (
    <PictureStage
      picture={picture}
      label="星域圖"
      testId="star-canvas"
      maxViewportHeight="calc(100dvh - 12rem)"
    >
      <svg
        ref={svg}
        className="absolute inset-0 size-full"
        viewBox={`0 0 ${picture.width} ${picture.height}`}
        aria-label="星域圖的編輯區，用方向鍵換格"
        data-testid="star-editor"
      >
        <g transform={`translate(${origin.x} ${origin.y})`}>
          {cells.map((c) => {
            const s = at(d, c);
            const on = pick.cell?.x === c.x && pick.cell.y === c.y;
            const first = !!s && s.id === pick.first;
            return (
              // biome-ignore lint/a11y/useSemanticElements: SVG 的形狀沒辦法用 button 元素
              <polygon
                key={`${c.x},${c.y}`}
                points={Array.from({ length: 6 }, (_, i) => {
                  const p = corner(c, i, 57);
                  return `${p.x},${p.y}`;
                }).join(' ')}
                role="button"
                data-cell={`${c.x},${c.y}`}
                tabIndex={tab.x === c.x && tab.y === c.y ? 0 : -1}
                aria-label={`${coord(c)} ${s ? s.name || '未命名' : '空的'}`}
                aria-pressed={on}
                strokeWidth={4}
                className={`cursor-pointer outline-none focus-visible:stroke-accent ${
                  first
                    ? 'fill-accent/30 stroke-accent'
                    : on
                      ? 'fill-accent/15 stroke-accent'
                      : 'fill-transparent stroke-transparent hover:stroke-accent/50'
                }`}
                onClick={() => act(c)}
                onKeyDown={(e) => key(e, c)}
              />
            );
          })}
        </g>
      </svg>
    </PictureStage>
  );
}

/* ---------- 星域 ---------- */

const opt = <K extends keyof SectorOptions>(k: K) => ({
  get: (d: StarDoc): SectorOptions[K] => d.options[k],
  set: (d: StarDoc, v: SectorOptions[K]) => {
    d.options[k] = v;
  },
});

const onFaction = <K extends 'name' | 'color'>(id: string, k: K) => ({
  get: (d: StarDoc): string => d.factions.find((f) => f.id === id)?.[k] ?? '',
  set: (d: StarDoc, v: string) => {
    const f = d.factions.find((o) => o.id === id);
    if (f) f[k] = v;
  },
});

function SizeFields() {
  const cols = tool.use((d) => d.options.cols);
  const rows = tool.use((d) => d.options.rows);
  const lost = (c: number, r: number) =>
    tool.now().systems.filter((s) => s.x >= c || s.y >= r).length;
  const toast = useToast();
  const change = (c: number, r: number) => {
    const n = lost(c, r);
    tool.edit((d) => resize(d, c, r));
    if (n) toast({ title: `收掉了格子外面的 ${n} 個星系，可以復原`, tone: 'warning' });
  };
  const list = ([min, max]: readonly [number, number]) =>
    Array.from({ length: max - min + 1 }, (_, i) => ({
      value: String(min + i),
      label: `${min + i} 格`,
    }));
  return (
    <FieldRow columns={2}>
      <Field label="寬">
        <Select
          value={String(cols)}
          onValueChange={(v) => change(Number(v), rows)}
          options={list(LIMITS.cols)}
        />
      </Field>
      <Field label="高">
        <Select
          value={String(rows)}
          onValueChange={(v) => change(cols, Number(v))}
          options={list(LIMITS.rows)}
        />
      </Field>
    </FieldRow>
  );
}

function SectorTab({ onNew }: { onNew: () => void }) {
  const factions = tool.use((d) => d.factions);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="產生" persistKey="star-map:make">
        <SizeFields />
        <F.Seg<Density>
          label="星系"
          options={[
            { value: 'few', label: '稀疏' },
            { value: 'normal', label: '普通' },
            { value: 'many', label: '密集' },
          ]}
          {...opt('density')}
        />
        <F.Seg<NameStyle>
          label="名字"
          options={[
            { value: 'mix', label: '混著' },
            { value: 'word', label: '霜港' },
            { value: 'sound', label: '薩爾恩' },
            { value: 'code', label: 'KX-204' },
          ]}
          {...opt('names')}
        />
        <F.Slide
          label="勢力"
          min={LIMITS.factions[0]}
          max={LIMITS.factions[1]}
          step={1}
          {...opt('factions')}
        />
        <F.Slide label="玩家不清楚的星系" unit="%" min={0} max={100} step={5} {...opt('unknown')} />
        <Button
          variant="primary"
          icon={<Dices />}
          onClick={() => {
            tool.edit((d) => {
              d.options.seed = Math.floor(Math.random() * 1e6);
              Object.assign(d, generateSector({ ...d.options }));
            });
            onNew();
          }}
          data-testid="star-generate"
        >
          產生新的星域
        </Button>
        <p className="m-0 text-xs text-muted">整張重來，改過的內容會換掉；按復原可以拿回來。</p>
      </Section>
      <Section title="標題" persistKey="star-map:title">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="副標" maxLength={60} {...F.on('subtitle')} />
      </Section>
      <Section title="勢力" persistKey="star-map:factions">
        {factions.map((f) => (
          <div key={f.id} className="flex flex-col gap-2 border-border border-b pb-3">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <F.Text label="名稱" maxLength={20} {...onFaction(f.id, 'name')} />
              </div>
              <IconButton
                icon={<Trash2 />}
                label={`刪除 ${f.name || '這個勢力'}`}
                onClick={() =>
                  tool.edit((d) => {
                    d.factions = d.factions.filter((o) => o.id !== f.id);
                    for (const s of d.systems) if (s.faction === f.id) s.faction = '';
                  })
                }
              />
            </div>
            <F.Color label="顏色" {...onFaction(f.id, 'color')} />
          </div>
        ))}
        <Button
          icon={<Plus />}
          disabled={factions.length >= MAX_FACTIONS}
          onClick={() =>
            tool.edit((d) => {
              let n = 1;
              while (d.factions.some((f) => f.id === `f${n}`)) n++;
              const color =
                FACTION_COLORS.find((c) => d.factions.every((f) => f.color !== c)) ??
                FACTION_COLORS[0];
              const made: Faction = { id: `f${n}`, name: '新勢力', color };
              d.factions.push(made);
            })
          }
        >
          加一個勢力
        </Button>
      </Section>
    </div>
  );
}

/* ---------- 星系 ---------- */

const onSystem = <K extends 'name' | 'note' | 'gm' | 'star' | 'seen' | 'faction'>(
  id: string,
  k: K,
  fallback: System[K],
) => ({
  get: (d: StarDoc): System[K] => d.systems.find((s) => s.id === id)?.[k] ?? fallback,
  set: (d: StarDoc, v: System[K]) => {
    const s = d.systems.find((o) => o.id === id);
    if (s) s[k] = v;
  },
});
const onWorld = <K extends keyof World>(id: string, i: number, k: K, fallback: World[K]) => ({
  get: (d: StarDoc): World[K] => d.systems.find((s) => s.id === id)?.worlds[i]?.[k] ?? fallback,
  set: (d: StarDoc, v: World[K]) => {
    const w = d.systems.find((o) => o.id === id)?.worlds[i];
    if (w) w[k] = v;
  },
});
const levelOptions = (a: readonly string[]) => a.map((label, i) => ({ value: String(i), label }));

function WorldFields({ id, i }: { id: string; i: number }) {
  const w = tool.use((d) => d.systems.find((s) => s.id === id)?.worlds[i]);
  if (!w) return null;
  const people = onWorld(id, i, 'people', 0);
  const level = onWorld(id, i, 'level', 0);
  return (
    <Section
      title={`${i + 1}. ${w.name || '未命名'}`}
      persistKey={`star-map:world${i}`}
      defaultOpen={i === 0}
      actions={
        <IconButton
          icon={<Trash2 />}
          label={`刪除 ${w.name || '這顆行星'}`}
          onClick={() =>
            tool.edit((d) => {
              d.systems.find((s) => s.id === id)?.worlds.splice(i, 1);
            })
          }
        />
      }
    >
      <FieldRow columns={2}>
        <F.Text label="名字" maxLength={20} {...onWorld(id, i, 'name', '')} />
        <F.Pick<WorldKind>
          label="種類"
          options={WORLD_KINDS.map((k) => ({ value: k, label: WORLDS[k].label }))}
          {...onWorld(id, i, 'kind', 'rock')}
        />
        <F.Pick<string>
          label="人口"
          options={levelOptions(PEOPLE)}
          get={(d) => String(people.get(d))}
          set={(d, v) => people.set(d, Number(v))}
        />
        <F.Pick<string>
          label="技術"
          options={levelOptions(LEVELS)}
          get={(d) => String(level.get(d))}
          set={(d, v) => level.set(d, Number(v))}
        />
      </FieldRow>
      <F.Text
        label="傳聞"
        hint="只有主持人版看得到。"
        rows={2}
        maxLength={300}
        {...onWorld(id, i, 'hook', '')}
      />
    </Section>
  );
}

function SystemTab({
  pick,
  setPick,
  view,
}: {
  pick: Pick;
  setPick: (p: Pick) => void;
  view: View;
}) {
  const d = tool.use((x) => x);
  const s = pick.cell ? at(d, pick.cell) : undefined;
  if (!pick.cell) return <Notice tone="info">在圖上點一格，就能改那裡的星系。</Notice>;
  if (!s) {
    const cell = pick.cell;
    return (
      <Section title={`${coord(cell)}　空的`} persistKey="star-map:empty">
        <Button
          variant="primary"
          icon={<Plus />}
          onClick={() => tool.edit((n) => void addSystem(n, cell))}
        >
          在這裡加一個星系
        </Button>
      </Section>
    );
  }
  const { id } = s;
  const routes = d.routes.filter((r) => r.a === id || r.b === id);
  const faction = onSystem(id, 'faction', '');
  return (
    <div key={id} className="flex min-w-0 flex-col gap-4">
      <Section
        title={`${coord(s)}　${s.name || '未命名'}`}
        persistKey="star-map:system"
        actions={
          <IconButton
            icon={<Trash2 />}
            label="刪除這個星系"
            onClick={() => {
              tool.edit((n) => removeSystem(n, id));
              setPick({ ...pick, first: null });
            }}
          />
        }
      >
        <FieldRow columns={2}>
          <F.Text label="名字" maxLength={20} testId="star-name" {...onSystem(id, 'name', '')} />
          <F.Pick<StarId>
            label="星"
            options={STAR_IDS.map((k) => ({ value: k, label: STARS[k].label }))}
            {...onSystem(id, 'star', 'yellow')}
          />
        </FieldRow>
        <F.Pick<string>
          label="勢力"
          options={[
            { value: NONE, label: '不屬於任何勢力' },
            ...d.factions.map((f) => ({ value: f.id, label: f.name || '沒有名字的勢力' })),
          ]}
          get={(n) => faction.get(n) || NONE}
          set={(n, v) => faction.set(n, v === NONE ? '' : v)}
        />
        <F.Seg<Seen>
          label="玩家知道多少"
          options={[
            { value: 'full', label: '全部' },
            { value: 'dot', label: '有一顆星' },
            { value: 'none', label: '不知道' },
          ]}
          {...onSystem(id, 'seen', 'full')}
        />
        <F.Text label="給玩家看的說明" rows={2} maxLength={400} {...onSystem(id, 'note', '')} />
        <F.Text label="主持人筆記" rows={2} maxLength={1000} {...onSystem(id, 'gm', '')} />
        <Button icon={<RefreshCw />} onClick={() => tool.edit((n) => rerollSystem(n, id))}>
          這個星系重新抽
        </Button>
        {view === 'pl' && s.seen === 'none' ? (
          <p className="m-0 text-xs text-muted">玩家版的圖上沒有這個星系。</p>
        ) : null}
      </Section>
      {s.worlds.map((w, i) => (
        <WorldFields key={w.id} id={id} i={i} />
      ))}
      <Button
        icon={<Plus />}
        disabled={s.worlds.length >= MAX_WORLDS}
        onClick={() =>
          tool.edit((n) => {
            const o = n.systems.find((v) => v.id === id);
            if (!o) return;
            let k = 1;
            while (o.worlds.some((w) => w.id === `${id}-${k}`)) k++;
            o.worlds.push({
              id: `${id}-${k}`,
              name: '新行星',
              kind: 'earth',
              people: 0,
              level: 0,
              hook: '',
            });
          })
        }
      >
        加一顆行星
      </Button>
      <Section title="航線" persistKey="star-map:routes">
        {routes.length ? null : (
          <p className="m-0 text-sm text-muted">
            還沒有航線。預覽上方選「接航線」，再依序點兩個星系。
          </p>
        )}
        {routes.map((r) => {
          const key = routeKey(r.a, r.b);
          const other = d.systems.find((o) => o.id === (r.a === id ? r.b : r.a));
          const find = (n: StarDoc) => n.routes.find((o) => routeKey(o.a, o.b) === key);
          const name = other?.name || '未命名';
          return (
            <div key={key} className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <F.Pick<LaneKind>
                  label={`到${name}`}
                  options={[
                    { value: 'main', label: '主要' },
                    { value: 'normal', label: '一般' },
                    { value: 'secret', label: '秘密' },
                  ]}
                  get={(n) => find(n)?.kind ?? 'normal'}
                  set={(n, v) => {
                    const o = find(n);
                    if (o) o.kind = v;
                  }}
                />
              </div>
              <div className="w-28">
                <F.Num
                  label="要走"
                  unit={d.unit}
                  min={0}
                  max={9999}
                  step={0.5}
                  get={(n) => {
                    const o = find(n);
                    return o ? laneDays(n, o) : 0;
                  }}
                  set={(n, v) => {
                    const o = find(n);
                    if (o) o.days = v;
                  }}
                />
              </div>
              <IconButton
                icon={<Trash2 />}
                label={`拿掉到${name}的航線`}
                onClick={() => tool.edit((n) => void toggleRoute(n, r.a, r.b))}
              />
            </div>
          );
        })}
        {routes.length ? (
          <p className="m-0 text-xs text-muted">填 0 就照距離算。秘密航線只有主持人版看得到。</p>
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 航程 ---------- */

interface Trip {
  from: string;
  to: string;
  who: View;
}

function TripTab({ trip, setTrip }: { trip: Trip; setTrip: (t: Trip) => void }) {
  const d = tool.use((x) => x);
  const name = (id: string) => d.systems.find((s) => s.id === id)?.name || '未命名';
  const options = d.systems
    .filter((s) => trip.who === 'gm' || s.seen !== 'none')
    .map((s) => ({
      value: s.id,
      label: `${coord(s)} ${trip.who === 'gm' || s.seen === 'full' ? s.name || '未命名' : '未探勘'}`,
    }));
  const found = trip.from && trip.to ? findPath(d, trip.who, trip.from, trip.to) : null;
  const ok = (id: string) => (options.some((o) => o.value === id) ? id : '');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="怎麼走最快" persistKey="star-map:trip">
        <Field label="從">
          <Select
            value={ok(trip.from)}
            placeholder="選一個星系"
            onValueChange={(from) => setTrip({ ...trip, from })}
            options={options}
          />
        </Field>
        <Field label="到">
          <Select
            value={ok(trip.to)}
            placeholder="選一個星系"
            onValueChange={(to) => setTrip({ ...trip, to })}
            options={options}
          />
        </Field>
        <Field label="用誰知道的航線">
          <Segmented<View>
            value={trip.who}
            onValueChange={(who) => setTrip({ ...trip, who })}
            fullWidth
            options={[
              { value: 'gm', label: '全部' },
              { value: 'pl', label: '玩家知道的' },
            ]}
          />
        </Field>
        {ok(trip.from) && ok(trip.to) && trip.from !== trip.to ? (
          <p className="m-0 text-sm" data-testid="star-trip">
            {found
              ? `${found.stops.map(name).join('、')}。共 ${found.stops.length - 1} 段，${found.days} ${d.unit}。`
              : '走不到：沒有航線連過去。'}
          </p>
        ) : null}
      </Section>
      <Section title="時間" persistKey="star-map:time">
        <FieldRow columns={2}>
          <F.Num
            label="走一格要"
            min={LIMITS.perHex[0]}
            max={LIMITS.perHex[1]}
            step={0.5}
            {...F.on('perHex')}
          />
          <F.Text label="單位" maxLength={8} {...F.on('unit')} />
        </FieldRow>
      </Section>
    </div>
  );
}

function LookTab() {
  return (
    <Section title="外觀" persistKey="star-map:look">
      <F.Seg<ThemeId>
        label="樣子"
        options={(Object.keys(THEMES) as ThemeId[]).map((k) => ({
          value: k,
          label: THEMES[k].label,
        }))}
        {...F.on('theme')}
      />
      <F.Switch label="座標" {...F.on('coords')} />
      <F.Switch
        label="勢力範圍"
        hint="離勢力的星系兩格以內塗上顏色；一樣近的是中立。"
        {...F.on('territory')}
      />
      <F.Switch label="航線" {...F.on('lanes')} />
      <F.Switch label="航線要走多久" {...F.on('days')} />
      <F.Switch label="行星的小點" hint="有外框的是有人住的。" {...F.on('dots')} />
      <F.Switch label="圖例" {...F.on('legend')} />
    </Section>
  );
}

/* ---------- 匯出 ---------- */

function ExportTab({
  d,
  view,
  what,
  id,
}: {
  d: StarDoc;
  view: View;
  what: What;
  id: string | undefined;
}) {
  const card = what === 'card' && id;
  const picture = useMemo(
    () => (card ? cardPicture(d, card, view) : mapPicture(d, view).picture),
    [d, card, view],
  );
  const base = d.title.trim() || '星域圖';
  const name = card ? d.systems.find((s) => s.id === card)?.name || '星系' : base;
  return (
    <PictureExport
      current={{ name: `${name}-${VIEW_NAME[view]}`, picture }}
      bundle={{
        label: '全部打包（ZIP，含玩家看得到的星系檔案與主持人手冊）',
        name: base,
        build: () => ({
          pictures: [
            { name: '1-玩家版', picture: mapPicture(d, 'pl').picture },
            { name: '2-主持人版', picture: mapPicture(d, 'gm').picture },
            ...d.systems
              .filter((s) => s.seen === 'full')
              .map((s) => ({
                name: `星系檔案-${coord(s)}-${s.name || '未命名'}`,
                picture: cardPicture(d, s.id, 'pl'),
              })),
          ],
          files: [{ name: '主持人手冊.txt', data: new TextEncoder().encode(handbook(d)) }],
        }),
      }}
    />
  );
}

type TabId = 'sector' | 'system' | 'trip' | 'look' | 'export';

export function App() {
  const now = tool.use((x) => x);
  const d = useDeferredValue(now);
  const [view, setView] = useState<View>('gm');
  const [what, setWhat] = useState<What>('map');
  const [mode, setMode] = useState<Mode>('pick');
  const [tab, setTab] = useState<TabId>('sector');
  const [pick, set] = useState<Pick>({ cell: null, first: null });
  const [trip, setTrip] = useState<Trip>({ from: '', to: '', who: 'gm' });
  const setPick = (p: Pick) => {
    set(p);
    if (p.cell && mode === 'pick') setTab((t) => (t === 'export' ? t : 'system'));
  };
  const cell =
    pick.cell && pick.cell.x < d.options.cols && pick.cell.y < d.options.rows ? pick.cell : null;
  const chosen = cell ? at(d, cell) : undefined;
  const card = what === 'card' ? (chosen ?? d.systems[0]) : undefined;
  const path = useMemo(
    () =>
      tab === 'trip' && trip.from && trip.to
        ? findPath(d, trip.who, trip.from, trip.to)?.stops
        : undefined,
    [d, tab, trip],
  );
  const cardPic = useMemo(() => (card ? cardPicture(d, card.id, view) : null), [d, card, view]);
  const first = d.systems.find((s) => s.id === pick.first);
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
            {
              value: 'sector',
              label: '星域',
              content: <SectorTab onNew={() => set({ cell: null, first: null })} />,
            },
            {
              value: 'system',
              label: '星系',
              content: <SystemTab pick={{ ...pick, cell }} setPick={set} view={view} />,
            },
            { value: 'trip', label: '航程', content: <TripTab trip={trip} setTrip={setTrip} /> },
            { value: 'look', label: '外觀', content: <LookTab /> },
            {
              value: 'export',
              label: '匯出',
              content: <ExportTab d={d} view={view} what={what} id={card?.id} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<View>
              aria-label="給誰看"
              value={view}
              onValueChange={setView}
              options={[
                { value: 'gm', label: '主持人版' },
                { value: 'pl', label: '玩家版' },
              ]}
            />
            <Segmented<What>
              aria-label="看哪一張"
              value={what}
              onValueChange={setWhat}
              options={[
                { value: 'map', label: '星圖' },
                { value: 'card', label: '星系檔案' },
              ]}
            />
            {what === 'map' ? (
              <Segmented<Mode>
                aria-label="在圖上做什麼"
                value={mode}
                onValueChange={(m) => {
                  setMode(m);
                  set((p) => ({ ...p, first: null }));
                }}
                options={[
                  { value: 'pick', label: '選取' },
                  { value: 'move', label: '搬移' },
                  { value: 'link', label: '接航線' },
                ]}
              />
            ) : null}
          </div>
          {what === 'map' && mode !== 'pick' ? (
            <Notice tone="info">
              {mode === 'move'
                ? first
                  ? `點一個空的格子，把「${first.name || '未命名'}」搬過去。`
                  : '先點要搬的星系。'
                : first
                  ? `點另一個星系，接上或拿掉和「${first.name || '未命名'}」之間的航線。`
                  : '先點航線的一頭。'}
            </Notice>
          ) : null}
          {what === 'card' ? (
            cardPic ? (
              <PictureStage
                picture={cardPic}
                label={`${card?.name || '星系'}的檔案`}
                testId="star-card"
                maxViewportHeight="calc(100dvh - 12rem)"
              />
            ) : (
              <Notice tone="info">還沒有星系。</Notice>
            )
          ) : (
            <MapEditor
              d={d}
              view={view}
              mode={mode}
              pick={{ ...pick, cell }}
              setPick={setPick}
              path={path}
            />
          )}
        </div>
      }
    />
  );
}
