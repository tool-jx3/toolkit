/** 服裝紙型產生器：量身尺寸 → 選每個部位的樣子 → 實際大小的紙型。規格：docs/refactor/specs/sewing-pattern.md */
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { FABRIC_IDS } from '@/core/cloth';
import {
  Button,
  ExportPanel,
  type ExportSettings,
  FieldRow,
  Notice,
  Section,
  Segmented,
  Tabs,
  useMediaQuery,
  useToast,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ImageChoice } from '@/ui/ImageChoice';
import {
  CAPE_NECKS,
  CHESTS,
  CHOICE_KEYS,
  COLLARS,
  CUFFS,
  choose,
  type Design,
  FITS,
  FULLNESS,
  KINDS,
  type Kind,
  LEGS,
  NECKS,
  type NumberKey,
  OPENS,
  RANGES,
  SKIRTS,
  SLEEVES,
  WAISTS,
} from './design';
import { exportPattern, exportPicture, tileCount, viewSize } from './exporting';
import { draftOfDoc, measuresOf, PAPERS, PRINTS, type SewDoc, tool, usualAllow } from './model';
import { Info, Preview, WIDE } from './Preview';
import type { PartId } from './pattern';
import { applySample, SAMPLES } from './samples';
import { getStage, patchView, type TabId, useView, viewNow } from './session';
import { cm } from './sheet';
import {
  DEFAULT_SIZE,
  isToy,
  MEASURES,
  type MeasureId,
  type Measures,
  rangeOf,
  SIZES,
  sizeOf,
  WHOS,
} from './sizes';
import * as L from './strings';
import { thumbUrl } from './thumbs';

const { S } = L;
const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const Col = ({ children }: { children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-4">{children}</div>
);

/* ---------- 開始 ---------- */
const StartTab = () => (
  <Col>
    <Section title="範本" persistKey="sewing-pattern:samples">
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2 p-0">
        {SAMPLES.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              data-testid={`sew-sample-${s.id}`}
              onClick={() => tool.edit((d) => applySample(d, s))}
              className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent"
            >
              <img
                src={thumbUrl('sample', s.id)}
                alt=""
                width={132}
                height={176}
                loading="lazy"
                className="block h-auto w-full rounded-sm"
              />
              <span className="text-xs text-fg">{s.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
    <F.Text label="名字" hint="印在紙型上，也當檔名。" maxLength={40} {...F.on('name')} />
    <Notice tone="info">{S.trial}</Notice>
  </Col>
);

/* ---------- 身體 ---------- */
/** 每一種衣服用得到的尺寸；其他的收在下面 */
const NEEDED: Record<Kind, readonly MeasureId[]> = {
  top: ['bust', 'waist', 'hip', 'shoulder', 'neck', 'back', 'armDepth', 'arm', 'upper', 'wrist'],
  skirt: ['waist', 'hip', 'leg', 'hipDrop'],
  pants: ['waist', 'hip', 'leg', 'rise', 'hipDrop'],
  cape: ['neck', 'shoulder', 'back', 'leg', 'head'],
};
function MeasureFields({ list }: { list: readonly MeasureId[] }) {
  const who = tool.use((d) => d.who);
  const size = tool.use((d) => d.size);
  return (
    <FieldRow>
      {list.map((k) => {
        const [min, max] = rangeOf(who, size, k);
        return (
          <F.Num
            key={k}
            label={L.MEASURE_NAMES[k]}
            hint={L.MEASURE_HINTS[k]}
            min={min}
            max={max}
            step={isToy(who) ? 0.1 : 0.5}
            unit="公分"
            get={(d) => measuresOf(d)[k]}
            set={(d, v) => {
              if (v === sizeOf(d.who, d.size).m[k]) delete d.own[k];
              else d.own[k] = v;
            }}
          />
        );
      })}
    </FieldRow>
  );
}
function BodyTab() {
  const who = tool.use((d) => d.who);
  const kind = tool.use((d) => d.d.kind);
  const own = tool.use((d) => Object.keys(d.own).length);
  const need = NEEDED[kind];
  const rest = MEASURES.filter((k) => !need.includes(k));
  return (
    <Col>
      <Section title="做給誰" persistKey="sewing-pattern:who">
        <F.Seg
          label="身體"
          get={(d) => d.who}
          set={(d, v) => {
            if (isToy(v) !== isToy(d.who)) d.allow = usualAllow(v);
            d.who = v;
            d.size = DEFAULT_SIZE[v];
            d.own = {};
          }}
          options={opts(WHOS, L.WHO_NAMES)}
        />
        <F.Pick
          label="尺寸"
          hint="一般的參考值，不是任何牌子的尺寸表。"
          testId="sew-size"
          get={(d) => d.size}
          set={(d, v) => {
            d.size = v;
            d.own = {};
          }}
          options={SIZES[who].map((s) => ({ value: s.id, label: s.name }))}
        />
      </Section>
      <Section
        title="自己量的尺寸"
        description="貼身量一圈，不用另外加鬆份。"
        persistKey="sewing-pattern:measures"
      >
        <MeasureFields list={need} />
        {own ? (
          <Button
            onClick={() =>
              tool.edit((d) => {
                d.own = {};
              })
            }
          >
            改回參考值
          </Button>
        ) : null}
      </Section>
      <Section
        title="其他尺寸"
        description="這件衣服的紙型用不太到，立體預覽會用。"
        persistKey="sewing-pattern:others"
        defaultOpen={false}
      >
        <MeasureFields list={rest} />
      </Section>
    </Col>
  );
}

/* ---------- 款式 ---------- */
const PARTS_OF: Record<Kind, readonly PartId[]> = {
  top: ['collar', 'open', 'chest', 'body', 'sleeve', 'cuff', 'skirt'],
  skirt: ['skirt', 'waist'],
  pants: ['pants', 'waist'],
  cape: ['cape', 'collar'],
};
const CHOICE_NAMES = {
  neck: L.NECK_NAMES,
  collar: L.COLLAR_NAMES,
  open: L.OPEN_NAMES,
  chest: L.CHEST_NAMES,
  fit: L.FIT_NAMES,
  skirt: L.SKIRT_NAMES,
  sleeve: L.SLEEVE_NAMES,
  cuff: L.CUFF_NAMES,
} as const;
/** 換一樣；別的地方跟著換了就說一聲 */
function useChoose() {
  const toast = useToast();
  return <K extends keyof Design>(k: K, v: Design[K]) => {
    const old = tool.now().d;
    const next = choose(old, k, v);
    tool.edit((d) => {
      d.d = next;
    });
    if (k === 'kind') return;
    const also = CHOICE_KEYS.filter((q) => q !== k && next[q] !== old[q]).map(
      (q) => (CHOICE_NAMES[q] as Record<string, string>)[next[q]],
    );
    if (also.length) toast({ title: `配合這個樣子，也換成：${also.join('、')}`, tone: 'info' });
  };
}
function Choice<K extends (typeof CHOICE_KEYS)[number] | 'waist' | 'legs' | 'capeNeck'>({
  k,
  label,
  list,
  names,
}: {
  k: K;
  label: string;
  list: readonly (Design[K] & string)[];
  names: Record<string, string>;
}) {
  const value = tool.use((d) => d.d[k]) as Design[K] & string;
  const pick = useChoose();
  return (
    <ImageChoice
      label={label}
      value={value}
      options={list.map((v) => ({ value: v, label: names[v] as string, image: thumbUrl(k, v) }))}
      onChange={(v) => pick(k, v)}
    />
  );
}
function Size({
  k,
  label,
  hint,
  unit = '%',
  range,
}: {
  k: NumberKey;
  label?: string;
  hint?: string;
  unit?: string;
  range?: readonly [number, number, number];
}) {
  const [min, max, step] = RANGES[k];
  return (
    <F.Slide
      label={label ?? L.NUMBER_NAMES[k]}
      hint={hint}
      min={range?.[0] ?? min}
      max={range?.[1] ?? max}
      step={step}
      unit={unit}
      get={(d) => d.d[k]}
      set={(d, v) => {
        d.d[k] = v;
      }}
    />
  );
}
/** 38 公分縮成 20 公分 */
function Gather({ part }: { part: PartId }) {
  const d = tool.use((v) => v);
  const list = draftOfDoc(d).gathered.filter((g) => g.part === part);
  if (!list.length) return null;
  return (
    <ul
      className="m-0 flex list-none flex-col gap-1.5 rounded-md bg-surface-2 p-3"
      data-testid="sew-gather"
    >
      {list.map((g, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 蛋糕裙有好幾層都叫「下一層」，順序就是身分
        <li key={i} className="text-sm text-fg">
          {L.GATHER_NAMES[g.id]}：{cm(g.from)} 公分{g.pleat ? '摺' : '縮'}成{' '}
          <strong>{cm(g.to)} 公分</strong>
          <span className="text-muted">（布是 {(g.from / g.to).toFixed(1)} 倍）</span>
        </li>
      ))}
    </ul>
  );
}
const about = (v: number, what: string) => `約 ${cm(Math.abs(v))} 公分，${what}`;
function PartFields({ part, d, m }: { part: PartId; d: Design; m: Measures }) {
  const pct = (k: NumberKey, of: number) => (d[k] / 100) * of;
  if (d.kind === 'cape') {
    if (part === 'collar')
      return <Choice k="capeNeck" label="脖子的地方" list={CAPE_NECKS} names={L.CAPE_NECK_NAMES} />;
    return (
      <>
        <Size k="capeLong" hint={about(pct('capeLong', m.back + m.leg), '從脖子往下')} />
        <Size k="capeFull" hint="100% 是整個圓，越小越貼身。" />
      </>
    );
  }
  switch (part) {
    case 'collar':
      return (
        <>
          <Choice k="collar" label="領子" list={COLLARS} names={L.COLLAR_NAMES} />
          {d.collar === 'none' ? null : <Size k="collarSize" />}
          <h3 className="m-0 text-sm font-bold">領口</h3>
          <Choice k="neck" label="領口" list={NECKS} names={L.NECK_NAMES} />
          {d.collar === 'shirt' || d.collar === 'stand' ? (
            <p className="m-0 text-xs text-muted">這種領子要貼著脖子，領口不能再開大。</p>
          ) : (
            <>
              <Size k="neckWide" />
              <Size k="neckDeep" />
            </>
          )}
        </>
      );
    case 'open':
      return <Choice k="open" label="怎麼穿脫" list={OPENS} names={L.OPEN_NAMES} />;
    case 'chest':
      return (
        <>
          <Choice k="chest" label="胸口" list={CHESTS} names={L.CHEST_NAMES} />
          {d.chest === 'plain' ? null : <Size k="chestFull" hint="布是縮好以後的幾倍。" />}
        </>
      );
    case 'body':
      return (
        <>
          <Choice k="fit" label="寬鬆" list={FITS} names={L.FIT_NAMES} />
          <Size k="ease" hint={about(pct('ease', m.bust), '比胸圍多出來的')} />
          {d.skirt === 'none' ? (
            <>
              <Size
                k="long"
                hint={
                  d.long < 0
                    ? about(pct('long', m.leg), '在腰的上面')
                    : about(pct('long', m.leg), '從腰往下')
                }
              />
              <Size k="flare" />
            </>
          ) : (
            <p className="m-0 text-xs text-muted">接了裙子，衣身做到腰；長度在「裙子」調。</p>
          )}
        </>
      );
    case 'sleeve':
      return (
        <>
          <Choice k="sleeve" label="袖子" list={SLEEVES} names={L.SLEEVE_NAMES} />
          {d.sleeve === 'none' ? null : (
            <Size k="sleeveLong" hint={about(pct('sleeveLong', m.arm), '從肩點往下')} />
          )}
          {d.sleeve === 'puff' || d.sleeve === 'lantern' ? (
            <Size k="capFull" hint="布是縮好以後的幾倍。" />
          ) : null}
        </>
      );
    case 'cuff':
      return d.sleeve === 'none' ? (
        <p className="m-0 text-sm text-muted">現在是無袖，袖襱用斜布條包邊。先到「袖子」選一種。</p>
      ) : (
        <>
          <Choice k="cuff" label="袖口" list={CUFFS} names={L.CUFF_NAMES} />
          {['puff', 'bishop', 'lantern'].includes(d.sleeve) && d.cuff !== 'hem' ? (
            <Size k="cuffFull" hint="布是縮好以後的幾倍。" />
          ) : null}
        </>
      );
    case 'skirt': {
      const kind = d.skirt === 'none' ? null : d.skirt;
      return (
        <>
          <Choice
            k="skirt"
            label="裙子"
            list={d.kind === 'skirt' ? SKIRTS.filter((s) => s !== 'none') : SKIRTS}
            names={L.SKIRT_NAMES}
          />
          {kind ? (
            <>
              <Size k="skirtLong" hint={about(pct('skirtLong', m.leg), '從腰往下')} />
              <Size k="skirtFull" label={L.SKIRT_FULL[kind].label} range={FULLNESS[kind]} />
            </>
          ) : null}
        </>
      );
    }
    case 'waist':
      return <Choice k="waist" label="腰" list={WAISTS} names={L.WAIST_NAMES} />;
    case 'pants':
      return (
        <>
          <Choice k="legs" label="褲管" list={LEGS} names={L.LEG_NAMES} />
          <Size k="legLong" hint={about(pct('legLong', m.leg), '從腰往下')} />
          <Size k="legWide" />
        </>
      );
    default:
      return null;
  }
}
function StyleTab() {
  const doc = tool.use((v) => v);
  const kind = doc.d.kind;
  const want = useView((s) => s.data.part);
  const parts = PARTS_OF[kind];
  const part = parts.includes(want) ? want : (parts[0] as PartId);
  const pick = useChoose();
  const toyWaist = isToy(doc.who) && part === 'waist';
  return (
    <Col>
      <Segmented<Kind>
        aria-label="衣服的種類"
        fullWidth
        value={kind}
        onValueChange={(v) => pick('kind', v)}
        options={opts(KINDS, L.KIND_NAMES)}
      />
      {/* biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組 */}
      <div role="group" aria-label="部位" className="flex flex-wrap gap-1.5">
        {parts.map((p) => (
          <Button
            key={p}
            size="sm"
            pressed={p === part}
            onClick={() => patchView({ part: p })}
            data-testid={`sew-part-${p}`}
          >
            {L.PART_NAMES[p]}
          </Button>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-4" data-testid="sew-part">
        {toyWaist ? (
          <p className="m-0 text-sm text-muted">娃娃和布偶的腰一律穿鬆緊帶，比較好穿脫。</p>
        ) : (
          <PartFields part={part} d={doc.d} m={measuresOf(doc)} />
        )}
        <Gather part={part} />
      </div>
    </Col>
  );
}

/* ---------- 布料 ---------- */
const ClothTab = () => {
  const print = tool.use((d) => d.print);
  const two = tool.use((d) => d.two);
  return (
    <Col>
      <Section title="布" persistKey="sewing-pattern:fabric">
        <F.Pick
          label="布料"
          hint="只影響立體預覽垂下來的樣子，紙型不變。"
          {...F.on('fabric')}
          options={opts(FABRIC_IDS, L.FABRIC_LABELS)}
        />
        <F.Color label="顏色" {...F.on('color')} />
        <F.Seg label="花色" {...F.on('print')} options={opts(PRINTS, L.PRINT_NAMES)} columns={3} />
        {print === 'solid' ? null : (
          <>
            <F.Color label="花色的顏色" {...F.on('ink')} />
            <F.Slide
              label="花色一格多大"
              min={0.2}
              max={12}
              step={0.1}
              unit="公分"
              {...F.on('repeat')}
            />
          </>
        )}
        <F.Switch label="領子、袖口、腰頭用另一塊布" {...F.on('two')} />
        {two ? <F.Color label="另一塊布的顏色" {...F.on('trim')} /> : null}
      </Section>
      <Section
        title="縫份"
        description="剪的時候多留的寬度，已經畫在紙型上。"
        persistKey="sewing-pattern:allow"
      >
        <FieldRow>
          <F.Num
            label="縫份"
            min={0}
            max={3}
            step={0.1}
            unit="公分"
            get={(d) => d.allow.seam}
            set={(d, v) => {
              d.allow.seam = v;
            }}
          />
          <F.Num
            label="下襬摺份"
            min={0}
            max={6}
            step={0.1}
            unit="公分"
            get={(d) => d.allow.hem}
            set={(d, v) => {
              d.allow.hem = v;
            }}
          />
        </FieldRow>
        <F.Num
          label="布幅"
          hint="整塊布有多寬，用來算要買多長。"
          min={30}
          max={300}
          unit="公分"
          {...F.on('bolt')}
        />
      </Section>
      <Section title="預覽" persistKey="sewing-pattern:view">
        <F.Switch label="顯示人台" {...F.on('mannequin')} />
      </Section>
    </Col>
  );
};

/* ---------- 匯出 ---------- */
const start = (format: string): ExportSettings => ({
  format,
  fps: 20,
  plays: 0,
  scale: 1,
  quantize: false,
});
function OutputTab() {
  const d = tool.use((v) => v);
  const [set, setSet] = useState(start('tiles'));
  const [pic, setPic] = useState(start('view'));
  const tiles = set.format === 'tiles';
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只有這些會改變頁數
  const pages = useMemo(
    () => (tiles ? tileCount(d) : 0),
    [tiles, d.d, d.who, d.size, d.own, d.allow, d.paper],
  );
  return (
    <Col>
      <Section title="紙型" persistKey="sewing-pattern:pattern">
        {tiles ? (
          <>
            <F.Seg
              label="紙張"
              {...F.on('paper')}
              options={PAPERS.map((value) => ({ value, label: value }))}
            />
            <F.Switch label="後面附縫製順序" {...F.on('guide')} />
            <p className="m-0 text-sm text-muted" data-testid="sew-pages">
              紙型 {pages} 張，前面多一張拼法。列印選「實際大小」，先量第一頁的 5 公分方塊。
            </p>
          </>
        ) : null}
        <ExportPanel
          formats={[
            {
              id: 'tiles',
              label: 'PDF（分頁）',
              description: '印成很多張，照編號貼起來。',
              sized: false,
            },
            {
              id: 'sheet',
              label: 'PDF（整張）',
              description: '一整張，拿去影印店用大圖輸出印。',
              sized: false,
            },
            {
              id: 'svg',
              label: 'SVG',
              description: '實際大小的向量檔，給 Illustrator、Inkscape 或裁切機。',
              sized: false,
            },
          ]}
          settings={set}
          onSettingsChange={setSet}
          resetKey={d}
          headerShortcut
          onExport={(s, ctx) => exportPattern(tool.now(), s.format, ctx)}
        />
      </Section>
      <Section title="圖片" persistKey="sewing-pattern:picture" defaultOpen={false}>
        <ExportPanel
          formats={[
            {
              id: 'view',
              label: '正面背面 PNG',
              description: '現在的角度，和它的背面，背景透明。',
            },
            {
              id: 'board',
              label: '紙型總圖 PNG',
              description: '看的，不是實際大小。',
              sized: false,
            },
          ]}
          settings={pic}
          onSettingsChange={setPic}
          baseSize={{ width: viewSize(1).width * 2, height: viewSize(1).height }}
          scaleOptions={[0.5, 1, 1.5, 2]}
          resetKey={d}
          onExport={(s, ctx) => exportPicture(tool.now(), s, ctx)}
        />
      </Section>
    </Col>
  );
}

declare global {
  interface Window {
    /** 拍縮圖、測試用 */
    __sew?: {
      now: typeof tool.now;
      edit: (fn: (d: SewDoc) => void) => void;
      choose: typeof choose;
      stage: typeof getStage;
      view: typeof viewNow;
      patch: typeof patchView;
    };
  }
}
export function App() {
  const tab = useView((s) => s.data.tab);
  const wide = useMediaQuery(WIDE);
  useEffect(() => {
    window.__sew = {
      now: tool.now,
      edit: tool.edit,
      choose,
      stage: getStage,
      view: viewNow,
      patch: patchView,
    };
    return () => {
      window.__sew = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      settings={
        <div className="flex min-w-0 flex-col gap-6">
          <Tabs<TabId>
            aria-label="設定分類"
            value={tab}
            onValueChange={(v) => patchView({ tab: v })}
            items={[
              { value: 'start', label: '開始', content: <StartTab /> },
              { value: 'body', label: '身體', content: <BodyTab /> },
              { value: 'style', label: '款式', content: <StyleTab /> },
              { value: 'cloth', label: '布料', content: <ClothTab /> },
              { value: 'output', label: '匯出', content: <OutputTab /> },
            ]}
          />
          {wide ? null : <Info />}
        </div>
      }
      preview={<Preview wide={wide} />}
    />
  );
}
