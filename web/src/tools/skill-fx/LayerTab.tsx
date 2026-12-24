/** 圖層：清單、換動作、顏色與數值、光紋、先後、位置與路線、變化、風與地板 */
import { Copy, Eraser, Plus, X } from 'lucide-react';
import { type ReactNode, useCallback, useDeferredValue, useMemo } from 'react';
import {
  CHANNELS,
  type Channel,
  canFollow,
  canForce,
  canTravel,
  checkPattern,
  FORCE_LIMITS,
  type Forces,
  hasPattern,
  isSurface,
  type LayerNumber,
  LIMITS,
  MAX_KEYS,
  MAX_LAYERS,
  MOTIONS,
  type Motion,
  maxCount,
  NO_FORCES,
  NO_POSE,
  NO_TRAVEL,
  PIC_LIMITS,
  PLAIN_LOOK,
  POSE_LIMITS,
  type Pose,
  SURFACES,
  schedule,
  TRAVEL_LIMIT,
  type Travel,
  tidyKeys,
  wouldLoop,
} from '@/core/spellfx';
import type { Keyframe } from '@/core/timeline/keyframes';
import {
  Button,
  Field,
  IconButton,
  LayerList,
  Notice,
  Section,
  Segmented,
  ThumbChoice,
  Toggle,
} from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { KeyframeTable } from '@/ui/KeyframeTable';
import { codeOf, type FxLayer, type FxSpell, isStone, PATTERN_IDS, PATTERNS } from './catalog';
import { type Pics, paintThumb, THUMB } from './clip';
import { FOCUS } from './fit';
import { assets, dropLayer, layerOf, newLayer, type SkillDoc, tool } from './model';
import { F, type Focus } from './shared';
import { starterOf } from './starters';
import {
  CHANNEL_HINT,
  CHANNEL_LABEL,
  EVENT_LABEL,
  FIELDS,
  HANDY,
  layerLabel,
  MOTION_LABEL,
  NUMBER_UNIT,
  numberLabel,
  SURFACE_LABEL,
  shapeOptions,
  shapeTitle,
} from './strings';

const THUMBS = {
  thumbWidth: THUMB.width,
  thumbHeight: THUMB.height,
  stillTime: 0.4,
  minItemWidth: 96,
};
const OWN_PATTERN: Record<string, string> = { pic: '自己的圖', own: '自己寫的' };
export const layerName = (l: FxLayer) =>
  layerLabel(
    l,
    hasPattern(l.motion)
      ? (OWN_PATTERN[l.pattern] ?? PATTERNS[l.pattern]?.name.replace('石紋：', ''))
      : undefined,
  );
/** 只有這一層、從頭開始的一份（縮圖用） */
const alone = (l: FxLayer, spell?: FxSpell): FxSpell => {
  const layer = { ...l, on: true, delay: 0, after: 0 };
  const round = l.motion === 'horizon' ? 5.5 : 2.3;
  const wide = Math.max(60, Math.abs(l.radius) * round, Math.abs(l.height) * 1.5, l.size * 2.6);
  return {
    seed: spell?.seed ?? 7,
    duration: l.life,
    focus:
      l.offset +
      (l.motion === 'gather' || l.motion === 'nova' || l.motion === 'burst' ? 0 : l.height / 2),
    span: Math.min(700, wide),
    look: spell?.look ?? PLAIN_LOOK,
    layers: [layer],
  };
};
/** 改了哪一層只重畫哪一層 */
const posters = new WeakMap<FxLayer, { pics: Pics; canvas: HTMLCanvasElement }>();
function posterOf(l: FxLayer, spell: FxSpell, pics: Pics): HTMLCanvasElement {
  const old = posters.get(l);
  if (old && (old.pics === pics || l.pattern !== 'pic')) return old.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = THUMB.width;
  canvas.height = THUMB.height;
  const ctx = canvas.getContext('2d');
  if (ctx) paintThumb(ctx, alone(l, spell), l.life * 0.4, { pics });
  posters.set(l, { pics, canvas });
  return canvas;
}

/* ---------- 一層的欄位 ---------- */
interface Of {
  id: number;
}
const edit = (id: number, set: (l: FxLayer) => void) => tool.edit((d) => set(layerOf(d, id)));

function Num({ id, k, motion }: Of & { k: LayerNumber; motion: Motion }) {
  const [lo, hi, step] = LIMITS[k];
  const [min, max] = HANDY[k] ?? [lo, hi];
  const value = tool.use((d) => layerOf(d, id)[k]);
  return (
    <F.Slide
      label={numberLabel(motion, k)}
      unit={NUMBER_UNIT[k]}
      min={Math.min(min, value)}
      max={Math.min(k === 'count' ? maxCount(motion) : hi, Math.max(max, value))}
      step={step}
      get={(d) => layerOf(d, id)[k]}
      set={(d, v) => {
        layerOf(d, id)[k] = v;
      }}
    />
  );
}
const MOTION_OPTIONS = MOTIONS.map((value) => ({ value, label: MOTION_LABEL[value] }));
function MotionPicker({ layer }: { layer: FxLayer }) {
  const { color, endColor } = useDeferredValue(layer);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, m: Motion, u: number) => {
      const l = { ...starterOf(m), color, endColor };
      paintThumb(ctx, alone(l), u * l.life);
    },
    [color, endColor],
  );
  return (
    <ThumbChoice<Motion>
      aria-label="動作"
      value={layer.motion}
      onValueChange={(m) =>
        edit(layer.id, (l) => {
          /* 每種動作適合的數值差很多，換動作時從那種動作的樣子開始 */
          const { id, name, on, delay, offset, after, event, cueAt, sound, role } = l;
          Object.assign(l, starterOf(m), {
            id,
            name,
            on,
            delay,
            offset,
            after,
            event: event === 'follow' && !canFollow(m) ? 'start' : event,
            cueAt,
            sound,
            role,
            color: l.color,
            endColor: l.endColor,
          });
        })
      }
      options={MOTION_OPTIONS}
      draw={draw}
      period={2.4}
      {...THUMBS}
    />
  );
}
function PatternPicker({ layer }: { layer: FxLayer }) {
  const rock = layer.motion === 'rock';
  const later = useDeferredValue(layer);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, pattern: string, u: number) => {
      const l: FxLayer = {
        ...later,
        pattern,
        pose: null,
        travel: null,
        keys: [],
        pic: null,
        offset: 0,
        height: 0,
        glow: Math.max(0.8, later.glow),
        radius: rock ? 0 : 60,
        ...(rock ? { size: 60 } : {}),
      };
      paintThumb(ctx, { ...alone(l), focus: 0, span: 150 }, u * l.life);
    },
    [later, rock],
  );
  const options = useMemo(
    () =>
      PATTERN_IDS.filter((id) => isStone(id) === rock).map((value) => ({
        value,
        label: PATTERNS[value]!.name.replace('石紋：', ''),
      })),
    [rock],
  );
  return (
    <ThumbChoice<string>
      aria-label={rock ? '石紋' : '光紋'}
      value={layer.pattern}
      onValueChange={(v) =>
        edit(layer.id, (l) => {
          l.pattern = v;
        })
      }
      options={rock ? [{ value: '', label: '原本的石頭' }, ...options] : options}
      draw={draw}
      {...THUMBS}
      period={Math.min(4, layer.life)}
    />
  );
}
function OwnCode({ layer }: { layer: FxLayer }) {
  const problem = useMemo(
    () =>
      layer.code.trim()
        ? checkPattern(layer.code, layer.motion === 'rock' ? 'rock' : 'surface')
        : null,
    [layer.code, layer.motion],
  );
  return (
    <>
      <F.Text
        label="光紋的算式"
        rows={9}
        maxLength={3072}
        testId="own-code"
        error={problem ?? undefined}
        get={(d) => layerOf(d, layer.id).code}
        set={(d, v) => {
          layerOf(d, layer.id).code = v;
        }}
      />
      <p className="m-0 text-sm text-muted">
        一行寫一個數值，例如 float k = exp(-30*abs(r-.7)); 最後一行寫 return vec4(red*k, green*k,
        blue*k,
        0);。可以用的有：x、y、z（位置）、r（離中心多遠）、a（角度）、t（走到幾成）、red、green、blue（這一層的顏色），還有
        noise、fbm、sin、cos、smoothstep、mix 等函式。最後一個數字是會不會擋住後面，0 是只發光。
      </p>
    </>
  );
}
function Pattern({ layer, picMissing }: { layer: FxLayer; picMissing: boolean }) {
  const { id, motion } = layer;
  const mode = layer.pattern === 'pic' ? 'pic' : layer.pattern === 'own' ? 'own' : 'ready';
  const pic = <K extends keyof typeof PIC_LIMITS>(k: K, label: string, hint?: string) => (
    <F.Slide
      label={label}
      hint={hint}
      min={PIC_LIMITS[k][0]}
      max={PIC_LIMITS[k][1]}
      step={PIC_LIMITS[k][2]}
      get={(d) => layerOf(d, id).pic?.[k] ?? 0}
      set={(d, v) => {
        const l = layerOf(d, id);
        if (l.pic) l.pic[k] = v;
      }}
    />
  );
  return (
    <Section title={motion === 'rock' ? '石紋' : '光紋'} persistKey="skill-fx:pattern">
      <Segmented<'ready' | 'pic' | 'own'>
        aria-label="光紋的來源"
        value={mode}
        fullWidth
        onValueChange={(v) =>
          edit(id, (l) => {
            if (v === 'own') {
              l.code ||= codeOf(l) ?? PATTERNS.seal!.code;
              l.pattern = 'own';
            } else if (v === 'pic') {
              l.pattern = 'pic';
              l.pic ??= { tiles: 1, u: 0, v: 0, ripple: 0, mirror: true };
            } else l.pattern = motion === 'rock' ? '' : 'seal';
          })
        }
        options={[
          { value: 'ready', label: '現成的' },
          ...(motion === 'shader' ? [{ value: 'pic' as const, label: '自己的圖' }] : []),
          { value: 'own', label: '自己寫' },
        ]}
      />
      {mode === 'ready' && <PatternPicker layer={layer} />}
      {mode === 'own' && <OwnCode layer={layer} />}
      {mode === 'pic' && (
        <>
          <DocImage
            assets={assets}
            value={layer.image}
            maxSide={1024}
            library="motif"
            onChange={(v) =>
              edit(id, (l) => {
                l.image = v;
              })
            }
          />
          {picMissing && <Notice tone="warning">找不到這張圖，請重新放一次。</Notice>}
          <p className="m-0 text-sm text-muted">
            圖會發光疊上去，越亮的地方越明顯，黑色和透明的地方看不見。
          </p>
          {pic('tiles', '排幾格')}
          {pic('u', '往旁邊流', '播一次流過幾格。')}
          {pic('v', '往上流')}
          {pic('ripple', '水波')}
          <F.Switch
            label="左右對稱地排"
            get={(d) => layerOf(d, id).pic?.mirror ?? false}
            set={(d, v) => {
              const l = layerOf(d, id);
              if (l.pic) l.pic.mirror = v;
            }}
          />
        </>
      )}
    </Section>
  );
}
function Timing({ layer, layers }: { layer: FxLayer; layers: readonly FxLayer[] }) {
  const { id, motion } = layer;
  const begins = useMemo(() => schedule(layers).find((l) => l.id === id)?.delay ?? 0, [layers, id]);
  const parent = layers.find((l) => l.id === layer.after);
  const events = (['start', 'end', 'cue', 'follow'] as const).filter(
    (e) => e !== 'follow' || (canFollow(motion) && !!parent && canFollow(parent.motion)),
  );
  return (
    <Section title="時間" persistKey="skill-fx:time" summary={`第 ${begins.toFixed(2)} 秒開始`}>
      <Num id={id} k="life" motion={motion} />
      <F.Pick<string>
        label="接在哪一層"
        hint="選了以後，那一層改時間，這一層會跟著走。"
        get={(d) => String(layerOf(d, id).after)}
        set={(d, v) => {
          const l = layerOf(d, id);
          l.after = Number(v);
          l.event = 'start';
          l.delay = 0;
        }}
        options={[
          { value: '0', label: '不接，自己開始' },
          ...layers
            .filter((l) => l.id !== id && !wouldLoop(layers, id, l.id))
            .map((l) => ({ value: String(l.id), label: layerName(l) })),
        ]}
      />
      {parent && (
        <F.Pick
          label="什麼時候接"
          get={(d) => layerOf(d, id).event}
          set={(d, v) => {
            layerOf(d, id).event = v;
          }}
          options={events.map((value) => ({ value, label: EVENT_LABEL[value] }))}
        />
      )}
      {parent && layer.event === 'cue' && (
        <F.Slide
          label="它走到幾成"
          min={0}
          max={100}
          unit="%"
          get={(d) => Math.round(layerOf(d, id).cueAt * 100)}
          set={(d, v) => {
            layerOf(d, id).cueAt = v / 100;
          }}
        />
      )}
      <Num id={id} k="delay" motion={motion} />
    </Section>
  );
}
/** 一組可以打開、關掉的進階設定 */
function Extra({
  title,
  hint,
  on,
  onChange,
  children,
  persistKey,
}: {
  title: string;
  hint: string;
  on: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
  persistKey: string;
}) {
  return (
    <Section title={title} persistKey={persistKey} defaultOpen={false} summary={on ? '開' : ''}>
      <Field label="使用" hint={hint} layout="inline">
        <Toggle checked={on} onCheckedChange={onChange} />
      </Field>
      {on && children}
    </Section>
  );
}
const POSE_FIELDS: readonly [keyof Pose, string, string][] = [
  ['x', '往右', 'cm'],
  ['y', '往後', 'cm'],
  ['z', '往上', 'cm'],
  ['rx', '前後倒', '°'],
  ['ry', '左右倒', '°'],
  ['rz', '轉方向', '°'],
  ['scale', '整層放大', '倍'],
];
const TRAVEL_FIELDS: readonly [keyof Travel, string][] = [
  ['x', '起點：往右'],
  ['y', '起點：往後'],
  ['z', '起點：往上'],
  ['toX', '終點：往右'],
  ['toY', '終點：往後'],
  ['toZ', '終點：往上'],
  ['lift', '中間拱起'],
];
const CURVE_FIELDS: readonly [keyof Travel, string][] = [
  ['outX', '前半彎向右'],
  ['outY', '前半彎向後'],
  ['outZ', '前半彎向上'],
  ['inX', '後半彎向右'],
  ['inY', '後半彎向後'],
  ['inZ', '後半彎向上'],
];
type ForceNumber = Exclude<keyof Forces, 'ground'>;
const FORCE_FIELDS: readonly [ForceNumber, string, string?][] = [
  ['windX', '風：往右'],
  ['windY', '風：往後'],
  ['windZ', '風：往上'],
  ['gust', '亂流'],
  ['drag', '空氣阻力'],
  ['pull', '吸向中心', '負的是往外推。'],
  ['spin', '繞著中心轉'],
  ['range', '中心影響多遠'],
  ['x', '中心：往右'],
  ['y', '中心：往後'],
  ['z', '中心：高度'],
  ['sphere', '中心放一顆球', '粒子碰到會彈開，0 是沒有。'],
];
function Placing({ layer }: { layer: FxLayer }) {
  const { id, motion } = layer;
  const travel = ([key, label]: readonly [keyof Travel, string]) => (
    <F.Slide
      key={key}
      label={label}
      min={-Math.max(300, Math.abs(layer.travel?.[key] ?? 0))}
      max={Math.min(TRAVEL_LIMIT, Math.max(300, Math.abs(layer.travel?.[key] ?? 0)))}
      unit="cm"
      get={(d) => layerOf(d, id).travel?.[key] ?? 0}
      set={(d, v) => {
        const t = layerOf(d, id).travel;
        if (t) t[key] = v;
      }}
    />
  );
  return (
    <>
      {motion !== 'horizon' && (
        <Extra
          title="位置與角度"
          persistKey="skill-fx:pose"
          hint="把整層搬到別的地方、轉個方向或放大。"
          on={!!layer.pose}
          onChange={(on) =>
            edit(id, (l) => {
              l.pose = on ? { ...NO_POSE } : null;
            })
          }
        >
          {POSE_FIELDS.map(([key, label, unit]) => (
            <F.Slide
              key={key}
              label={label}
              min={key === 'scale' ? 0.1 : key.startsWith('r') ? -180 : -300}
              max={key === 'scale' ? 4 : key.startsWith('r') ? 180 : 300}
              step={POSE_LIMITS[key][2]}
              unit={unit}
              get={(d) => layerOf(d, id).pose?.[key] ?? NO_POSE[key]}
              set={(d, v) => {
                const p = layerOf(d, id).pose;
                if (p) p[key] = v;
              }}
            />
          ))}
        </Extra>
      )}
      {canTravel(motion) && (
        <Extra
          title={motion === 'beam' ? '光束的兩端' : '移動的路線'}
          persistKey="skill-fx:travel"
          hint={
            motion === 'beam' ? '自己決定光束從哪裡射到哪裡。' : '讓整層從一個地方飛到另一個地方。'
          }
          on={!!layer.travel}
          onChange={(on) =>
            edit(id, (l) => {
              l.travel = on ? { ...NO_TRAVEL, x: -100, toX: 100 } : null;
            })
          }
        >
          {TRAVEL_FIELDS.map(travel)}
          <Section title="自己彎路線" persistKey="skill-fx:bend" defaultOpen={false}>
            {CURVE_FIELDS.map(travel)}
          </Section>
        </Extra>
      )}
      {canForce(motion) && (
        <Extra
          title="風與地板"
          persistKey="skill-fx:forces"
          hint="讓粒子被風吹、被吸住，或碰到地板彈起來。"
          on={!!layer.forces}
          onChange={(on) =>
            edit(id, (l) => {
              l.forces = on ? { ...NO_FORCES, windX: 60 } : null;
            })
          }
        >
          {FORCE_FIELDS.map(([key, label, hint]) => (
            <F.Slide
              key={key}
              label={label}
              hint={hint}
              min={FORCE_LIMITS[key][0]}
              max={FORCE_LIMITS[key][1]}
              step={FORCE_LIMITS[key][2]}
              get={(d) => layerOf(d, id).forces?.[key] ?? 0}
              set={(d, v) => {
                const f = layerOf(d, id).forces;
                if (f) f[key] = v;
              }}
            />
          ))}
          <F.Switch
            label="有地板"
            get={(d) => layerOf(d, id).forces?.ground ?? false}
            set={(d, v) => {
              const f = layerOf(d, id).forces;
              if (f) f.ground = v;
            }}
          />
          {layer.forces?.ground &&
            (
              [
                ['floorZ', '地板的高度'],
                ['bounce', '彈多高'],
                ['friction', '多容易停下來'],
              ] as const
            ).map(([key, label]) => (
              <F.Slide
                key={key}
                label={label}
                min={key === 'floorZ' ? -200 : 0}
                max={key === 'floorZ' ? 200 : 1}
                step={FORCE_LIMITS[key][2]}
                get={(d) => layerOf(d, id).forces?.[key] ?? 0}
                set={(d, v) => {
                  const f = layerOf(d, id).forces;
                  if (f) f[key] = v;
                }}
              />
            ))}
        </Extra>
      )}
    </>
  );
}

/* ---------- 變化：一生裡的亮度、大小、快慢 ---------- */
const EASES: Record<string, { label: string; handles?: [number, number, number, number] }> = {
  linear: { label: '平均' },
  smooth: { label: '平順' },
  in: { label: '慢慢開始', handles: [55, 0, 90, 60] },
  out: { label: '慢慢停下', handles: [10, 40, 45, 100] },
  snap: { label: '一下子到', handles: [10, 80, 20, 100] },
};
const easeName = (k: FxLayer['keys'][number]): string => {
  if (k.ease !== 'bezier') return k.ease;
  const same = Object.entries(EASES).find(([, e]) => e.handles?.join() === k.handles?.join());
  return same ? same[0] : `own:${k.handles?.join()}`;
};
/** 表格的曲線寫在「走到這一點」，資料寫在「離開這一點」 */
function toTable(keys: readonly FxLayer['keys'][number][]): Keyframe[] {
  return keys.map((k, i) => ({
    time: Math.round(k.at * 1000) / 10,
    value: Math.round(k.value * 100),
    curve: i ? easeName(keys[i - 1]!) : 'smooth',
  }));
}
function fromTable(channel: Channel, rows: readonly Keyframe[]): FxLayer['keys'] {
  return rows.map((r, i) => {
    const next = rows[i + 1]?.curve ?? 'smooth';
    const handles =
      EASES[next]?.handles ??
      (next.startsWith('own:')
        ? (next.slice(4).split(',').map(Number) as [number, number, number, number])
        : undefined);
    return {
      channel,
      at: r.time / 100,
      value: r.value / 100,
      ease: handles ? 'bezier' : next === 'linear' ? 'linear' : 'smooth',
      ...(handles ? { handles } : {}),
    };
  });
}
const START: Record<Channel, readonly [number, number][]> = {
  glow: [
    [0, 0],
    [0.15, 1],
    [1, 0],
  ],
  scale: [
    [0, 0.3],
    [0.3, 1],
    [1, 1.2],
  ],
  color: [
    [0, 0],
    [1, 1],
  ],
  progress: [
    [0, 0],
    [0.3, 0.7],
    [1, 1],
  ],
  heat: [
    [0, 1],
    [1, 0.2],
  ],
};
function Changes({ layer }: { layer: FxLayer }) {
  const { id, motion, keys } = layer;
  const channels = CHANNELS.filter((c) => c !== 'heat' || motion === 'volume');
  const write = (channel: Channel, own: FxLayer['keys']) =>
    edit(id, (l) => {
      l.keys = tidyKeys([...l.keys.filter((k) => k.channel !== channel), ...own]);
    });
  return (
    <Section
      title="變化"
      persistKey="skill-fx:keys"
      defaultOpen={false}
      summary={channels
        .filter((c) => keys.some((k) => k.channel === c))
        .map((c) => CHANNEL_LABEL[c])
        .join('、')}
      description="讓亮度、大小、快慢在一次裡面慢慢改變。時間 0% 是這一層開始，100% 是結束。"
    >
      {channels.map((channel) => {
        const own = keys.filter((k) => k.channel === channel);
        const used = own.length > 0;
        const customs = [...new Set(own.map(easeName).filter((e) => e.startsWith('own:')))];
        const fixed = channel === 'progress';
        const top = channel === 'progress' || channel === 'color' ? 100 : 400;
        return (
          <div key={channel} className="flex min-w-0 flex-col gap-2">
            <Field label={CHANNEL_LABEL[channel]} hint={CHANNEL_HINT[channel]} layout="inline">
              <Toggle
                checked={used}
                disabled={!used && keys.length + START[channel].length > MAX_KEYS}
                onCheckedChange={(on) =>
                  write(
                    channel,
                    on
                      ? START[channel].map(([at, value]) => ({
                          channel,
                          at,
                          value,
                          ease: 'smooth',
                        }))
                      : [],
                  )
                }
              />
            </Field>
            {used && (
              <KeyframeTable
                aria-label={`${CHANNEL_LABEL[channel]}的變化`}
                value={toTable(own)}
                onChange={(rows) => write(channel, fromTable(channel, rows))}
                timeUnit="%"
                timeStep={1}
                labels={{ time: '時間', value: CHANNEL_LABEL[channel], curve: '怎麼走到這裡' }}
                rules={{
                  timeMax: 100,
                  minGap: 1,
                  valueMax: top,
                  maxCount: 10,
                  first: fixed ? { time: 0, value: 0 } : null,
                  lastValue: fixed ? 100 : null,
                  monotonic: fixed,
                }}
                curves={[
                  ...Object.entries(EASES).map(([value, e]) => ({ value, label: e.label })),
                  ...customs.map((value) => ({ value, label: '檔案裡的曲線' })),
                ]}
              />
            )}
          </div>
        );
      })}
    </Section>
  );
}

export function LayerTab({
  focus,
  pics,
  missing,
}: {
  focus: Focus;
  pics: Pics;
  missing: readonly string[];
}) {
  const spell = tool.use((d) => d.spell);
  const later = useDeferredValue(spell);
  const { layers } = spell;
  const layer = layers.find((l) => l.id === focus.id) ?? layers.at(-1)!;
  const { id, motion } = layer;
  const shown = useMemo(
    () => new Map(later.layers.map((l) => [l.id, posterOf(l, later, pics)])),
    [later, pics],
  );
  const starts = useMemo(() => new Map(schedule(layers).map((l) => [l.id, l.delay])), [layers]);
  const full = layers.length >= MAX_LAYERS;
  const add = (make: (d: SkillDoc, id: number) => FxLayer) => {
    let next = id;
    tool.edit((d) => {
      next = newLayer(d, (n) => make(d, n));
    });
    focus.set(next);
  };
  const shapes = shapeOptions(motion, layer.surface);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`圖層（${layers.length}／${MAX_LAYERS}）`} persistKey="skill-fx:layers">
        <LayerList
          aria-label="圖層"
          compact
          items={layers.map((l) => ({
            id: String(l.id),
            name: layerName(l),
            visible: l.on,
            thumbnail: shown.get(l.id) ?? null,
            meta: `${MOTION_LABEL[l.motion]}・${(starts.get(l.id) ?? 0).toFixed(2)} 秒開始`,
          }))}
          selectedId={String(id)}
          onSelect={(v) => focus.set(Number(v))}
          thumbSize={{ width: 104, height: 72 }}
          onVisibleChange={(v, on) =>
            edit(Number(v), (l) => {
              l.on = on;
            })
          }
          onMoveStart={tool.gesture.begin}
          onMoveEnd={tool.gesture.commit}
          onMove={(from, to) =>
            tool.edit((d) => {
              const [l] = d.spell.layers.splice(from, 1);
              if (l) d.spell.layers.splice(to, 0, l);
            })
          }
          renderActions={(item) => (
            <IconButton
              size="sm"
              label={`拿掉：${item.name}`}
              icon={<X />}
              disabled={layers.length < 2}
              onClick={() => {
                tool.edit((d) => dropLayer(d, Number(item.id)));
                if (Number(item.id) === id) focus.set(tool.now().spell.layers[0]!.id);
              }}
            />
          )}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={full}
            icon={<Plus />}
            onClick={() => add((d, n) => ({ ...starterOf('drift'), id: n, offset: d.spell.focus }))}
          >
            加一層
          </Button>
          <Button
            disabled={full}
            icon={<Copy />}
            onClick={() => add((_, n) => ({ ...structuredClone(layerOf(tool.now(), id)), id: n }))}
          >
            複製這一層
          </Button>
          <Button
            icon={<Eraser />}
            onClick={() => {
              tool.edit((d) => {
                const { look, seed } = d.spell;
                d.title = '自己做的特效';
                d.marks = null;
                d.play = 'whole';
                d.loop = true;
                d.spell = {
                  seed,
                  look,
                  duration: 3,
                  focus: FOCUS,
                  span: 300,
                  layers: [{ ...starterOf('drift'), id: 1, offset: FOCUS }],
                };
              });
              focus.set(1);
            }}
          >
            從一層開始做
          </Button>
        </div>
      </Section>
      <Section title={`這一層：${layerName(layer)}`} persistKey="skill-fx:motion">
        <F.Text
          label="名稱"
          maxLength={48}
          placeholder={layerName({ ...layer, name: '' })}
          get={(d) => layerOf(d, id).name}
          set={(d, v) => {
            layerOf(d, id).name = v;
          }}
        />
        <Field label="動作">
          <MotionPicker layer={layer} />
        </Field>
      </Section>
      <Section title="顏色與樣子" persistKey="skill-fx:looks">
        <F.Color
          label="開始的顏色"
          get={(d) => layerOf(d, id).color}
          set={(d, v) => {
            layerOf(d, id).color = v;
          }}
        />
        <F.Color
          label="結束的顏色"
          get={(d) => layerOf(d, id).endColor}
          set={(d, v) => {
            layerOf(d, id).endColor = v;
          }}
        />
        <Num id={id} k="glow" motion={motion} />
        {isSurface(motion) && (
          <F.Seg
            label="貼在什麼形狀上"
            get={(d) => layerOf(d, id).surface}
            set={(d, v) => {
              const l = layerOf(d, id);
              l.surface = v;
              if (v !== 'plane' && motion === 'shader' && l.shape === 'mist') l.shape = 'spark';
            }}
            options={SURFACES.map((value) => ({ value, label: SURFACE_LABEL[value] }))}
          />
        )}
        {shapes.length > 1 && (
          <F.Pick
            label={shapeTitle(motion)}
            get={(d) => {
              const { shape } = layerOf(d, id);
              return shapes.some((s) => s.value === shape) ? shape : shapes[0]!.value;
            }}
            set={(d, v) => {
              const l = layerOf(d, id);
              l.shape = v;
              if (v === 'petal') l.trail = 0;
            }}
            options={shapes}
          />
        )}
      </Section>
      {hasPattern(motion) && (
        <Pattern layer={layer} picMissing={!!layer.image && missing.includes(layer.image.id)} />
      )}
      <Section title="數量與大小" persistKey="skill-fx:numbers">
        {FIELDS[motion]
          .filter(
            (k) =>
              !(k === 'trail' && layer.shape === 'petal') &&
              !(k === 'depth' && layer.surface === 'plane'),
          )
          .map((k) => (
            <Num key={k} id={id} k={k} motion={motion} />
          ))}
        <Num id={id} k="offset" motion={motion} />
      </Section>
      <Timing layer={layer} layers={layers} />
      <Changes layer={layer} />
      <Placing layer={layer} />
    </div>
  );
}
