/** 微縮房間：把一間房間切開來看，擺家具、點燈。規格：docs/refactor/specs/mini-room.md */
import { Copy, Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Button,
  Field,
  Section,
  Segmented,
  Select,
  Tabs,
  TemplateGallery,
  type TemplateItem,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { ExportArea } from './ExportArea';
import { PIECE_GROUPS, PIECE_KINDS, type PieceKind, pieceOf } from './furniture';
import { restHeight, toSpot } from './layout';
import {
  assetIds,
  assets,
  CUTS,
  firstDoc,
  type Item,
  initialDoc,
  MAX_ITEMS,
  type RoomDoc,
  TIMES,
  tool,
} from './model';
import { newId, Preview } from './Preview';
import { SAMPLES, type Sample, sampleDoc } from './samples';
import { getStage, patchView, type TabId, useView } from './session';
import { MAX_LAMPS } from './stage';
import { CUT_LABEL, FLOOR_LABEL, S, TIME_LABEL, WALL_LABEL } from './strings';
import { FLOORS, WALLS } from './surfaces';

const F = createDocFields(tool);
const files = docAssets(tool, assets, assetIds);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const TEMPLATES: TemplateItem<Sample>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  thumbnail: THUMBS[`./thumbs/${s.id}.webp`],
  data: s,
}));
const workOf = (d: Pick<RoomDoc, 'items'>) =>
  JSON.stringify(d.items.map((i) => [i.kind, i.x, i.z, i.turn, i.size, i.color]));
const SAMPLE_WORK = new Set([
  ...SAMPLES.map((s) => workOf(sampleDoc(s))),
  workOf(tool.normalize(firstDoc())),
]);
/** 自己擺過東西（剛套用的範本不算，連著看幾個範本不用一直確認） */
const ownWork = (d: RoomDoc): boolean => d.items.length > 0 && !SAMPLE_WORK.has(workOf(d));

/** 房間變大變小時，東西留在原本的公尺位置 */
function resize(key: 'w' | 'd' | 'h') {
  return {
    get: (d: RoomDoc) => d[key],
    set: (d: RoomDoc, v: number) => {
      const old = { w: d.w, d: d.d, h: d.h };
      const lift = key === 'h' ? (v - d.h) * 100 : 0;
      d[key] = v;
      if (key === 'h') {
        for (const i of d.items)
          if (pieceOf(i.kind).hang) i.raise = Math.max(0, Math.round(i.raise + lift));
        return;
      }
      for (const i of d.items) {
        /* 貼著牆的跟著牆走，其他的不動 */
        const at = (f: number, was: number, now: number) => {
          const m = (f - 0.5) * was;
          const near = was / 2 - Math.abs(m);
          return near < 0.75 ? Math.sign(m) * (now / 2 - near) : m;
        };
        Object.assign(i, toSpot(i.kind, i.size, at(i.x, old.w, d.w), at(i.z, old.d, d.d), d));
      }
    },
  };
}

/* ---------- 房間 ---------- */

function RoomTab() {
  const own = tool.use(ownWork);
  const empty = tool.use((d) => d.items.length === 0);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="範本" persistKey="mini-room:samples">
        <TemplateGallery
          aria-label="範本"
          size="sm"
          templates={TEMPLATES}
          confirm={own ? '會換掉現在的房間和裡面的東西（可以復原）。' : false}
          onApply={(t) => tool.replace(tool.normalize(sampleDoc(t.data, tool.now())))}
        />
        <Button
          disabled={empty}
          onClick={() =>
            tool.edit((d) => {
              d.items = [];
            })
          }
        >
          清空，只留房間
        </Button>
      </Section>
      <Section title="大小" fixed>
        <F.Slide label="寬" min={2} max={16} step={0.1} unit="m" {...resize('w')} />
        <F.Slide label="深" min={2} max={16} step={0.1} unit="m" {...resize('d')} />
        <F.Slide label="牆高" min={2} max={6} step={0.1} unit="m" {...resize('h')} />
      </Section>
      <Section title="擋住視線的牆" fixed>
        <F.Seg label="怎麼辦" {...F.on('cut')} options={opts(CUTS, CUT_LABEL)} />
      </Section>
    </div>
  );
}

/* ---------- 牆和地板 ---------- */

function WallsTab() {
  const skirt = tool.use((d) => d.skirt);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="地板" persistKey="mini-room:floor">
        <F.Pick label="種類" {...F.on('floor')} options={opts(FLOORS, FLOOR_LABEL)} />
        <F.Color label="顏色" {...F.on('floorA')} />
        <F.Color label="第二個顏色" hint="縫、邊、花紋。" {...F.on('floorB')} />
      </Section>
      <Section title="牆" persistKey="mini-room:wall">
        <F.Pick label="種類" {...F.on('wall')} options={opts(WALLS, WALL_LABEL)} />
        <F.Color label="顏色" {...F.on('wallA')} />
        <F.Color label="第二個顏色" hint="縫、花紋。" {...F.on('wallB')} />
        <F.Slide
          label="牆裙"
          hint={skirt ? undefined : '牆的下半截再包一層木板。'}
          min={0}
          max={200}
          step={5}
          unit="cm"
          {...F.on('skirt')}
        />
        <F.Color label="牆裙與踢腳板的顏色" {...F.on('trim')} />
      </Section>
      <Section title="切面與底座" persistKey="mini-room:base">
        <F.Color label="顏色" {...F.on('edge')} />
        <F.Slide label="底座多厚" min={4} max={150} step={2} unit="cm" {...F.on('base')} />
      </Section>
    </div>
  );
}

/* ---------- 東西 ---------- */

const KIND_OPTIONS = PIECE_GROUPS.map((g) => ({
  label: g.label,
  options: g.kinds.map((value) => ({ value, label: pieceOf(value).name })),
}));
function ThingsTab({
  picked,
  onPick,
}: {
  picked: string | null;
  onPick: (id: string | null) => void;
}) {
  const items = tool.use((d) => d.items);
  const next = useView((s) => s.data.kind);
  const group = useView((s) => s.data.group);
  const kinds = PIECE_GROUPS.find((g) => g.label === group)?.kinds ?? [];
  const i = pickedIndex(items, picked);
  const t = items[i];
  const p = t && pieceOf(t.kind);
  const bind = <K extends keyof Item>(k: K) => ({
    get: (d: RoomDoc): Item[K] => (d.items[i] ?? t)[k],
    set: (d: RoomDoc, v: Item[K]) => {
      const x = d.items[i];
      if (x) x[k] = v;
    },
  });
  const metre = (key: 'x' | 'z', side: 'w' | 'd') => ({
    get: (d: RoomDoc) => Math.round(((d.items[i] ?? t)[key] - 0.5) * d[side] * 100) / 100,
    set: (d: RoomDoc, v: number) => {
      const x = d.items[i];
      if (x) x[key] = Math.min(1, Math.max(0, v / d[side] + 0.5));
    },
  });
  const make = (kind: PieceKind): Item => {
    const d = tool.now();
    const wall = pieceOf(kind).wall !== undefined;
    return {
      id: newId(),
      kind,
      ...toSpot(kind, 100, 0, wall ? -d.d / 2 : 0, d),
      raise: restHeight(kind, 0, 0, d.items, d),
      turn: 0,
      size: 100,
      color: pieceOf(kind).color,
      image: null,
    };
  };
  const lamps = items.filter((v) => pieceOf(v.kind).glow).length;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="放一個" fixed description="選好之後，在預覽上點要放的地方。">
        <Field label="種類">
          <Select
            value={group}
            onValueChange={(v) => {
              const g = PIECE_GROUPS.find((x) => x.label === v);
              if (g) patchView({ group: v, kind: g.kinds[0] });
            }}
            options={PIECE_GROUPS.map((g) => ({ value: g.label, label: g.label }))}
          />
        </Field>
        <Segmented<PieceKind>
          aria-label="放什麼"
          size="sm"
          columns={3}
          value={next}
          onValueChange={(v) => patchView({ kind: v })}
          options={kinds.map((value) => ({ value, label: pieceOf(value).name }))}
        />
        <Button
          icon={<Shuffle />}
          onClick={() => {
            const kind = PIECE_KINDS[Math.floor(Math.random() * PIECE_KINDS.length)];
            patchView({ kind, group: pieceOf(kind).group });
          }}
        >
          隨便選一樣
        </Button>
      </Section>
      {t && p && (
        <Section title={`選到的：${p.name}`} fixed>
          <Button
            icon={<Copy />}
            disabled={items.length >= MAX_ITEMS}
            onClick={() => {
              const copy: Item = { ...t, id: newId() };
              tool.edit((d) => {
                const x = (t.x - 0.5) * d.w + (t.x < 0.5 ? 1 : -1) * pieceOf(t.kind).w;
                Object.assign(copy, toSpot(t.kind, t.size, x, (t.z - 0.5) * d.d, d));
                d.items.push(copy);
              });
              onPick(copy.id);
            }}
          >
            再放一個一樣的
          </Button>
          <F.Pick
            label="換成"
            get={(d) => (d.items[i] ?? t).kind}
            set={(d, v) => {
              const x = d.items[i];
              if (!x) return;
              /* 沒改過顏色的，換成新東西自己的顏色 */
              if (x.color === pieceOf(x.kind).color) x.color = pieceOf(v).color;
              const same = (pieceOf(v).wall === undefined) === (pieceOf(x.kind).wall === undefined);
              x.kind = v;
              if (!same || pieceOf(v).hang)
                x.raise = restHeight(v, (x.x - 0.5) * d.w, (x.z - 0.5) * d.d, d.items, d, x.id);
            }}
            options={KIND_OPTIONS}
          />
          <F.Color label="顏色" hint="主要的顏色，其他部分不變。" {...bind('color')} />
          {p.wall === undefined && (
            <F.Slide label="方向" min={0} max={360} step={5} unit="°" {...bind('turn')} />
          )}
          <F.Slide label="大小" min={20} max={400} step={5} unit="%" {...bind('size')} />
          <F.Slide label="離地" min={0} max={400} step={1} unit="cm" {...bind('raise')} />
          <F.Num label="左右的位置" min={-8} max={8} step={0.05} unit="m" {...metre('x', 'w')} />
          <F.Num label="前後的位置" min={-8} max={8} step={0.05} unit="m" {...metre('z', 'd')} />
          {p.picture && (
            <Field label="自己的圖" hint="立牌放去背的立繪；畫、黑板、地毯會照原本的比例放進框裡。">
              <DocImage
                cutout
                library="photo"
                assets={assets}
                value={t.image}
                maxSide={1024}
                onChange={(image) =>
                  tool.edit((d) => {
                    const x = d.items[i];
                    if (x) x.image = image;
                  })
                }
              />
            </Field>
          )}
        </Section>
      )}
      <Section title={`放好的東西（${items.length}）`} fixed>
        <PickList<Item>
          aria-label="放好的東西"
          items={items}
          selectedId={t?.id ?? null}
          onSelect={onPick}
          onItems={(fn) => tool.edit((d) => fn(d.items))}
          create={() => make(next)}
          name={(v) => pieceOf(v.kind).name}
          max={MAX_ITEMS}
          addLabel={`放「${pieceOf(next).name}」`}
          removeLabel="拿掉選取的"
          empty="還沒有東西。"
        />
        {lamps > MAX_LAMPS && (
          <p className="m-0 text-xs text-muted">
            有 {lamps} 盞燈，最亮的 {MAX_LAMPS} 盞會照亮房間，其他的只有光暈。
          </p>
        )}
      </Section>
    </div>
  );
}

/* ---------- 光線 ---------- */

function LightTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時間" fixed>
        <F.Seg label="什麼時候" {...F.on('time')} options={opts(TIMES, TIME_LABEL)} />
        <F.Slide label="光從哪裡來" min={0} max={360} step={5} unit="°" {...F.on('sun')} />
        <F.Slide
          label="窗戶照進來的光"
          hint="要先在牆上放窗戶。"
          min={0}
          max={100}
          unit="%"
          {...F.on('rays')}
        />
      </Section>
      <Section title="燈" fixed>
        <F.Slide label="燈和火的亮度" min={0} max={200} unit="%" {...F.on('lamps')} />
        <F.Slide label="光暈" min={0} max={100} unit="%" {...F.on('halo')} />
      </Section>
      <Section title="背景" fixed>
        <F.Switch label="有底色" hint="關掉就是透明的。" {...F.on('backdrop')} />
        <F.Color label="顏色" hint="晚上會自己變暗。" {...F.on('sky')} />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __room?: unknown;
  }
}

export function App() {
  const tab = useView((s) => s.data.tab);
  const [picked, setPicked] = useState<string | null>(null);
  useAssetCleanup(tool, assets, assetIds);
  useEffect(() => {
    window.__room = {
      doc: tool.now,
      edit: tool.edit,
      replace: tool.replace,
      stage: getStage,
      samples: SAMPLES,
      sampleDoc,
      initialDoc,
      groups: PIECE_GROUPS,
      pieceOf,
    };
    return () => {
      window.__room = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'room', label: '房間', content: <RoomTab /> },
            { value: 'walls', label: '牆和地板', content: <WallsTab /> },
            {
              value: 'things',
              label: '東西',
              content: <ThingsTab picked={picked} onPick={setPicked} />,
            },
            { value: 'light', label: '光線', content: <LightTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview picked={picked} onPick={setPicked} />}
    />
  );
}
