/** 礦石培育：種出立體的礦石、收集圖鑑、自己調整，做成圖片、道具卡與玩家的網頁。規格：docs/refactor/specs/mineral-garden.md */
import { Dices, Sprout, Wand2 } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { Button, Field, Notice, Section, StatGrid, Tabs, useToast } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { cardOverflows } from './card';
import { PALETTES, randomLook } from './dress';
import { CardFields, ExportArea } from './ExportArea';
import {
  ARRANGES,
  DRIFTS,
  type GemLook,
  HABITS,
  type Habit,
  INSIDES,
  LAMPS,
  LUSTERS,
  PLAIN_LOOK,
  ROCKS,
  STAGES,
  ZONES,
} from './look';
import { type GardenDoc, type Kind, kindsOf, tool } from './model';
import { OwnGems } from './OwnGems';
import { cardShown, Preview, useCard } from './Preview';
import { getEngine, grow, patchView, reveal, type TabId, useView, viewNow } from './session';
import { crystalKit } from './solids';
import {
  FEED_COLOR,
  FEEDS,
  type FeedId,
  SEED_COLOR,
  SEEDS,
  type SeedId,
  SPECIES,
  type Species,
} from './species';
import {
  ARRANGE_LABEL,
  CREDIT,
  DRIFT_LABEL,
  FEED_LABEL,
  HABIT_LABEL,
  INSIDE_LABEL,
  LAMP_LABEL,
  LUSTER_LABEL,
  ROCK_LABEL,
  S,
  SEED_HINT,
  SEED_LABEL,
  STAGE_LABEL,
  ZONE_LABEL,
} from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const on = <K extends keyof GemLook>(k: K) => ({
  get: (d: GardenDoc): GemLook[K] => d.gem.look[k],
  set: (d: GardenDoc, v: GemLook[K]) => {
    d.gem.look[k] = v;
  },
});
const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const thumbOf = (id: string) => THUMBS[`./thumbs/${id}.webp`];

const Dot = ({ color }: { color: string }) => (
  <span
    aria-hidden
    className="size-4 flex-none rotate-45 rounded-full rounded-bl-sm border border-border-strong"
    style={{ background: color }}
  />
);
const Stars = ({ n }: { n: number }) => (
  <span role="img" aria-label={`稀有度 ${n}／5`} className="tracking-widest text-warning">
    {'★'.repeat(n)}
    {'☆'.repeat(5 - n)}
  </span>
);
const needText = (k: { seed: SeedId | null; need: Species['need'] }) =>
  [
    k.seed ? SEED_LABEL[k.seed] : '哪一種種子都可以',
    ...FEEDS.filter((f) => k.need[f]).map((f) => `${FEED_LABEL[f]}×${k.need[f]}`),
  ].join('＋');
/** 把一種礦石拿去調整 */
function take(k: Kind, roll?: number) {
  tool.edit((d) => {
    d.gem = { ...k.gem, look: { ...k.gem.look, ...(roll ? { seed: roll } : null) } };
  });
  patchView({ tab: 'shape' });
}

/* ---------- 培育 ---------- */

function GrowTab() {
  const { plant, days, found } = useView((s) => s.data);
  const own = tool.use((d) => d.own);
  const plantSeed = (seed: SeedId) =>
    patchView({
      plant: { seed, feeds: [], roll: 1 + Math.floor(Math.random() * 9999), days, done: false },
    });
  const feed = (f: FeedId) => {
    const p = viewNow().plant;
    if (!p || p.done) return;
    const feeds = [...p.feeds, f];
    const done = feeds.length >= p.days;
    const kind = done ? grow.grown(kindsOf(own), p.seed, feeds) : null;
    let list = viewNow().found;
    if (kind) {
      const cm = grow.height(kind.cm, p.roll, feeds);
      const was = list.find((x) => x.id === kind.id);
      list = [
        ...list.filter((x) => x.id !== kind.id),
        { id: kind.id, times: (was?.times ?? 0) + 1, best: Math.max(was?.best ?? 0, cm) },
      ];
      reveal.at = performance.now();
    }
    patchView({ plant: { ...p, feeds, done }, found: list });
  };
  if (!plant)
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Section title="選一顆種子" fixed>
          <div className="grid grid-cols-2 gap-2">
            {SEEDS.map((s) => (
              <Button
                key={s}
                wrap
                className="h-auto justify-start gap-2.5 px-3 py-2 text-left"
                onClick={() => plantSeed(s)}
                data-testid={`seed-${s}`}
              >
                <Dot color={SEED_COLOR[s]} />
                <span className="flex min-w-0 flex-col">
                  <b>{SEED_LABEL[s]}</b>
                  <span className="text-xs font-normal text-muted">{SEED_HINT[s]}</span>
                </span>
              </Button>
            ))}
          </div>
        </Section>
        <Section title="種幾天" description="一天給一樣東西；有些礦石要種滿五天才種得出來。" fixed>
          <Field label="天數">
            <DaysPick />
          </Field>
        </Section>
      </div>
    );
  const kind = grow.grown(kindsOf(own), plant.seed, plant.feeds);
  const track = (
    <ol aria-label="給過的東西" className="m-0 flex list-none flex-wrap items-center gap-2 p-0">
      {Array.from({ length: plant.days }, (_, i) => {
        const f = plant.feeds[i];
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: 第幾天就是它的身分
          <li key={i} className="flex items-center" title={f ? FEED_LABEL[f] : undefined}>
            <Dot color={f ? FEED_COLOR[f] : 'transparent'} />
            <span className="sr-only">{f ? FEED_LABEL[f] : '還沒給'}</span>
          </li>
        );
      })}
    </ol>
  );
  if (plant.done && kind)
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Section title={kind.gem.name} description={kind.gem.sub} fixed>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1" data-testid="garden-result">
            <Stars n={kind.rarity} />
            <span className="text-sm">高 {grow.height(kind.cm, plant.roll, plant.feeds)} 公分</span>
            {found.find((x) => x.id === kind.id)?.times === 1 ? (
              <b className="text-sm text-accent">新發現</b>
            ) : null}
          </div>
          <Facts text={kind.gem.facts} />
          <p className="m-0 text-sm">{kind.gem.text}</p>
          {track}
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" icon={<Sprout />} onClick={() => patchView({ plant: null })}>
              再種一顆
            </Button>
            <Button icon={<Wand2 />} onClick={() => take(kind, plant.roll)}>
              拿去調整
            </Button>
          </div>
        </Section>
      </div>
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="今天給它什麼？"
        description={`${SEED_LABEL[plant.seed]}的種子，第 ${Math.min(plant.days, plant.feeds.length + 1)} 天，共 ${plant.days} 天`}
        fixed
      >
        <div className="grid grid-cols-2 gap-2">
          {FEEDS.map((f) => (
            <Button
              key={f}
              className="justify-start gap-2.5"
              onClick={() => feed(f)}
              data-testid={`feed-${f}`}
            >
              <Dot color={FEED_COLOR[f]} />
              {FEED_LABEL[f]}
            </Button>
          ))}
        </div>
        {track}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={!plant.feeds.length}
            onClick={() => patchView({ plant: { ...plant, feeds: plant.feeds.slice(0, -1) } })}
          >
            收回上一樣
          </Button>
          <Button size="sm" onClick={() => patchView({ plant: null })}>
            換一顆種子
          </Button>
        </div>
      </Section>
    </div>
  );
}
function DaysPick() {
  const days = useView((s) => s.data.days);
  return (
    <div className="flex gap-1.5">
      {[3, 4, 5, 6, 7].map((n) => (
        <Button key={n} size="sm" pressed={days === n} onClick={() => patchView({ days: n })}>
          {n} 天
        </Button>
      ))}
    </div>
  );
}
const Facts = ({ text }: { text: string }) => (
  <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
    {text
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => {
        const m = /^([^：:]{1,8})[：:]\s*(.*)$/.exec(l.trim());
        return m ? (
          <div key={l} className="contents">
            <dt className="text-muted">{m[1]}</dt>
            <dd className="m-0 break-words">{m[2]}</dd>
          </div>
        ) : (
          <dd key={l} className="col-span-2 m-0 break-words">
            {l}
          </dd>
        );
      })}
  </dl>
);

/* ---------- 圖鑑 ---------- */

const KIND = new Map(kindsOf([]).map((k) => [k.id, k]));
function BookTab() {
  const { found, open, peek } = useView((s) => s.data);
  const toast = useToast();
  const got = new Map(found.map((f) => [f.id, f]));
  const n = SPECIES.filter((s) => got.has(s.id)).length;
  const s = SPECIES.find((x) => x.id === peek);
  const seen = s && (open || got.has(s.id));
  const f = s ? got.get(s.id) : undefined;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`種出 ${n} 種，共 ${SPECIES.length} 種`} fixed>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            pressed={open}
            onClick={() => patchView({ open: !open, peek: open && !got.has(peek) ? '' : peek })}
          >
            全部翻開
          </Button>
          <Button
            size="sm"
            disabled={!found.length}
            onClick={() => {
              patchView({ found: [] });
              toast({
                title: '圖鑑已經清空',
                action: { label: '復原', onClick: () => patchView({ found }) },
              });
            }}
          >
            清空紀錄
          </Button>
        </div>
        {s ? (
          <div
            className="flex flex-col gap-2 rounded-md bg-surface-2 p-3"
            data-testid="garden-peek"
          >
            {seen ? (
              <>
                <p className="m-0 text-base font-bold">{s.name}</p>
                <p className="m-0 text-xs text-muted">
                  {s.sub}・{s.real ? '真實的礦物' : '虛構的礦物'}
                </p>
                <Stars n={s.rarity} />
                {f ? (
                  <StatGrid
                    items={[
                      { label: '種出', value: `${f.times} 次` },
                      { label: '最高', value: `${f.best} 公分` },
                    ]}
                  />
                ) : null}
                <Facts text={s.facts} />
                <p className="m-0 text-sm">{s.text}</p>
                <p className="m-0 text-sm text-muted">配方：{needText(s)}</p>
                <Button
                  icon={<Wand2 />}
                  onClick={() => {
                    const k = KIND.get(s.id);
                    if (k) take(k);
                  }}
                >
                  拿去調整
                </Button>
              </>
            ) : (
              <p className="m-0 text-sm">還沒種出來。試試看：{needText(s)}</p>
            )}
          </div>
        ) : null}
      </Section>
      {[...SEEDS, null].map((seed) => (
        <Section
          key={seed ?? 'any'}
          title={seed ? `${SEED_LABEL[seed]}的種子` : '哪一種種子都可以'}
          persistKey={`mineral-garden:book-${seed ?? 'any'}`}
        >
          <div className="grid grid-cols-4 gap-2">
            {SPECIES.filter((x) => x.seed === seed).map((x) => {
              const known = open || got.has(x.id);
              return (
                <Button
                  key={x.id}
                  wrap
                  pressed={peek === x.id}
                  className="h-auto flex-col gap-1 px-1 py-1.5 text-xs"
                  onClick={() => patchView({ peek: x.id })}
                  aria-label={known ? x.name : `還沒種出來的礦石 ${SPECIES.indexOf(x) + 1}`}
                >
                  {known ? (
                    <img
                      src={thumbOf(x.id)}
                      alt=""
                      width={64}
                      height={64}
                      loading="lazy"
                      className="size-16 rounded-sm"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="grid size-16 place-items-center rounded-sm bg-surface-3 text-xl text-muted"
                    >
                      ？
                    </span>
                  )}
                  {known ? x.name : `No. ${String(SPECIES.indexOf(x) + 1).padStart(2, '0')}`}
                </Button>
              );
            })}
          </div>
        </Section>
      ))}
    </div>
  );
}

/* ---------- 造型 ---------- */

const KIT = crystalKit();
const SHAPES = new Map<Habit, ReturnType<typeof KIT.cluster>>();
/** 晶形的小圖：直接用平面畫，不用開 3D */
function drawHabit(ctx: CanvasRenderingContext2D, habit: Habit) {
  let g = SHAPES.get(habit);
  if (!g) {
    g = KIT.cluster({ ...PLAIN_LOOK, habit, arrange: 'single', rough: 10, druse: 0, rock: 'none' });
    SHAPES.set(habit, g);
  }
  const size = ctx.canvas.width;
  const m = KIT.aim([0, 0.94, 0.34], 0);
  const turn = (v: readonly number[]) => {
    const [c, s] = [Math.cos(0.5), Math.sin(0.5)];
    const [x, y, z] = v as [number, number, number];
    return KIT.spun(m, [x * c + z * s, y, z * c - x * s]);
  };
  const polys: { pts: number[][]; far: number; lit: number }[] = [];
  for (const c of g.crystals)
    for (const s of c.solids) {
      if (s.round) {
        ctx.fillStyle = '#8b7bd8';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath();
        ctx.arc(size * 0.4, size * 0.37, size * 0.09, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      for (const f of KIT.faces(s.planes)) {
        const n = turn(KIT.spun(c.turn, s.planes[f.plane] as number[]));
        if (n[2] <= 0) continue;
        const pts = f.ring.map((p) => {
          const v = KIT.spun(c.turn, [p[0] + s.center[0], p[1] + s.center[1], p[2] + s.center[2]]);
          return turn([
            v[0] * c.scale + c.at[0],
            v[1] * c.scale + c.at[1],
            v[2] * c.scale + c.at[2],
          ]);
        });
        polys.push({
          pts,
          far: pts.reduce((a, p) => a + (p[2] as number), 0) / pts.length,
          lit: Math.max(0, n[0] * -0.45 + n[1] * 0.65 + n[2] * 0.5),
        });
      }
    }
  if (!polys.length) return;
  const all = polys.flatMap((p) => p.pts);
  const [x0, x1] = [
    Math.min(...all.map((p) => p[0] as number)),
    Math.max(...all.map((p) => p[0] as number)),
  ];
  const [y0, y1] = [
    Math.min(...all.map((p) => p[1] as number)),
    Math.max(...all.map((p) => p[1] as number)),
  ];
  const k = (size * 0.82) / Math.max(x1 - x0, y1 - y0);
  ctx.lineJoin = 'round';
  ctx.lineWidth = size / 80;
  for (const p of polys.sort((a, b) => a.far - b.far)) {
    ctx.beginPath();
    for (const q of p.pts)
      ctx.lineTo(
        size / 2 + ((q[0] as number) - (x0 + x1) / 2) * k,
        size / 2 - ((q[1] as number) - (y0 + y1) / 2) * k,
      );
    ctx.closePath();
    ctx.fillStyle = `hsl(252 ${48 + p.lit * 22}% ${38 + p.lit * 40}%)`;
    ctx.strokeStyle = 'rgba(255,255,255,.6)';
    ctx.fill();
    ctx.stroke();
  }
}

function Palettes() {
  const { low, mid, high } = tool.use((d) => d.gem.look);
  return (
    <fieldset aria-label="配色" className="m-0 grid grid-cols-4 gap-1.5 border-0 p-0">
      {PALETTES.map((p) => (
        <Button
          key={p.id}
          size="sm"
          pressed={p.low === low && p.mid === mid && p.high === high}
          className="h-auto flex-col gap-1 px-1 py-1.5"
          onClick={() =>
            tool.edit((d) => {
              Object.assign(d.gem.look, { low: p.low, mid: p.mid, high: p.high });
              if (d.gem.look.zone === 'one') d.gem.look.zone = 'rise';
            })
          }
        >
          <span aria-hidden className="flex h-4 w-full overflow-hidden rounded-sm">
            {[p.low, p.mid, p.high].map((c) => (
              <span key={c} className="flex-1" style={{ background: c }} />
            ))}
          </span>
          {p.name}
        </Button>
      ))}
    </fieldset>
  );
}

function ShapeTab() {
  const look = tool.use((d) => d.gem.look);
  const draw = useCallback(drawHabit, []);
  const many = look.arrange !== 'single' && look.arrange !== 'twin';
  const zoned = look.zone !== 'one';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.gem.look = randomLook(Math.random);
            })
          }
        >
          隨機做一顆
        </Button>
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.gem.look.seed = 1 + Math.floor(Math.random() * 99998);
            })
          }
        >
          換一種排法
        </Button>
      </div>
      <Section title="晶形" persistKey="mineral-garden:habit">
        <ThumbToggles<Habit>
          aria-label="晶形"
          options={opts(HABITS, HABIT_LABEL)}
          values={[look.habit]}
          onToggle={(v) =>
            tool.edit((d) => {
              d.gem.look.habit = v;
            })
          }
          draw={draw}
          dim={false}
        />
        <F.Slide label="細長" min={40} max={250} step={5} unit="%" {...on('slender')} />
        <F.Slide label="不規則" min={0} max={100} unit="%" {...on('rough')} />
      </Section>
      <Section title="排法" persistKey="mineral-garden:arrange">
        <F.Seg
          label="怎麼長"
          columns={5}
          {...on('arrange')}
          options={opts(ARRANGES, ARRANGE_LABEL)}
        />
        {many ? <F.Slide label="幾根" min={2} max={40} {...on('count')} /> : null}
        <F.Slide label="整叢大小" min={40} max={140} step={5} unit="%" {...on('size')} />
        {many ? <F.Slide label="大小不一" min={0} max={100} unit="%" {...on('vary')} /> : null}
        {look.arrange !== 'single' ? (
          <F.Slide label="往外倒" min={0} max={100} unit="%" {...on('lean')} />
        ) : null}
      </Section>
      <Section title="顏色" persistKey="mineral-garden:color">
        <Palettes />
        <F.Seg label="怎麼上色" columns={3} {...on('zone')} options={opts(ZONES, ZONE_LABEL)} />
        <F.Color label={zoned ? '第一個顏色' : '顏色'} {...on('low')} />
        {zoned && look.zone !== 'rainbow' ? (
          <>
            {look.zone !== 'halves' ? <F.Color label="第二個顏色" {...on('mid')} /> : null}
            <F.Color
              label={look.zone === 'halves' ? '另一半的顏色' : '第三個顏色'}
              {...on('high')}
            />
          </>
        ) : null}
        {['shells', 'layers', 'patches', 'rainbow'].includes(look.zone) ? (
          <F.Slide label="花紋多密" min={1} max={12} {...on('bands')} />
        ) : null}
      </Section>
      <Section title="質感" persistKey="mineral-garden:skin">
        <F.Seg label="光澤" {...on('luster')} options={opts(LUSTERS, LUSTER_LABEL)} />
        {look.luster !== 'metal' ? (
          <>
            <F.Slide label="透明" min={0} max={100} unit="%" {...on('clear')} />
            {look.clear > 0 ? (
              <F.Slide label="顏色多濃" min={0} max={200} step={5} unit="%" {...on('depth')} />
            ) : null}
          </>
        ) : null}
        <F.Slide label="表面虹彩" min={0} max={100} unit="%" {...on('film')} />
        <F.Slide label="直條紋路" min={0} max={100} unit="%" {...on('lines')} />
        <F.Slide label="亮邊" min={0} max={100} unit="%" {...on('edge')} />
        <F.Slide label="閃光" min={0} max={100} unit="%" {...on('sparkle')} />
      </Section>
      <Section title="裡面的東西" persistKey="mineral-garden:inside">
        <F.Seg
          label="種類"
          columns={4}
          {...on('inside')}
          options={opts(INSIDES, INSIDE_LABEL)}
          disabled={look.luster === 'metal'}
        />
        {look.luster === 'metal' ? (
          <Notice>金屬不透明，看不到裡面。</Notice>
        ) : look.inside !== 'none' ? (
          <>
            <F.Slide
              label={look.inside === 'eye' ? '多大' : '多少'}
              min={0}
              max={100}
              unit="%"
              {...on('much')}
            />
            {look.inside !== 'fire' ? <F.Color label="顏色" {...on('insideColor')} /> : null}
          </>
        ) : null}
      </Section>
      <Section title="發光" persistKey="mineral-garden:glow">
        <F.Slide label="自己發光" min={0} max={100} unit="%" {...on('glow')} />
        {look.glow > 0 ? (
          <>
            <F.Color label="光的顏色" {...on('glowColor')} />
            <F.Switch label="像呼吸一樣明暗" {...on('pulse')} />
          </>
        ) : null}
        <F.Slide
          label="螢光"
          hint="光源換成「紫外光」時才會亮。"
          min={0}
          max={100}
          unit="%"
          {...on('uv')}
        />
        {look.uv > 0 ? <F.Color label="螢光的顏色" {...on('uvColor')} /> : null}
      </Section>
      <Section title="底下的石頭" persistKey="mineral-garden:rock">
        <F.Pick label="種類" {...on('rock')} options={opts(ROCKS, ROCK_LABEL)} />
        {look.rock !== 'none' && look.arrange !== 'geode' ? (
          <F.Slide label="多大" min={0} max={100} unit="%" {...on('rockSize')} />
        ) : null}
        {look.arrange !== 'geode' && look.arrange !== 'float' ? (
          <F.Slide label="旁邊的小晶體" min={0} max={100} unit="%" {...on('druse')} />
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 光線 ---------- */

const SKIES: readonly { name: string; back1: string; back2: string }[] = [
  { name: '晴天', back1: '#e4f3fb', back2: '#9cc3dd' },
  { name: '黃昏', back1: '#ffd9b0', back2: '#8a5a86' },
  { name: '夜空', back1: '#34405c', back2: '#0d1120' },
  { name: '紫夜', back1: '#4a3a78', back2: '#120c26' },
  { name: '燭火', back1: '#4a3020', back2: '#160c08' },
  { name: '深林', back1: '#41604a', back2: '#101c16' },
  { name: '血月', back1: '#5c1c24', back2: '#160508' },
  { name: '白紙', back1: '#ffffff', back2: '#e8e4dc' },
];
function LightTab() {
  const { lamp, drift, backdrop, back1, back2 } = tool.use((d) => d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="光源" fixed>
        <F.Seg
          label="什麼光"
          columns={3}
          get={(d) => d.lamp}
          set={(d, v) => {
            d.lamp = v;
          }}
          options={opts(LAMPS, LAMP_LABEL)}
        />
        {lamp === 'own' ? <F.Color label="光的顏色" {...F.on('lampColor')} /> : null}
        <Field label="快速換方向">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['正面', 10, 32],
                ['側面', -80, 20],
                ['背光', 170, 26],
                ['頭頂', 0, 86],
              ] as const
            ).map(([name, turn, high]) => (
              <Button
                key={name}
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    d.turn = turn;
                    d.high = high;
                  })
                }
              >
                {name}
              </Button>
            ))}
          </div>
        </Field>
        <F.Slide label="左右" min={-180} max={180} step={2} unit="°" {...F.on('turn')} />
        <F.Slide label="高低" min={-10} max={90} unit="°" {...F.on('high')} />
        <F.Slide label="多亮" min={0} max={200} step={5} unit="%" {...F.on('power')} />
      </Section>
      <Section title="場景" persistKey="mineral-garden:stage">
        <F.Seg
          label="放在哪裡"
          columns={4}
          {...F.on('stage')}
          options={opts(STAGES, STAGE_LABEL)}
        />
        <F.Seg
          label="空中飄的"
          columns={3}
          {...F.on('drift')}
          options={opts(DRIFTS, DRIFT_LABEL)}
        />
        {drift !== 'none' ? (
          <F.Slide label="多少" min={0} max={100} unit="%" {...F.on('drifting')} />
        ) : null}
      </Section>
      <Section title="背景" persistKey="mineral-garden:back">
        <F.Switch label="有底色" {...F.on('backdrop')} />
        {backdrop ? (
          <>
            <fieldset aria-label="背景配色" className="m-0 grid grid-cols-4 gap-1.5 border-0 p-0">
              {SKIES.map((s) => (
                <Button
                  key={s.name}
                  size="sm"
                  pressed={s.back1 === back1 && s.back2 === back2}
                  className="h-auto flex-col gap-1 px-1 py-1.5"
                  onClick={() =>
                    tool.edit((d) => {
                      d.back1 = s.back1;
                      d.back2 = s.back2;
                    })
                  }
                >
                  <span
                    aria-hidden
                    className="h-5 w-full rounded-sm"
                    style={{ background: `radial-gradient(${s.back1}, ${s.back2})` }}
                  />
                  {s.name}
                </Button>
              ))}
            </fieldset>
            <F.Color label="中間" {...F.on('back1')} />
            <F.Color label="邊緣" {...F.on('back2')} />
          </>
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 說明 ---------- */

function CardTab() {
  const { gem, card, maker } = tool.use((d) => d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="文字" fixed>
        <F.Text
          label="名字"
          maxLength={20}
          get={(d) => d.gem.name}
          set={(d, v) => {
            d.gem.name = v;
          }}
        />
        <F.Text
          label="英文名或別名"
          maxLength={40}
          get={(d) => d.gem.sub}
          set={(d, v) => {
            d.gem.sub = v;
          }}
        />
        <F.Text
          label="編號"
          maxLength={8}
          get={(d) => d.gem.no}
          set={(d, v) => {
            d.gem.no = v;
          }}
        />
        <F.Pick
          label="稀有度"
          get={(d) => String(d.gem.rarity)}
          set={(d, v) => {
            d.gem.rarity = Number(v);
          }}
          options={[0, 1, 2, 3, 4, 5].map((n) => ({
            value: String(n),
            label: n ? `${'★'.repeat(n)} ${CREDIT[n]}` : (CREDIT[0] as string),
          }))}
        />
        <F.Text
          label="資料"
          hint="一行一項，寫成「名稱：內容」，最多五行。"
          rows={3}
          maxLength={200}
          get={(d) => d.gem.facts}
          set={(d, v) => {
            d.gem.facts = v;
          }}
        />
        <F.Text
          label="說明"
          rows={5}
          maxLength={240}
          get={(d) => d.gem.text}
          set={(d, v) => {
            d.gem.text = v;
          }}
        />
        {cardOverflows(gem, card, maker) ? (
          <Notice tone="warning">說明太長，道具卡放不下的部分不會印出來。</Notice>
        ) : null}
      </Section>
      <Section title="道具卡" persistKey="mineral-garden:card">
        <CardFields />
      </Section>
      <Section
        title="我的礦石"
        description="存起來，之後可以讓玩家種出它。"
        persistKey="mineral-garden:own"
      >
        <OwnGems />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __garden?: unknown;
  }
}
export function App() {
  const view = useView((s) => s.data);
  const card = useCard(cardShown(view));
  useEffect(() => {
    window.__garden = {
      now: tool.now,
      edit: tool.edit,
      engine: getEngine,
      view: viewNow,
      patch: patchView,
    };
    return () => {
      window.__garden = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={view.tab}
          onValueChange={(tab) => patchView({ tab })}
          items={[
            { value: 'grow', label: '培育', content: <GrowTab /> },
            { value: 'book', label: '圖鑑', content: <BookTab /> },
            { value: 'shape', label: '造型', content: <ShapeTab /> },
            { value: 'light', label: '光線', content: <LightTab /> },
            { value: 'card', label: '說明', content: <CardTab /> },
            { value: 'output', label: '匯出', content: <ExportArea card={card} /> },
          ]}
        />
      }
      preview={<Preview card={card} />}
    />
  );
}
