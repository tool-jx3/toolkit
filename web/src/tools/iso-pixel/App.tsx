/** 等距像素場景：從斜上方看下去的像素小場景，擺房子、樹、人，水會流、燈會亮。規格：docs/refactor/specs/iso-pixel.md */
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Eraser,
  Grid2x2,
  Move,
  Plus,
  RotateCw,
  Shuffle,
} from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Field, Notice, PRESSED_CLASS, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { Segmented } from '@/ui/Segmented';
import { ThumbChoice } from '@/ui/ThumbChoice';
import {
  drawThumb,
  enlarge,
  frameCanvas,
  groundCanvas,
  inputOf,
  renderAway,
  renderEach,
  sceneClip,
  thingCanvas,
} from './art';
import { GROUNDS, type Ground, MAX_SIDE, MAX_Z, MIN_SIDE, place, sizeOf } from './grid';
import { IsoPainter, type Spot } from './IsoPainter';
import {
  applyScene,
  type IsoDoc,
  inside,
  itemAt,
  normalize,
  putThing,
  resize,
  TIMES,
  tool,
  WEATHERS,
} from './model';
import { SCENES } from './presets';
import { type Rendered, surface } from './render';
import { GROUND_LABEL, GROUP_LABEL, S, SEASON_LABEL, TIME_LABEL, WEATHER_LABEL } from './strings';
import { SEASONS, THING, THING_GROUPS, THING_IDS, type ThingGroup, type ThingId } from './things';

const F = createDocFields(tool);
type Mode = 'put' | 'ground' | 'up' | 'down' | 'move' | 'rub';
interface Brush {
  k: ThingId;
  c: number;
  r: number;
  g: Ground;
}

/** 現成場景的縮圖：算過一次就留著 */
const scenes: (HTMLCanvasElement | undefined)[] = [];
function useSceneThumbs(): number {
  const [n, setN] = useState(scenes.length);
  useEffect(() => {
    if (scenes.length === SCENES.length) return;
    let live = true;
    const docs = SCENES.map((s) => normalize({ ...s.make(7), ...s.set }));
    renderEach(
      docs.map(inputOf),
      (i, r) => {
        scenes[i] = frameCanvas(r, docs[i]!, 0);
        setN((v) => v + 1);
      },
      () => live,
    ).catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return n;
}

function SceneTab() {
  const scene = tool.use((d) => d.scene);
  const n = useSceneThumbs();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      const c = n >= 0 ? scenes[SCENES.findIndex((s) => s.id === id)] : undefined;
      if (c) drawThumb(ctx, c, true);
    },
    [n],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="現成的場景" persistKey="iso-pixel:scenes">
        <ThumbChoice
          aria-label="現成的場景"
          options={SCENES.map((s) => ({ value: s.id, label: s.label }))}
          value={scene}
          onValueChange={(id) => tool.edit((d) => applyScene(d, id, d.seed))}
          draw={draw}
          animate={false}
          thumbWidth={280}
          thumbHeight={200}
          minItemWidth={120}
        />
        <Button
          icon={<Shuffle />}
          onClick={() =>
            tool.edit((d) => applyScene(d, d.scene, ((d.seed * 7919 + 104729) % 99999) + 1, true))
          }
        >
          重排一次，樹和花換位置
        </Button>
      </Section>
      <Section title="多大" persistKey="iso-pixel:size">
        <F.Num
          label="寬"
          min={MIN_SIDE}
          max={MAX_SIDE}
          unit="格"
          get={(d) => d.w}
          set={(d, v) => resize(d, v, d.h)}
        />
        <F.Num
          label="深"
          min={MIN_SIDE}
          max={MAX_SIDE}
          unit="格"
          get={(d) => d.h}
          set={(d, v) => resize(d, d.w, v)}
        />
        <F.Slide label="底座多厚" min={0} max={8} {...F.on('base')} />
        <F.Text label="場景的名字" hint="存檔的檔名。" maxLength={60} {...F.on('title')} />
      </Section>
    </div>
  );
}
function ThingTab({
  brush,
  group,
  onGroup,
  onBrush,
}: {
  brush: Brush;
  group: ThingGroup;
  onGroup: (g: ThingGroup) => void;
  onBrush: (b: Partial<Brush>) => void;
}) {
  const season = tool.use((d) => d.season);
  const { k, c, r } = brush;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: ThingId) =>
      drawThumb(ctx, thingCanvas(id, id === k ? c : 0, r, season)),
    [k, c, r, season],
  );
  const colors = THING[k].colors;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented
        aria-label="哪一類"
        columns={4}
        value={group}
        onValueChange={(v) => onGroup(v as ThingGroup)}
        options={THING_GROUPS.map((g) => ({ value: g, label: GROUP_LABEL[g] }))}
      />
      <ThumbChoice
        aria-label={GROUP_LABEL[group]}
        options={THING_IDS.filter((id) => THING[id].group === group).map((id) => ({
          value: id,
          label: THING[id].label,
        }))}
        value={k}
        onValueChange={(id) => onBrush({ k: id, c: 0 })}
        draw={draw}
        animate={false}
        thumbWidth={144}
        thumbHeight={144}
        minItemWidth={80}
      />
      {colors ? (
        <Field label={`${THING[k].label}的顏色`}>
          <div role="radiogroup" aria-label="顏色" className="flex flex-wrap gap-1.5">
            {colors.map((v, i) => (
              // biome-ignore lint/a11y/useSemanticElements: 一排小色塊，選一個
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={i === c}
                aria-label={`第 ${i + 1} 種顏色`}
                onClick={() => onBrush({ c: i })}
                className={`flex size-9 cursor-pointer items-center justify-center rounded-md border focus-visible:outline-2 focus-visible:outline-focus ${i === c ? PRESSED_CLASS : 'border-border bg-surface-2 hover:bg-surface-3'}`}
              >
                <span
                  aria-hidden
                  className="size-5 rounded-sm border border-border-strong"
                  style={{ background: v }}
                />
              </button>
            ))}
          </div>
        </Field>
      ) : null}
    </div>
  );
}
function GroundTab({ g, onBrush }: { g: Ground; onBrush: (b: Partial<Brush>) => void }) {
  const season = tool.use((d) => d.season);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: Ground) => {
      if (id !== 'none') drawThumb(ctx, groundCanvas(id, season));
    },
    [season],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ThumbChoice
        aria-label="地面"
        options={GROUNDS.map((v) => ({ value: v, label: GROUND_LABEL[v] }))}
        value={g}
        onValueChange={(v) => onBrush({ g: v })}
        draw={draw}
        animate={false}
        thumbWidth={144}
        thumbHeight={108}
        minItemWidth={80}
      />
      <Button
        onClick={() =>
          tool.edit((d) => {
            for (const c of d.cells) c.g = g;
          })
        }
      >
        整片都鋪成{GROUND_LABEL[g]}
      </Button>
      <Button
        onClick={() =>
          tool.edit((d) => {
            for (const c of d.cells) c.z = 2;
          })
        }
      >
        整片弄平
      </Button>
    </div>
  );
}
function MoodTab() {
  const { weather, clear } = tool.use((d) => d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="環境" persistKey="iso-pixel:mood">
        <F.Seg
          label="季節"
          columns={4}
          {...F.on('season')}
          options={SEASONS.map((v) => ({ value: v, label: SEASON_LABEL[v] }))}
        />
        <F.Seg
          label="時間"
          columns={3}
          {...F.on('time')}
          options={TIMES.map((v) => ({ value: v, label: TIME_LABEL[v] }))}
        />
        <F.Seg
          label="空中飄的"
          columns={3}
          {...F.on('weather')}
          options={WEATHERS.map((v) => ({ value: v, label: WEATHER_LABEL[v] }))}
        />
        {weather === 'none' ? null : (
          <F.Slide label="多不多" min={5} max={100} {...F.on('amount')} />
        )}
      </Section>
      <Section title="畫法" persistKey="iso-pixel:look">
        <F.Switch label="描邊" {...F.on('outline')} />
        <F.Switch label="格線" hint="當戰棋的地圖、要量距離時用。" {...F.on('grid')} />
        <F.Switch label="透明背景" {...F.on('clear')} />
        {clear ? null : <F.Color label="背景的顏色" {...F.on('back')} />}
      </Section>
    </div>
  );
}

/** 丟去 Worker 畫；正在畫時又改了，只畫最後的樣子 */
function useRendered(d: IsoDoc) {
  const input = useMemo(() => JSON.stringify(inputOf(d)), [d]);
  const [state, setState] = useState<{ key: string; r: Rendered | null; failed: boolean }>({
    key: '',
    r: null,
    failed: false,
  });
  const run = useRef({ busy: false, next: '' });
  useEffect(() => {
    const q = run.current;
    q.next = input;
    if (q.busy) return;
    const go = async () => {
      q.busy = true;
      while (q.next) {
        const key = q.next;
        q.next = '';
        try {
          const r = await renderAway(JSON.parse(key));
          setState({ key, r, failed: false });
        } catch {
          setState((s) => ({ ...s, key, failed: true }));
        }
      }
      q.busy = false;
    };
    void go();
  }, [input]);
  return { ...state, busy: state.key !== input };
}

const MODES: readonly { value: Mode; label: string; icon: React.ReactNode }[] = [
  { value: 'put', label: '放東西', icon: <Plus /> },
  { value: 'ground', label: '鋪地面', icon: <Grid2x2 /> },
  { value: 'up', label: '堆高', icon: <ArrowUpToLine /> },
  { value: 'down', label: '挖低', icon: <ArrowDownToLine /> },
  { value: 'move', label: '搬東西', icon: <Move /> },
  { value: 'rub', label: '拿掉', icon: <Eraser /> },
];
const NOTHING = { width: 1, height: 1, items: [] };

export function App() {
  const d: IsoDoc = useDeferredValue(tool.use((v) => v));
  const [view, setView] = useState('edit');
  const [tab, setTab] = useState('scene');
  const [mode, setMode] = useState<Mode>('put');
  const [group, setGroup] = useState<ThingGroup>('nature');
  const [brush, setBrush] = useState<Brush>({ k: 'tree', c: 0, r: 0, g: 'grass' });
  const { r, busy, failed } = useRendered(d);
  const { weather, amount, time, back, clear, seconds, scale, season } = d;
  const look = useMemo(
    () => ({ weather, amount, time, back, clear, seconds }),
    [weather, amount, time, back, clear, seconds],
  );
  const change = useCallback((b: Partial<Brush>) => {
    setBrush((v) => ({ ...v, ...b }));
    if (b.k !== undefined || b.c !== undefined) setMode('put');
    if (b.g) setMode('ground');
  }, []);
  const turn = useCallback(() => setBrush((v) => ({ ...v, r: (v.r + 1) % 4 })), []);
  const still = useCallback(
    () => (r ? enlarge(frameCanvas(r, look, 0), scale) : NOTHING),
    [r, look, scale],
  );
  const clip = useMemo(() => (r ? sceneClip(r, look, scale) : null), [r, look, scale]);
  const motion = useMemo(
    () =>
      clip ? { label: '會動的', clip, fps: 8, fpsOptions: [8], scaleOptions: [1] } : undefined,
    [clip],
  );
  const { k, c, r: way, g } = brush;
  const one = useCallback(
    () => enlarge(thingCanvas(k, c, way, season), scale * 2),
    [k, c, way, season, scale],
  );
  /* 拖曳搬東西：從哪一格開始 */
  const held = useRef<Spot | null>(null);
  const start = (at: Spot, erase: boolean) => {
    tool.gesture.begin();
    held.current = mode === 'move' && !erase && itemAt(tool.now(), at.x, at.y) ? at : null;
  };
  const stroke = (at: Spot, erase: boolean) => {
    if (mode === 'move' && !erase) return;
    tool.edit((n) => {
      const cell = n.cells[at.y * n.w + at.x]!;
      if (erase || mode === 'rub') {
        const it = itemAt(n, at.x, at.y);
        if (it) n.items = n.items.filter((i) => i !== it);
      } else if (mode === 'put') putThing(n, inside(n, { k, c, r: way, x: at.x, y: at.y }));
      else if (mode === 'ground') cell.g = g;
      else if (mode === 'up') cell.z = Math.min(MAX_Z, cell.z + 1);
      else if (mode === 'down') cell.z = Math.max(0, cell.z - 1);
    });
  };
  const finish = (at: Spot) => {
    const h = held.current;
    held.current = null;
    if (h && (h.x !== at.x || h.y !== at.y))
      tool.edit((n) => {
        const it = itemAt(n, h.x, h.y);
        if (!it) return;
        n.items = n.items.filter((i) => i !== it);
        place(n, inside(n, { ...it, x: it.x + at.x - h.x, y: it.y + at.y - h.y }));
      });
    tool.gesture.commit();
  };
  const overlay = r ? (
    <IsoPainter
      r={r}
      w={d.w}
      h={d.h}
      label="場景：點一下或拖曳來放、鋪；方向鍵移動、空白鍵放、Delete 拿掉、R 轉方向"
      heightAt={(x, y) => {
        const cell = d.cells[y * d.w + x];
        return cell && cell.g !== 'none' ? surface(cell) : 0;
      }}
      footprint={(at, from) => {
        if (mode === 'put') {
          const i = inside(d, { k, c, r: way, x: at.x, y: at.y });
          const [w, h] = sizeOf(i);
          return { x: i.x, y: i.y, w, h };
        }
        if (mode === 'move' || mode === 'rub') {
          const it = itemAt(d, (from ?? at).x, (from ?? at).y);
          if (it) {
            const [w, h] = sizeOf(it);
            const o = mode === 'move' && from ? from : at;
            const i = inside(d, { ...it, x: it.x + at.x - o.x, y: it.y + at.y - o.y });
            return { x: i.x, y: i.y, w, h };
          }
        }
        return { ...at, w: 1, h: 1 };
      }}
      describe={(at) => {
        const cell = d.cells[at.y * d.w + at.x]!;
        const it = itemAt(d, at.x, at.y);
        return `往右 ${at.x + 1}、往前 ${at.y + 1}：${GROUND_LABEL[cell.g]}，高 ${cell.z}${it ? `，${THING[it.k].label}` : ''}`;
      }}
      onStart={start}
      onPaint={stroke}
      onEnd={finish}
      onTurn={turn}
    />
  ) : null;
  const views = [
    { value: 'edit', label: '擺東西', picture: still, overlay },
    { value: 'one', label: '單獨一個', picture: one, name: THING[k].label },
  ];
  const bundle = {
    label: `「${GROUP_LABEL[group]}」每樣各一張，透明背景（ZIP）`,
    pictures: () =>
      THING_IDS.filter((id) => THING[id].group === group).flatMap((id) =>
        (THING[id].colors ?? ['']).map((_, i) => ({
          name: `${THING[id].label}${THING[id].colors ? `-${i + 1}` : ''}`,
          picture: enlarge(thingCanvas(id, i, way, season), scale * 2),
        })),
      ),
  };
  return (
    <PictureToolShell
      tool={tool}
      id="iso"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="edit"
      view={view}
      onView={setView}
      tab={tab}
      onTab={(t) => {
        setTab(t);
        if (t === 'thing') setMode('put');
        if (t === 'ground') setMode('ground');
      }}
      tabs={[
        { value: 'scene', label: '場景', content: <SceneTab /> },
        {
          value: 'thing',
          label: '東西',
          content: <ThingTab brush={brush} group={group} onGroup={setGroup} onBrush={change} />,
        },
        { value: 'ground', label: '地面', content: <GroundTab g={g} onBrush={change} /> },
        { value: 'mood', label: '環境', content: <MoodTab /> },
      ]}
      motion={motion}
      views={views}
      exact
      waiting={busy}
      bundle={bundle}
      pictureFonts={false}
      stage={{ maxViewportHeight: '72dvh' }}
      below={
        view === 'one'
          ? `${THING[k].label}，透明背景`
          : r
            ? `${d.w} × ${d.h} 格，${d.items.length} 樣東西；存成 ${r.width * scale} × ${r.height * scale}${busy ? '，正在畫…' : ''}`
            : '正在畫…'
      }
      strip={
        <div className="flex min-w-0 flex-col gap-3">
          {failed ? <Notice tone="warning">沒有畫成功，改一下設定再試一次。</Notice> : null}
          {view === 'edit' ? (
            <>
              <div className="flex flex-wrap gap-2">
                {MODES.map((m) => (
                  <Button
                    key={m.value}
                    size="sm"
                    icon={m.icon}
                    pressed={mode === m.value}
                    onClick={() => {
                      setMode(m.value);
                      if (m.value === 'put') setTab('thing');
                      if (m.value === 'ground') setTab('ground');
                    }}
                  >
                    {m.label}
                  </Button>
                ))}
              </div>
              {mode === 'put' || mode === 'ground' ? (
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                  <span>
                    現在{mode === 'put' ? '放' : '鋪'}
                    <strong className="text-fg">
                      {mode === 'put' ? THING[k].label : GROUND_LABEL[g]}
                    </strong>
                  </span>
                  {mode === 'put' ? (
                    <Button size="sm" icon={<RotateCw />} onClick={turn}>
                      轉方向
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : view === 'one' ? (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
              <Button size="sm" icon={<RotateCw />} onClick={turn}>
                轉方向
              </Button>
              到「東西」換一個。
            </div>
          ) : null}
        </div>
      }
      options={null}
      output={
        <Section title="大小與長度" persistKey="iso-pixel:out">
          <F.Slide
            label="一個像素放大成"
            hint="像素畫放大不會糊。"
            min={1}
            max={4}
            unit="倍"
            {...F.on('scale')}
          />
          <F.Slide label="動圖幾秒" min={2} max={6} unit="秒" {...F.on('seconds')} />
        </Section>
      }
    />
  );
}
