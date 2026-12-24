/** 架空恆星系：設定自己的太陽、行星、衛星，飛過去看、站在地面看天空。規格：docs/refactor/specs/planet-system.md */
import { Copy, Dices, Moon, Plus, RotateCcw } from 'lucide-react';
import { type ReactNode, useEffect, useMemo } from 'react';
import {
  Button,
  Field,
  FontPicker,
  Notice,
  Section,
  Select,
  Tabs,
  TemplateGallery,
  type TemplateItem,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { ExportArea, useCard } from './ExportArea';
import { randomSystem, starFrom } from './generate';
import {
  assets,
  BODY_TYPES,
  type BodyDoc,
  type BodyType,
  bodyOf,
  lightOf,
  MAX_BODIES,
  MAX_SPOTS,
  MAX_STARS,
  mapIds,
  newId,
  newSeed,
  ordered,
  periodOf,
  type SpotDoc,
  type StarDoc,
  type SystemDoc,
  starOf,
  tool,
} from './model';
import { Preview } from './Preview';
import { livable, round, span } from './physics';
import { SAMPLES, type Sample } from './samples';
import { getShip, patchView, stand, type TabId, useView, viewNow, visit } from './session';
import type { WorldLook } from './sky';
import {
  FAMILY_LABEL,
  S,
  SCALE_LABEL,
  STAR_LABEL,
  TYPE_LABEL,
  WORLD_GROUPS,
  WORLD_LABEL,
} from './strings';
import kindsUrl from './thumbs/kinds.webp?url';
import {
  COLOR_NAMES,
  FAMILY_USES,
  RING,
  STAR_KINDS,
  WORLD_LOOK,
  WORLDS,
  type WorldKind,
} from './worlds';

const F = createDocFields(tool);
const THUMBS = import.meta.glob<string>('./thumbs/samples/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const TEMPLATES: TemplateItem<Sample>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  thumbnail: THUMBS[`./thumbs/samples/${s.id}.webp`],
  data: s,
}));
/** 自己改過（剛套用的範本不算，連著看幾個範本不用一直確認） */
const workOf = (d: SystemDoc) => JSON.stringify([d.stars, d.bodies]);
let samples: Set<string> | null = null;
const ownWork = (d: SystemDoc): boolean => {
  samples ??= new Set(SAMPLES.map((s) => workOf(tool.normalize(s.data))));
  return !samples.has(workOf(d));
};
/** 換掉星系，畫面的設定（比例、字型、匯出）留著 */
const load = (
  next: Pick<SystemDoc, 'title' | 'intro' | 'stars' | 'gap' | 'bodies' | 'backdrop'>,
) => {
  const { title, intro, stars, gap, bodies, backdrop } = next;
  tool.replace(tool.normalize({ ...tool.now(), title, intro, stars, gap, bodies, backdrop }));
  visit('all', 'all');
};
const nameOf = (v: string) => v || S.noName;

/* ---------- 星系 ---------- */

const SKY_DIALS = [
  ['stars', '星星'],
  ['galaxy', '銀河'],
  ['nebula', '星雲'],
] as const;
function SystemTab() {
  const own = tool.use(ownWork);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這個恆星系" fixed>
        <F.Text label="名稱" maxLength={40} testId="system-title" {...F.on('title')} />
        <F.Text label="說明" rows={3} maxLength={400} {...F.on('intro')} />
        <Button icon={<Dices />} onClick={() => load(randomSystem(newSeed(), tool.now()))}>
          隨機產生一個恆星系
        </Button>
      </Section>
      <Section title="範本" persistKey="planet-system:samples">
        <TemplateGallery
          aria-label="範本"
          size="sm"
          templates={TEMPLATES}
          confirm={own ? '會換掉現在的恆星和天體（可以復原）。' : false}
          onApply={(t) => load(tool.normalize(t.data.data))}
        />
      </Section>
      <Section title="星空" persistKey="planet-system:sky">
        {SKY_DIALS.map(([k, label]) => (
          <F.Slide
            key={k}
            label={label}
            min={0}
            max={100}
            unit="%"
            get={(d) => d.backdrop[k]}
            set={(d, v) => {
              d.backdrop[k] = v;
            }}
          />
        ))}
        <F.Color
          label="星雲的顏色"
          get={(d) => d.backdrop.colorA}
          set={(d, v) => {
            d.backdrop.colorA = v;
          }}
        />
        <F.Color
          label="星雲的另一個顏色"
          get={(d) => d.backdrop.colorB}
          set={(d, v) => {
            d.backdrop.colorB = v;
          }}
        />
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.backdrop.seed = newSeed();
            })
          }
        >
          換一片星空
        </Button>
      </Section>
    </div>
  );
}
/* ---------- 恆星 ---------- */

function StarsTab() {
  const stars = tool.use((d) => d.stars);
  const id = useView((s) => s.data.star);
  const light = tool.use(lightOf);
  const i = pickedIndex(stars, id);
  const s = stars[i];
  const bind = <K extends keyof StarDoc>(k: K) => ({
    get: (d: SystemDoc): StarDoc[K] => (d.stars[i] ?? s)[k],
    set: (d: SystemDoc, v: StarDoc[K]) => {
      const x = d.stars[i];
      if (x) x[k] = v;
    },
  });
  const [near, far] = livable(light);
  const dead = s.kind === 'pulsar' || s.kind === 'hole';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="恆星"
        fixed
        description={`離中心 ${round(near)}～${round(far)} 天文單位的行星，溫度適合生命。`}
      >
        <PickList<StarDoc>
          aria-label="恆星"
          items={stars}
          selectedId={s.id}
          onSelect={(x) => visit(x, 'star')}
          onItems={(fn) => tool.edit((d) => fn(d.stars))}
          create={() =>
            starOf('star', {
              id: newId('s'),
              name: `恆星 ${stars.length + 1}`,
              size: 0.7,
              temp: 4500,
            })
          }
          name={(v) => nameOf(v.name)}
          meta={(v) => STAR_LABEL[v.kind]}
          max={MAX_STARS}
          min={1}
          addLabel="加一顆伴星"
          removeLabel="拿掉選取的"
        />
        {stars.length > 1 && (
          <F.Num
            label="恆星之間的距離"
            hint="1 天文單位是地球到太陽的距離。"
            min={0.01}
            max={20}
            step={0.01}
            unit="天文單位"
            {...F.on('gap')}
          />
        )}
      </Section>
      <Section title={nameOf(s.name)} fixed>
        <F.Text label="名字" maxLength={20} {...bind('name')} />
        <F.Seg
          label="種類"
          get={(d) => (d.stars[i] ?? s).kind}
          set={(d, kind) => {
            const x = d.stars[i];
            if (x) Object.assign(x, starFrom({ ...x, kind }));
          }}
          options={STAR_KINDS.map((value) => ({ value, label: STAR_LABEL[value] }))}
        />
        {!dead && (
          <>
            <F.Num
              label="大小"
              hint={`太陽的幾倍；直徑約 ${round((s.size * 1392700) / 10000)} 萬公里。`}
              min={0.001}
              max={1000}
              step={0.01}
              unit="倍"
              {...bind('size')}
            />
            <F.Slide
              label="表面溫度"
              hint="越低越紅，越高越藍；太陽是 5772。"
              min={2000}
              max={20000}
              step={50}
              unit="K"
              {...bind('temp')}
            />
          </>
        )}
        <F.Num
          label="質量"
          hint="太陽的幾倍；越重，行星繞得越快。"
          min={0.05}
          max={1000}
          step={0.05}
          unit="倍"
          {...bind('mass')}
        />
        <F.Slide
          label={s.kind === 'hole' ? '吸進去的東西' : s.kind === 'pulsar' ? '光束' : '黑子與噴發'}
          min={0}
          max={100}
          unit="%"
          {...bind('activity')}
        />
        <F.Switch
          label="自己選顏色"
          hint="關掉就照溫度。"
          get={(d) => !!(d.stars[i] ?? s).tint}
          set={(d, v) => {
            const x = d.stars[i];
            if (x) x.tint = v ? '#ff7ab8' : '';
          }}
        />
        {s.tint && <F.Color label="顏色" {...bind('tint')} />}
        <F.Slide label="傾斜" min={0} max={180} unit="°" {...bind('tilt')} />
        <F.Text label="說明" rows={3} maxLength={600} {...bind('note')} />
      </Section>
    </div>
  );
}

/* ---------- 天體 ---------- */

function usePickedBody(): { i: number; b: BodyDoc | undefined } {
  const bodies = tool.use((d) => d.bodies);
  const id = useView((s) => s.data.body);
  const i = pickedIndex(bodies, id);
  return { i, b: bodies[i] };
}
const bindBody =
  (i: number, b: BodyDoc) =>
  <K extends keyof BodyDoc>(k: K) => ({
    get: (d: SystemDoc): BodyDoc[K] => (d.bodies[i] ?? b)[k],
    set: (d: SystemDoc, v: BodyDoc[K]) => {
      const x = d.bodies[i];
      if (x) x[k] = v;
    },
  });
/** 最外面的一顆再往外 */
const nextOut = (d: SystemDoc, host: string) => {
  const list = d.bodies.filter((b) => b.host === host && b.type !== 'comet');
  const last = Math.max(0, ...list.map((b) => (host ? b.far : b.au)));
  if (!host) return Number((last ? last * 1.6 : livable(lightOf(d))[0] * 1.15).toPrecision(3));
  const size = d.bodies.find((b) => b.id === host)?.size ?? 1;
  return Math.round(last ? last * 1.7 : 60 * Math.max(1, size) + 200);
};
function add(b: BodyDoc) {
  tool.edit((d) => {
    d.bodies.push(b);
  });
  visit(b.id, 'body');
}
const makeBody = (type: BodyType, host = ''): BodyDoc => {
  const d = tool.now();
  const n = d.bodies.length + 1;
  const id = newId('b');
  const look = { seed: newSeed() } as WorldLook;
  if (host)
    return bodyOf('moon', {
      id,
      name: `衛星 ${n}`,
      host,
      size: 0.25,
      far: nextOut(d, host),
      phase: Math.round(Math.random() * 360),
      locked: true,
      tilt: 3,
      look,
    });
  const au = nextOut(d, '');
  if (type === 'belt') return bodyOf('rock', { id, type, name: `小行星帶 ${n}`, au, look });
  if (type === 'comet')
    return bodyOf('snow', {
      id,
      type,
      name: `彗星 ${n}`,
      au,
      e: 0.9,
      inc: 20,
      phase: 352,
      size: 0.002,
      look,
    });
  return bodyOf('earth', {
    id,
    name: `行星 ${n}`,
    au,
    phase: Math.round(Math.random() * 360),
    look,
  });
};

function BodyList() {
  const d = tool.use((v) => v);
  const { b } = usePickedBody();
  const at = useView((s) => s.data.at);
  const list = ordered(d.bodies);
  const full = d.bodies.length >= MAX_BODIES;
  /* 選到衛星時，「加衛星」是加在它的母星 */
  const mom = b
    ? b.host
      ? d.bodies.find((x) => x.id === b.host)
      : b.type === 'world'
        ? b
        : undefined
    : undefined;
  return (
    <Section
      title="天體"
      fixed
      description={`由裡到外排；照距離自動排順序。${d.bodies.length}／${MAX_BODIES}`}
    >
      {list.length ? (
        <ul aria-label="天體" className="m-0 flex list-none flex-col gap-1 p-0">
          {list.map((x) => (
            <li key={x.id} className={x.host ? 'pl-6' : undefined}>
              <Button
                className="w-full justify-start gap-2 text-left"
                pressed={b?.id === x.id}
                onClick={() => visit(x.id, 'body')}
              >
                <span className="min-w-0 flex-1 truncate">{nameOf(x.name)}</span>
                <span className="shrink-0 text-xs text-muted">
                  {x.secret ? '秘密・' : ''}
                  {x.type === 'world' ? WORLD_LABEL[x.kind] : TYPE_LABEL[x.type]}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">還沒有天體。</p>
      )}
      <div className="flex flex-wrap gap-2">
        {BODY_TYPES.map((t) => (
          <Button
            key={t}
            size="sm"
            icon={<Plus />}
            disabled={full}
            onClick={() => add(makeBody(t))}
          >
            {TYPE_LABEL[t]}
          </Button>
        ))}
        <Button
          size="sm"
          icon={<Moon />}
          disabled={full || !mom}
          onClick={() => mom && add(makeBody('world', mom.id))}
        >
          {mom ? `「${nameOf(mom.name)}」的衛星` : '衛星'}
        </Button>
      </div>
      {b && (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Copy />}
            disabled={full}
            onClick={() =>
              add({
                ...structuredClone(b),
                id: newId('b'),
                name: `${b.name}二`.slice(0, 20),
                phase: (b.phase + 40) % 360,
                au: Number((b.au * 1.15).toPrecision(3)),
                far: Math.round(b.far * 1.3),
              })
            }
          >
            複製一個
          </Button>
          <Button
            size="sm"
            onClick={() => {
              const next = list[list.indexOf(b) - 1] ?? list[1];
              tool.edit((v) => {
                v.bodies = v.bodies.filter((x) => x.id !== b.id && x.host !== b.id);
              });
              patchView({ body: next && next.host !== b.id ? next.id : '' });
              if (at === b.id) visit('all', 'all');
            }}
          >
            {d.bodies.some((x) => x.host === b.id) ? '刪掉它和它的衛星' : '刪掉選取的'}
          </Button>
        </div>
      )}
    </Section>
  );
}
function OrbitFields({ i, b }: { i: number; b: BodyDoc }) {
  const on = bindBody(i, b);
  const days = tool.use((d) => periodOf(d, { ...b, year: 0 }));
  const [near, far] = livable(tool.use(lightOf));
  const mild = b.au >= near && b.au <= far;
  return (
    <Section title="軌道" persistKey="planet-system:orbit">
      {b.host ? (
        <F.Num
          label="離母星多遠"
          hint="單位是一千公里；月球是 384。"
          min={5}
          max={100000}
          step={10}
          unit="千公里"
          {...on('far')}
        />
      ) : (
        <F.Num
          label="離恆星多遠"
          hint={
            b.type === 'world'
              ? mild
                ? '這個距離適合生命。'
                : `適合生命的是 ${round(near)}～${round(far)}。`
              : '1 是地球到太陽的距離。'
          }
          min={0.005}
          max={1000}
          step={0.01}
          unit="天文單位"
          {...on('au')}
        />
      )}
      <F.Switch
        label="自己決定一圈多久"
        hint={`照距離算是 ${span(days)}。`}
        get={(d) => (d.bodies[i] ?? b).year > 0}
        set={(d, v) => {
          const x = d.bodies[i];
          if (x) x.year = v ? Math.max(0.1, Number(days.toPrecision(3))) : 0;
        }}
      />
      {b.year > 0 && <F.Num label="一圈" min={0.01} max={1e7} step={1} unit="天" {...on('year')} />}
      {b.type === 'belt' ? (
        <>
          <F.Slide label="寬度" min={4} max={80} unit="%" {...on('width')} />
          <F.Slide label="多少" min={5} max={100} unit="%" {...on('amount')} />
        </>
      ) : (
        <F.Slide
          label="橢圓"
          hint="0 是正圓；彗星大約 0.9。"
          min={0}
          max={0.98}
          step={0.01}
          {...on('e')}
        />
      )}
      <F.Slide label="軌道傾斜" min={0} max={180} unit="°" {...on('inc')} />
      {b.type !== 'belt' && (
        <F.Slide label="現在的位置" min={0} max={360} unit="°" {...on('phase')} />
      )}
      {b.type !== 'belt' && <F.Color label="軌道線的顏色" {...on('color')} />}
    </Section>
  );
}
function SpotFields({ i, b }: { i: number; b: BodyDoc }) {
  return (
    <Section
      title="地表的標記"
      description="城市、遺跡、登陸地點；靠近時會顯示名字。"
      persistKey="planet-system:spots"
      defaultOpen={b.spots.length > 0}
    >
      <PickSpots key={b.id} i={i} b={b} />
    </Section>
  );
}
function PickSpots({ i, b }: { i: number; b: BodyDoc }) {
  const id = useView((s) => s.data.spot);
  const k = pickedIndex(b.spots, id);
  const s = b.spots[k];
  const bind = <K extends keyof SpotDoc>(key: K) => ({
    get: (d: SystemDoc): SpotDoc[K] => (d.bodies[i]?.spots[k] ?? s)[key],
    set: (d: SystemDoc, v: SpotDoc[K]) => {
      const x = d.bodies[i]?.spots[k];
      if (x) x[key] = v;
    },
  });
  return (
    <>
      <PickList<SpotDoc>
        aria-label="地表的標記"
        items={b.spots}
        selectedId={s?.id ?? null}
        onSelect={(x) => patchView({ spot: x })}
        onItems={(fn) =>
          tool.edit((d) => {
            const x = d.bodies[i];
            if (x) fn(x.spots);
          })
        }
        create={() => {
          const ship = getShip();
          const mid = ship?.engine.touch(0.5, 0.5, ship.pilot.shot(tool.now()));
          const here = mid?.id === b.id ? mid : { lat: 0, lon: 0 };
          return {
            id: newId('p'),
            name: `地點 ${b.spots.length + 1}`,
            lat: Math.round(here.lat),
            lon: Math.round(here.lon),
            color: '#ffd27a',
          };
        }}
        name={(v) => nameOf(v.name)}
        max={MAX_SPOTS}
        addLabel="在畫面正中間加一個"
        removeLabel="拿掉選取的"
        empty="還沒有標記。"
      />
      {s && (
        <>
          <F.Text label="名字" maxLength={20} {...bind('name')} />
          <F.Slide label="緯度" min={-90} max={90} unit="°" {...bind('lat')} />
          <F.Slide label="經度" min={-180} max={180} unit="°" {...bind('lon')} />
          <F.Color label="顏色" {...bind('color')} />
          <Button
            onClick={() => {
              getShip()?.pilot.go(b.id, true);
              patchView({ at: b.id, body: b.id });
              stand(s.lat, s.lon);
            }}
          >
            站在「{nameOf(s.name)}」看天空
          </Button>
        </>
      )}
    </>
  );
}
function BodiesTab() {
  const { i, b } = usePickedBody();
  if (!b) return <BodyList />;
  const on = bindBody(i, b);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <BodyList />
      <Section title={nameOf(b.name)} fixed>
        <F.Text label="名字" maxLength={20} testId="body-name" {...on('name')} />
        {b.type === 'world' && (
          <F.Num
            label="大小"
            hint={`地球的幾倍；直徑約 ${round(b.size * 12742)} 公里。`}
            min={0.01}
            max={30}
            step={0.05}
            unit="倍"
            {...on('size')}
          />
        )}
        {b.type === 'comet' && <F.Slide label="尾巴" min={0} max={100} unit="%" {...on('tail')} />}
        <F.Text label="說明" rows={4} maxLength={600} {...on('note')} />
        <F.Switch label="只有自己看得到" hint="不會放進玩家的網頁。" {...on('secret')} />
      </Section>
      <OrbitFields i={i} b={b} />
      {b.type === 'world' && (
        <>
          <Section title="一天" persistKey="planet-system:day">
            <F.Switch
              label="永遠同一面朝著它"
              hint={
                b.host ? '像月球一樣，母星上只看得到一面。' : '一面永遠是白天，一面永遠是晚上。'
              }
              {...on('locked')}
            />
            {!b.locked && (
              <>
                <F.Num
                  label="自轉一圈"
                  min={0.5}
                  max={100000}
                  step={1}
                  unit="小時"
                  {...on('hours')}
                />
                <F.Switch label="反著轉" hint="太陽從西邊出來。" {...on('back')} />
              </>
            )}
            <F.Slide
              label="地軸傾斜"
              hint="越斜，四季差越多；地球是 23。"
              min={0}
              max={180}
              unit="°"
              {...on('tilt')}
            />
          </Section>
          <SpotFields i={i} b={b} />
        </>
      )}
    </div>
  );
}

/* ---------- 外觀 ---------- */

const COLS = 8;
const ROWS = 4;
function KindPicker({ value, onPick }: { value: WorldKind; onPick: (k: WorldKind) => void }) {
  return WORLD_GROUPS.map((g) => (
    <Field key={g.label} label={g.label}>
      <fieldset aria-label={g.label} className="m-0 grid grid-cols-4 gap-1.5 border-0 p-0">
        {g.kinds.map((k) => {
          const n = WORLDS.indexOf(k);
          return (
            <Button
              key={k}
              pressed={k === value}
              className="h-auto min-w-0 flex-col gap-1 px-1 py-1.5 text-xs"
              onClick={() => onPick(k)}
            >
              <span
                aria-hidden
                className="size-12 rounded-full"
                style={{
                  backgroundImage: `url(${kindsUrl})`,
                  backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
                  backgroundPosition: `${((n % COLS) / (COLS - 1)) * 100}% ${(Math.floor(n / COLS) / (ROWS - 1)) * 100}%`,
                }}
              />
              {WORLD_LABEL[k]}
            </Button>
          );
        })}
      </fieldset>
    </Field>
  ));
}
type Dial = Exclude<keyof WorldLook, 'family' | 'seed' | 'colors' | 'mapSea' | `${string}Color`>;
const DIAL: Record<Dial, { label: string; hint?: string }> = {
  sea: { label: '海' },
  ice: { label: '兩極的冰' },
  wet: { label: '綠地', hint: '越多越濕潤，越少越像沙漠。' },
  relief: { label: '起伏' },
  land: { label: '大陸的大小', hint: '小的是很多小島。' },
  craters: { label: '隕石坑' },
  lights: { label: '夜裡的燈火', hint: '有多少人住。' },
  glow: { label: '發光' },
  bands: { label: '條紋' },
  storms: { label: '風暴' },
  clouds: { label: '雲' },
  air: { label: '大氣的厚度', hint: '越厚越暖；0 就沒有藍天。' },
};
function LookTab() {
  const { i, b } = usePickedBody();
  const worlds = tool.use((d) => d.bodies);
  const choose = (
    <Section title="哪一顆" fixed>
      <Field label="天體">
        <Select
          value={b?.id ?? ''}
          onValueChange={(id) => visit(id, 'body')}
          options={ordered(worlds).map((x) => ({
            value: x.id,
            label: `${x.host ? '　' : ''}${nameOf(x.name)}`,
          }))}
          data-testid="look-target"
        />
      </Field>
    </Section>
  );
  if (!b) return <Notice>還沒有天體，先到「天體」加一個。</Notice>;
  const look = b.look;
  const bind = <K extends keyof WorldLook>(k: K) => ({
    get: (d: SystemDoc): WorldLook[K] => (d.bodies[i] ?? b).look[k],
    set: (d: SystemDoc, v: WorldLook[K]) => {
      const x = d.bodies[i];
      if (x) x.look[k] = v;
    },
  });
  const dial = (k: Dial): ReactNode => (
    <F.Slide
      key={k}
      label={k === 'sea' && look.family === 'lava' ? '岩漿' : DIAL[k].label}
      hint={DIAL[k].hint}
      min={0}
      max={100}
      unit="%"
      {...bind(k)}
    />
  );
  const color = (n: number, label: string): ReactNode => (
    <F.Color
      key={label}
      label={label}
      get={(d) => (d.bodies[i] ?? b).look.colors[n]}
      set={(d, v) => {
        const x = d.bodies[i];
        if (x) x.look.colors[n] = v;
      }}
    />
  );
  const setBody = (fn: (x: BodyDoc) => void) =>
    tool.edit((d) => {
      const x = d.bodies[i];
      if (x) fn(x);
    });
  if (b.type !== 'world')
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {choose}
        <Section title="顏色" fixed>
          {b.type === 'belt' ? (
            color(1, '石頭')
          ) : (
            <>
              {color(4, '塵埃的尾巴')}
              <F.Color label="氣體的尾巴" {...bind('airColor')} />
            </>
          )}
        </Section>
      </div>
    );
  const uses = FAMILY_USES[look.family];
  const dials = uses.filter((k): k is Dial => k in DIAL && k !== 'glow');
  const drawable = look.family === 'land' || look.family === 'vein' || look.family === 'city';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {choose}
      <Section title="種類" fixed description="換種類會換掉下面的數字和顏色。">
        <KindPicker
          value={b.kind}
          onPick={(kind) =>
            setBody((x) => {
              x.kind = kind;
              x.look = {
                ...WORLD_LOOK[kind],
                colors: [...WORLD_LOOK[kind].colors],
                seed: x.look.seed,
              };
            })
          }
        />
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Dices />}
            onClick={() =>
              setBody((x) => {
                x.look.seed = newSeed();
              })
            }
          >
            換一個樣子
          </Button>
          <Button
            icon={<RotateCcw />}
            onClick={() =>
              setBody((x) => {
                x.look = {
                  ...WORLD_LOOK[x.kind],
                  colors: [...WORLD_LOOK[x.kind].colors],
                  seed: x.look.seed,
                };
              })
            }
          >
            數字和顏色回到預設
          </Button>
        </div>
      </Section>
      <Section title={FAMILY_LABEL[look.family]} persistKey="planet-system:ground">
        {dials.map(dial)}
        {uses.includes('glow') && (
          <>
            {dial('glow')}
            {look.glow > 0 && <F.Color label="光的顏色" {...bind('glowColor')} />}
          </>
        )}
        {uses.includes('lights') && look.lights > 0 && (
          <F.Color label="燈火的顏色" {...bind('lightColor')} />
        )}
      </Section>
      <Section title="大氣與雲" persistKey="planet-system:air">
        {dial('air')}
        {look.air > 0 && <F.Color label="天空的顏色" {...bind('airColor')} />}
        {look.family !== 'gas' && dial('clouds')}
        {look.family !== 'gas' && look.clouds > 0 && (
          <F.Color label="雲的顏色" {...bind('cloudColor')} />
        )}
      </Section>
      <Section title="地表的顏色" persistKey="planet-system:colors">
        {COLOR_NAMES[look.family].map((label, n) => (label ? color(n, label) : null))}
      </Section>
      <RingFields i={i} b={b} />
      <Section
        title="自己的地圖"
        description="寬是高的 2 倍、攤平的世界地圖；會包在星球上。"
        persistKey="planet-system:map"
        defaultOpen={!!b.map}
      >
        {drawable ? (
          <>
            <DocImage
              assets={assets}
              value={b.map}
              maxSide={4096}
              label="拖放或貼上世界地圖"
              onChange={(v) =>
                setBody((x) => {
                  x.map = v;
                })
              }
            />
            {b.map && Math.abs(b.map.width / b.map.height - 2) > 0.1 ? (
              <Notice tone="warning">這張不是 2:1，會被拉長或壓扁。</Notice>
            ) : null}
            {b.map && (
              <F.Switch label="藍色的地方當成海" hint="海會反光，也比較平。" {...bind('mapSea')} />
            )}
          </>
        ) : (
          <p className="m-0 text-sm text-muted">
            「{FAMILY_LABEL[look.family]}」的種類不能放地圖，請換成有海有陸的種類。
          </p>
        )}
      </Section>
    </div>
  );
}
function RingFields({ i, b }: { i: number; b: BodyDoc }) {
  const bind = <K extends 'inner' | 'outer' | 'density' | 'color' | 'color2'>(k: K) => ({
    get: (d: SystemDoc) => (d.bodies[i]?.ring ?? RING)[k],
    set: (d: SystemDoc, v: (typeof RING)[K]) => {
      const x = d.bodies[i];
      if (x?.ring) x.ring[k] = v;
    },
  });
  return (
    <Section title="星環" persistKey="planet-system:ring" defaultOpen={!!b.ring}>
      <F.Switch
        label="有環"
        get={(d) => !!d.bodies[i]?.ring}
        set={(d, v) => {
          const x = d.bodies[i];
          if (x) x.ring = v ? { ...RING, seed: newSeed() } : null;
        }}
      />
      {b.ring && (
        <>
          <F.Slide label="裡面的邊" min={1.1} max={5} step={0.05} unit="倍" {...bind('inner')} />
          <F.Slide
            label="外面的邊"
            hint="星球半徑的幾倍。"
            min={Math.max(1.2, Number((b.ring.inner + 0.1).toFixed(2)))}
            max={8}
            step={0.05}
            unit="倍"
            {...bind('outer')}
          />
          <F.Slide label="濃淡" min={5} max={100} unit="%" {...bind('density')} />
          <F.Color label="顏色" {...bind('color')} />
          <F.Color label="亮的地方" {...bind('color2')} />
        </>
      )}
    </Section>
  );
}

/* ---------- 畫面 ---------- */

function ScreenTab() {
  const font = tool.use((d) => d.font);
  const title = tool.use((d) => d.title);
  const names = tool.use((d) => d.names);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫面" fixed>
        <F.Seg
          label="大小與距離"
          hint="真實比例裡，行星小到幾乎看不見，要點名字飛過去。"
          {...F.on('scale')}
          options={(['show', 'real'] as const).map((value) => ({
            value,
            label: SCALE_LABEL[value],
          }))}
        />
        <F.Switch label="畫軌道線" {...F.on('orbits')} />
        <F.Slide
          label="暗面的亮度"
          hint="0 最接近真的太空。"
          min={0}
          max={100}
          unit="%"
          {...F.on('fill')}
        />
      </Section>
      <Section title="名字" fixed>
        <F.Switch label="顯示名字" {...F.on('names')} />
        {names && <F.Slide label="大小" min={50} max={250} unit="%" {...F.on('nameSize')} />}
        <Field label="字型">
          <FontPicker
            value={font}
            previewText={title || S.name}
            onChange={(v) =>
              tool.edit((d) => {
                d.font = { ...v };
              })
            }
          />
        </Field>
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __planets?: unknown;
  }
}
const files = docAssets(tool, assets, mapIds);

export function App() {
  const tab = useView((s) => s.data.tab);
  const output = useView((s) => s.data.output);
  const isCard = tab === 'output' && output === 'card';
  const card = useCard(isCard);
  useAssetCleanup(tool, assets, mapIds);
  useEffect(() => {
    window.__planets = {
      doc: tool.now,
      edit: tool.edit,
      ship: getShip,
      view: viewNow,
      patchView,
      visit,
      samples: SAMPLES,
      load: (id: string) => {
        const s = SAMPLES.find((x) => x.id === id);
        if (s) load(tool.normalize(s.data));
      },
    };
    return () => {
      window.__planets = undefined;
    };
  }, []);
  const settings = useMemo(
    () => ({
      system: <SystemTab />,
      stars: <StarsTab />,
      bodies: <BodiesTab />,
      look: <LookTab />,
      screen: <ScreenTab />,
    }),
    [],
  );
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      getFiles={files.getFiles}
      beforeLoad={files.beforeLoad}
      onReset={() => visit('all', 'all')}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'system', label: '星系', content: settings.system },
            { value: 'stars', label: '恆星', content: settings.stars },
            { value: 'bodies', label: '天體', content: settings.bodies },
            { value: 'look', label: '外觀', content: settings.look },
            { value: 'screen', label: '畫面', content: settings.screen },
            { value: 'output', label: '匯出', content: <ExportArea card={card} /> },
          ]}
        />
      }
      preview={<Preview card={isCard ? card : null} />}
    />
  );
}
