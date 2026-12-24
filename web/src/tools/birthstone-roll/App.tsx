/** 誕生石登場：寶石滾進畫面、浮起來慢慢轉，光穿過切面落在紙上。規格：docs/refactor/specs/birthstone-roll.md */
import { Dices, Download, LayoutGrid, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { downloadBlob } from '@/core/files';
import { Button, Chips, Field, Section, Tabs, TemplateGallery, type TemplateItem } from '@/ui';
import { DirectionPad } from '@/ui/DirectionPad';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { FontPicker } from '@/ui/FontPicker';
import { ImageChoice } from '@/ui/ImageChoice';
import { PickList, pickedIndex } from '@/ui/PickList';
import { CUTS, cutOf } from './cuts';
import { ExportArea } from './ExportArea';
import { baseName, paperBlob } from './exporting';
import { LIGHTS } from './lights';
import {
  arrange,
  assets,
  type GemDoc,
  gemFrom,
  imageIds,
  MAX_GEMS,
  newSeed,
  PLACES,
  type Place,
  type RollDoc,
  SPINS,
  type SpinId,
  setEntry,
  setLight,
  setStone,
  tool,
} from './model';
import { Preview } from './Preview';
import { PAPERS, paperOf } from './papers';
import { ENTRIES, entryOf } from './roll';
import {
  docFrom,
  inkFor,
  monthDoc,
  monthWords,
  SAMPLE_TAGS,
  SAMPLES,
  type Sample,
} from './samples';
import { posesAt, shotAt } from './scene';
import {
  getStudio,
  lease,
  patchView,
  release,
  replay,
  type TabId,
  useView,
  viewNow,
} from './session';
import { MIXES, MONTH_STONES, PATTERNS, STONES, type StoneLook, stoneOf } from './stones';
import { MIX_LABEL, PATTERN_LABEL, PLACE_LABEL, S, SPIN_LABEL, STAR_LABEL } from './strings';
import { type ThumbKind, thumbUrl } from './thumbs';

const F = createDocFields(tool);
const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} 月`,
}));
const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)] as T;

/* ---------- 選到哪一顆 ---------- */

const gemOf = (d: RollDoc): GemDoc => d.gems[pickedIndex(d.gems, viewNow().gem)] as GemDoc;
function usePicked(): GemDoc {
  const id = useView((s) => s.data.gem);
  const gems = tool.use((d) => d.gems);
  return gems[pickedIndex(gems, id)] as GemDoc;
}
/** 改選到的那一顆 */
const change = (fn: (g: GemDoc, d: RollDoc) => void) => tool.edit((d) => fn(gemOf(d), d));
const of = <V,>(get: (g: GemDoc) => V, set: (g: GemDoc, v: V) => void) => ({
  get: (d: RollDoc) => get(gemOf(d)),
  set: (d: RollDoc, v: V) => set(gemOf(d), v),
});
const on = <K extends keyof GemDoc>(k: K) =>
  of(
    (g) => g[k],
    (g, v: GemDoc[K]) => {
      g[k] = v;
    },
  );
const look = <K extends keyof StoneLook>(k: K) =>
  of(
    (g) => g.look[k],
    (g, v: StoneLook[K]) => {
      g.look[k] = v;
    },
  );
const bind = <A extends 'paper' | 'light' | 'look' | 'text', K extends keyof RollDoc[A]>(
  a: A,
  k: K,
) => ({
  get: (d: RollDoc) => d[a][k],
  set: (d: RollDoc, v: RollDoc[A][K]) => {
    d[a] = { ...d[a], [k]: v };
  },
});
/** 全部重新排開 */
const line = (d: RollDoc) => {
  arrange(d.gems.length, d.aspect).forEach((p, i) => {
    const g = d.gems[i];
    if (g) Object.assign(g, p);
  });
};

function GemList() {
  const gems = tool.use((d) => d.gems);
  const g = usePicked();
  return (
    <PickList<GemDoc>
      aria-label="畫面上的寶石"
      items={gems}
      selectedId={g.id}
      onSelect={(id) => patchView({ gem: id })}
      onItems={(fn) =>
        tool.edit((d) => {
          const n = d.gems.length;
          fn(d.gems);
          if (d.gems.length !== n) line(d);
        })
      }
      create={() => {
        /* 接著上一顆的下個月 */
        const at = MONTH_STONES.indexOf(g.stone as (typeof MONTH_STONES)[number]);
        return gemFrom({
          id: `g${Date.now().toString(36)}`,
          stone: MONTH_STONES[(at + 1) % 12] as string,
          entry: any(ENTRIES).id,
          from: Math.floor(Math.random() * 360) - 180,
          turn: Math.floor(Math.random() * 180),
          delay: Math.min(1.5, gems.length * 0.2),
          seed: newSeed(),
        });
      }}
      name={(v) => v.name || stoneOf(v.stone).name}
      meta={(v) => cutOf(v.cut).name}
      max={MAX_GEMS}
      min={1}
      addLabel="加一顆"
      removeLabel="拿掉選取的"
      data-testid="gem-list"
    />
  );
}

/** 很多縮圖：先選種類，再選一個 */
function Shelf<G extends string>({
  label,
  kind,
  groups,
  items,
  value,
  onPick,
  start,
}: {
  label: string;
  kind: ThumbKind;
  groups: readonly G[];
  items: readonly { id: string; name: string; group: G }[];
  value: string;
  onPick: (id: string) => void;
  /** 一開始打開哪一類 */
  start: G;
}) {
  const [group, setGroup] = useState<G>(start);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Chips
        aria-label={`${label}的種類`}
        items={groups.map((g) => ({ value: g, label: g }))}
        value={group}
        onPick={(g) => setGroup(g as G)}
      />
      <ImageChoice
        label={label}
        value={value}
        options={items
          .filter((v) => v.group === group)
          .map((v) => ({ value: v.id, label: v.name, image: thumbUrl(kind, v.id) }))}
        onChange={onPick}
      />
    </div>
  );
}
const groupsOf = <G extends string>(list: readonly { group: G }[]) => [
  ...new Set(list.map((v) => v.group)),
];

/* ---------- 範本 ---------- */

const SAMPLE_ITEMS: TemplateItem<Sample>[] = SAMPLES.map((v) => ({
  id: v.id,
  name: v.name,
  description: v.description,
  tags: [v.tag],
  thumbnail: thumbUrl('sample', v.id),
  data: v,
}));
const apply = (d: RollDoc) => {
  tool.edit((v) => Object.assign(v, d));
  patchView({ gem: d.gems[0]?.id ?? '' });
  replay();
};
/** 隨便配一個：寶石、切工、登場、紙、光 */
function shuffle() {
  const s = any(STONES);
  const paper = any(PAPERS.filter((p) => p.id !== 'own')).id;
  const month = s.months[0];
  const words = month ? monthWords(month, s.id) : { main: s.name, sub: s.en.toUpperCase() };
  apply({
    ...docFrom({
      title: s.name,
      gems: [
        {
          stone: s.id,
          cut: Math.random() < 0.6 ? s.cut : any(CUTS).id,
          entry: any(ENTRIES).id,
          from: Math.floor(Math.random() * 360) - 180,
          turn: Math.floor(Math.random() * 180),
          seed: newSeed(),
          y: 7,
        },
      ],
      paper,
      light: any(LIGHTS).id,
      ...words,
      spin: any(SPINS.filter((v) => v !== 'still')),
      paperLook: { seed: newSeed() },
    }),
    aspect: tool.now().aspect,
  });
}
function SamplesTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <TemplateGallery
        aria-label="範本"
        templates={SAMPLE_ITEMS}
        confirm={false}
        tagOrder={[...SAMPLE_TAGS]}
        onApply={(t) => apply(t.data.data())}
      />
      <div>
        <Button icon={<Dices />} onClick={shuffle}>
          隨機配一個
        </Button>
      </div>
    </div>
  );
}

/* ---------- 寶石 ---------- */

/** 把這一種寶石換上去；字原本就是寶石名字時跟著換 */
const wear = (id: string, month?: number) =>
  change((g, d) => {
    const old = stoneOf(g.stone);
    const s = stoneOf(id);
    const auto = d.gems.length === 1 && d.text.main.includes(old.name);
    setStone(g, id);
    if (!auto) return;
    const m = month ?? (s.months[0] || 0);
    const words = m ? monthWords(m, id) : { main: s.name, sub: s.en.toUpperCase() };
    d.text = { ...d.text, ...words };
  });
function StonePicker() {
  const g = usePicked();
  const now = stoneOf(g.stone);
  /* 月份：'0' 是其他的石頭 */
  const [month, setMonth] = useState(String(now.months[0] ?? 0));
  const list = STONES.filter((s) => (month === '0' ? !s.months.length : s.months.includes(+month)));
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Chips
        aria-label="幾月的誕生石"
        items={[...MONTHS, { value: '0', label: '其他與幻想' }]}
        value={month}
        onPick={(v) => {
          setMonth(v);
          const m = +v;
          if (m && !stoneOf(gemOf(tool.now()).stone).months.includes(m))
            wear(MONTH_STONES[m - 1] as string, m);
        }}
      />
      <ImageChoice
        label="寶石"
        value={g.stone}
        options={list.map((s) => ({ value: s.id, label: s.name, image: thumbUrl('stone', s.id) }))}
        onChange={(id) => wear(id, +month || undefined)}
      />
    </div>
  );
}
function GemTab() {
  const g = usePicked();
  const many = tool.use((d) => d.gems.length > 1);
  const l = g.look;
  const rock = l.solid > 0;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <GemList />
      {many && (
        <div>
          <Button size="sm" icon={<LayoutGrid />} onClick={() => tool.edit(line)}>
            全部排整齊
          </Button>
        </div>
      )}
      <Section title="哪一種寶石" fixed>
        <StonePicker key={g.id} />
      </Section>
      <Section title="切工" fixed>
        <Shelf
          key={`${g.id}:${cutOf(g.cut).group}`}
          label="切工"
          kind="cut"
          groups={groupsOf(CUTS)}
          items={CUTS}
          value={g.cut}
          start={cutOf(g.cut).group}
          onPick={(id) =>
            change((v) => {
              v.cut = id;
            })
          }
        />
        <F.Text label="名稱" maxLength={20} {...on('name')} />
        <F.Slide label="大小" min={20} max={180} step={1} unit="%" {...on('size')} />
        <F.Slide label="擺的角度" min={-180} max={180} step={2} unit="°" {...on('turn')} />
        <F.Slide label="左右" min={-50} max={50} step={0.5} unit="%" {...on('x')} />
        <F.Slide label="上下" min={-50} max={50} step={0.5} unit="%" {...on('y')} />
      </Section>
      <Section title="顏色與光澤" persistKey="birthstone-roll:look">
        <F.Color label="顏色" {...look('color')} />
        <F.Seg
          label="第二個顏色"
          columns={2}
          options={MIXES.map((value) => ({ value, label: MIX_LABEL[value] }))}
          {...look('mix')}
        />
        {(l.mix !== 'one' || rock) && (
          <F.Color label={rock ? '紋路的顏色' : '另一個顏色'} {...look('color2')} />
        )}
        {!rock && (
          <>
            <F.Slide label="顏色多深" min={0} max={200} unit="%" {...look('depth')} />
            <F.Slide
              label="折射多強"
              hint="玻璃約 1.5，鑽石 2.4。越高裡面越閃。"
              min={1.3}
              max={2.5}
              step={0.01}
              {...look('bend')}
            />
            <F.Slide label="拆出彩虹" min={0} max={100} unit="%" {...look('fire')} />
            <F.Slide label="裡面浮著的光" min={0} max={100} unit="%" {...look('glow')} />
            {l.glow > 0 && <F.Color label="那團光的顏色" {...look('glowColor')} />}
          </>
        )}
        <F.Slide label="霧霧的" min={0} max={100} unit="%" {...look('milk')} />
        <F.Slide
          label="不透明"
          hint="100% 就是石頭或珠子，光不會穿過去。"
          min={0}
          max={100}
          unit="%"
          {...look('solid')}
        />
        {rock && (
          <>
            <F.Seg
              label="石頭的紋路"
              options={PATTERNS.map((value) => ({ value, label: PATTERN_LABEL[value] }))}
              {...look('pattern')}
            />
            <F.Slide label="紋路多明顯" min={0} max={100} unit="%" {...look('vein')} />
          </>
        )}
        <F.Seg
          label="星光"
          options={(['none', 'eye', 'six'] as const).map((value) => ({
            value,
            label: STAR_LABEL[value],
          }))}
          {...look('star')}
        />
        <F.Slide label="蛋白石彩斑" min={0} max={100} unit="%" {...look('opal')} />
        <F.Slide label="表面虹彩" min={0} max={100} unit="%" {...look('film')} />
        <F.Slide label="裡面的金粉" min={0} max={100} unit="%" {...look('dust')} />
        <div>
          <Button
            size="sm"
            onClick={() =>
              change((v) => {
                v.look = { ...stoneOf(v.stone).look };
              })
            }
          >
            改回原本的樣子
          </Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 登場 ---------- */

const ENTRY_ITEMS = ENTRIES.map((e) => ({
  value: e.id,
  label: e.name,
  image: thumbUrl('entry', e.id),
}));
/** 從哪裡進來：點離中心的方向就是畫面外的方向 */
function FromPad() {
  const g = usePicked();
  const a = (g.from * Math.PI) / 180;
  return (
    <DirectionPad
      size={96}
      value={{ x: Math.cos(a) * 0.9, y: -Math.sin(a) * 0.9 }}
      valueText={() => `${Math.round(g.from)} 度`}
      onChange={tool.gesture.live((v: { x: number; y: number }) =>
        change((x) => {
          if (Math.hypot(v.x, v.y) > 0.05)
            x.from = Math.round((Math.atan2(-v.y, v.x) * 180) / Math.PI);
        }),
      )}
      onCommit={() => {
        tool.gesture.commit();
        replay();
      }}
    />
  );
}
function EntryTab() {
  const g = usePicked();
  const many = tool.use((d) => d.gems.length > 1);
  const spin = tool.use((d) => d.spin);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {many && <GemList />}
      <Section title="怎麼進來" description={entryOf(g.entry).hint} fixed>
        <ImageChoice
          label="登場方式"
          value={g.entry}
          options={ENTRY_ITEMS}
          onChange={(id) => {
            change((v, d) => setEntry(d, v, id));
            replay();
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<RefreshCw />}
            onClick={() => {
              change((v) => {
                v.seed = newSeed();
              });
              replay();
            }}
          >
            換一次滾法
          </Button>
          {many && (
            <Button
              onClick={() => {
                tool.edit((d) => {
                  for (const v of d.gems) {
                    v.entry = g.entry;
                    v.seed = newSeed();
                  }
                });
                replay();
              }}
            >
              每一顆都用這種
            </Button>
          )}
        </div>
        <Field label="從哪裡進來" hint="點在哪一邊，就從哪一邊的畫面外進來。">
          <FromPad />
        </Field>
        <F.Slide label="登場幾秒" min={1.5} max={8} step={0.1} unit="秒" {...F.on('enter')} />
        {many && (
          <F.Slide label="這一顆晚幾秒" min={0} max={4} step={0.1} unit="秒" {...on('delay')} />
        )}
      </Section>
      <Section title="停好之後" fixed>
        <F.Pick<SpinId>
          label="怎麼轉"
          testId="spin"
          options={SPINS.map((value) => ({ value, label: SPIN_LABEL[value] }))}
          {...F.on('spin')}
        />
        <F.Slide
          label={spin === 'still' ? '停幾秒' : '轉一圈幾秒'}
          min={3}
          max={20}
          step={0.5}
          unit="秒"
          {...F.on('after')}
        />
        <F.Slide
          label="浮多高"
          hint="越高，影子和光斑離得越遠、也越柔。"
          min={0}
          max={100}
          unit="%"
          {...F.on('lift')}
        />
      </Section>
      <Section title="鏡頭" fixed>
        <F.Slide
          label="斜斜地看"
          hint="0 是從正上方看。"
          min={0}
          max={50}
          unit="°"
          {...F.on('tilt')}
        />
        <F.Slide label="拉近" min={50} max={180} step={5} unit="%" {...F.on('zoom')} />
      </Section>
    </div>
  );
}

/* ---------- 紙 ---------- */

function PaperTab() {
  const paper = tool.use((d) => d.paper);
  const own = paper.kind === 'own';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="底下的紙" fixed>
        <Shelf
          key={paperOf(paper.kind).group}
          label="紙"
          kind="paper"
          groups={groupsOf(PAPERS)}
          items={PAPERS}
          value={paper.kind}
          start={paperOf(paper.kind).group}
          onPick={(id) =>
            tool.edit((d) => {
              const [old, next] = [d.paper.kind, paperOf(id)];
              /* 字的顏色沒改過就跟著紙換 */
              if (d.text.color === inkFor(old)) d.text = { ...d.text, color: inkFor(id) };
              d.paper = { ...d.paper, kind: id, color: next.color, ink: next.ink };
            })
          }
        />
        {own && (
          <Field label="自己的圖" hint="照片、插圖、角色卡都可以；會鋪滿整張紙。">
            <DocImage
              library="photo"
              assets={assets}
              value={paper.image}
              maxSide={2400}
              onChange={(image) =>
                tool.edit((d) => {
                  d.paper = { ...d.paper, image };
                })
              }
            />
          </Field>
        )}
        <F.Color label="紙的顏色" {...bind('paper', 'color')} />
        {!own && <F.Color label="圖案的顏色" {...bind('paper', 'ink')} />}
        <F.Slide
          label={own ? '圖多清楚' : '圖案多濃'}
          min={0}
          max={100}
          unit="%"
          {...bind('paper', 'strength')}
        />
        <F.Slide label="紙的紋理" min={0} max={100} unit="%" {...bind('paper', 'grain')} />
        <div className="flex flex-wrap gap-2">
          {!own && (
            <Button
              icon={<RefreshCw />}
              onClick={() =>
                tool.edit((d) => {
                  d.paper = { ...d.paper, seed: newSeed() };
                })
              }
            >
              圖案重新排
            </Button>
          )}
          <Button
            icon={<Download />}
            onClick={() => {
              const d = tool.now();
              void paperBlob(d).then((b) => downloadBlob(b, `${baseName(d)}-紙.png`));
            }}
          >
            只存這張紙
          </Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 光 ---------- */

const LIGHT_ITEMS = LIGHTS.map((l) => ({
  value: l.id,
  label: l.name,
  image: thumbUrl('light', l.id),
}));
/** 光從哪裡來：離中間越遠越低 */
function LightPad() {
  const { from, alt } = tool.use((d) => d.light);
  const a = (from * Math.PI) / 180;
  const r = (90 - alt) / 75;
  return (
    <DirectionPad
      size={96}
      value={{ x: Math.cos(a) * r, y: -Math.sin(a) * r }}
      valueText={() => `方向 ${Math.round(from)} 度、高度 ${Math.round(alt)} 度`}
      onChange={tool.gesture.live((v: { x: number; y: number }) =>
        tool.edit((d) => {
          const far = Math.hypot(v.x, v.y);
          d.light = {
            ...d.light,
            from: far > 0.03 ? Math.round((Math.atan2(-v.y, v.x) * 180) / Math.PI) : d.light.from,
            alt: Math.round(Math.max(15, Math.min(88, 90 - far * 75))),
          };
        }),
      )}
      onCommit={tool.gesture.commit}
    />
  );
}
function LightTab() {
  const kind = tool.use((d) => d.light.kind);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="光" fixed>
        <ImageChoice
          label="哪一種光"
          value={kind}
          options={LIGHT_ITEMS}
          onChange={(id) => tool.edit((d) => setLight(d, id))}
        />
        <Field label="從哪裡照過來" hint="中間是正上方，越靠外圍光越低、影子越長。">
          <LightPad />
        </Field>
        <F.Slide
          label="光的強弱"
          min={20}
          max={250}
          step={5}
          unit="%"
          {...bind('light', 'power')}
        />
        <F.Slide
          label="光源大小"
          hint="越大，影子的邊緣越柔、光斑越糊。"
          min={0}
          max={100}
          unit="%"
          {...bind('light', 'size')}
        />
        <F.Color label="光的顏色" {...bind('light', 'color')} />
        <F.Slide
          label="紙上的光斑"
          hint="光穿過寶石落在紙上的亮點。"
          min={0}
          max={250}
          step={5}
          unit="%"
          {...bind('light', 'caustic')}
        />
        <F.Slide label="影子多深" min={0} max={100} unit="%" {...bind('light', 'shadow')} />
      </Section>
      <Section title="整體的樣子" fixed>
        <F.Slide label="閃光的光芒" min={0} max={100} unit="%" {...bind('look', 'sparkle')} />
        <F.Slide label="亮處暈開" min={0} max={100} unit="%" {...bind('look', 'bloom')} />
        <F.Slide label="對比" min={0} max={100} unit="%" {...bind('look', 'contrast')} />
        <F.Slide label="鮮豔" min={0} max={200} unit="%" {...bind('look', 'vivid')} />
        <F.Slide label="四角變暗" min={0} max={100} unit="%" {...bind('look', 'vignette')} />
      </Section>
    </div>
  );
}

/* ---------- 文字 ---------- */

function TextTab() {
  const text = tool.use((d) => d.text);
  const stone = tool.use((d) => d.gems[0]?.stone ?? 'garnet');
  const months = stoneOf(stone).months;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="紙上的字" description="寶石停好的時候慢慢浮出來。" fixed>
        <F.Switch label="放字" {...bind('text', 'on')} />
        {text.on && (
          <>
            <F.Text label="大字" maxLength={24} testId="text-main" {...bind('text', 'main')} />
            <F.Text label="小字" maxLength={48} {...bind('text', 'sub')} />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    const s = stoneOf(stone);
                    d.text = { ...d.text, main: s.name, sub: s.en.toUpperCase() };
                  })
                }
              >
                填寶石的名字
              </Button>
              {months.map((m) => (
                <Button
                  key={m}
                  size="sm"
                  onClick={() =>
                    tool.edit((d) => {
                      d.text = { ...d.text, ...monthWords(m, stone) };
                    })
                  }
                >
                  填 {m} 月誕生石
                </Button>
              ))}
            </div>
            <F.Pick<Place>
              label="放在哪裡"
              testId="text-place"
              options={PLACES.map((value) => ({ value, label: PLACE_LABEL[value] }))}
              {...bind('text', 'place')}
            />
            <Field label="字型">
              <FontPicker
                value={text.font}
                previewText={`${text.main}${text.sub}` || undefined}
                onChange={(font) =>
                  tool.edit((d) => {
                    d.text = { ...d.text, font };
                  })
                }
              />
            </Field>
            <F.Color label="字的顏色" {...bind('text', 'color')} />
            <F.Slide
              label="字的大小"
              min={40}
              max={200}
              step={5}
              unit="%"
              {...bind('text', 'size')}
            />
            <F.Switch label="兩行之間畫一條線" {...bind('text', 'line')} />
          </>
        )}
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試與拍縮圖用 */
    __roll?: unknown;
  }
}
const files = docAssets(tool, assets, imageIds);
export function App() {
  const tab = useView((s) => s.data.tab);
  useAssetCleanup(tool, assets, imageIds);
  useEffect(() => {
    window.__roll = {
      now: tool.now,
      edit: tool.edit,
      studio: getStudio,
      view: viewNow,
      patchView,
      lease,
      release,
      gemFrom,
      docFrom,
      monthDoc,
      posesAt,
      shotAt,
      lists: { SAMPLES, STONES, CUTS, ENTRIES, PAPERS, LIGHTS },
    };
    return () => {
      window.__roll = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      getFiles={files.getFiles}
      beforeLoad={files.beforeLoad}
      shortcuts={[{ keys: 'r', label: '從頭播放', group: '預覽', handler: replay }]}
      onReset={() => {
        const { tab: here } = viewNow();
        useView.getState().reset();
        patchView({ tab: here });
        replay();
      }}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'samples', label: '範本', content: <SamplesTab /> },
            { value: 'gem', label: '寶石', content: <GemTab /> },
            { value: 'entry', label: '登場', content: <EntryTab /> },
            { value: 'paper', label: '紙', content: <PaperTab /> },
            { value: 'light', label: '光', content: <LightTab /> },
            { value: 'text', label: '文字', content: <TextTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
