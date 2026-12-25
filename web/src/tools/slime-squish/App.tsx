/** 史萊姆捏捏樂：做一隻可以戳、拉、捏的軟軟的東西。規格：docs/refactor/specs/slime-squish.md */
import { Dices, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Field,
  Notice,
  Section,
  Segmented,
  Tabs,
  TemplateGallery,
  type TemplateItem,
  ThumbChoice,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ExportArea } from './ExportArea';
import { CHEEKS, EYES, type FaceLook, faceKit, MOUTHS } from './face';
import { randomDoc } from './generate';
import { BACKDROPS, LIGHTS, PATTERNS, VIEWS, type ViewKind } from './look';
import { assets, normalizeDoc, pictureIds, type SlimeDoc, tool, withSample } from './model';
import { Preview } from './Preview';
import { MOVES } from './play';
import { COLORS, SAMPLES, type SampleData, SKIN_IDS, SKINS, type SkinId } from './samples';
import { CAM, getRig, patchView, type TabId, useView, viewNow } from './session';
import { BODIES, CORES, HATS } from './shapes';
import {
  BACKDROP_LABEL,
  BODY_LABEL,
  CHEEK_LABEL,
  CORE_LABEL,
  EYE_LABEL,
  HAT_LABEL,
  LIGHT_LABEL,
  MOUTH_LABEL,
  MOVE_LABEL,
  PATTERN_LABEL,
  S,
  SKIN_LABEL,
  VIEW_LABEL,
} from './strings';

const F = createDocFields(tool);
const glob = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
const SAMPLE_THUMBS = import.meta.glob<string>('./thumbs/samples/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
const TEMPLATES: TemplateItem<SampleData>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  thumbnail: SAMPLE_THUMBS[`./thumbs/samples/${s.id}.webp`],
  data: s.data,
}));
/** 自己改過（剛套用的範本不算，連著看幾個範本不用一直確認） */
const workOf = (d: SlimeDoc) => JSON.stringify([d.look, d.feel, d.take]);
const ownWork = (d: SlimeDoc): boolean => {
  const now = workOf(d);
  return !SAMPLES.some((s) => workOf(withSample(d, s.data)) === now);
};
type LookKey = 'clear' | 'gloss' | 'metal' | 'pearl' | 'glow' | 'sparkle' | 'bubbles';
type Look = SlimeDoc['look'];
const look = <K extends keyof Look>(k: K) => ({
  get: (d: SlimeDoc): Look[K] => d.look[k],
  set: (d: SlimeDoc, v: Look[K]) => {
    d.look[k] = v;
  },
});
const face = <K extends keyof FaceLook>(k: K) => ({
  get: (d: SlimeDoc): FaceLook[K] => d.look.face[k],
  set: (d: SlimeDoc, v: FaceLook[K]) => {
    d.look.face[k] = v;
  },
});

/** 一整條的縮圖：第幾格就是第幾個選項 */
function PartChoice<V extends string>({
  label,
  sheet,
  list,
  names,
  value,
  onChange,
  min = 72,
}: {
  label: string;
  sheet: string;
  list: readonly V[];
  names: Record<V, string>;
  value: V;
  onChange: (v: V) => void;
  min?: number;
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = glob[`./thumbs/${sheet}.webp`] ?? '';
    return () => {
      i.onload = null;
    };
  }, [sheet]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: V) => {
      const i = list.indexOf(v);
      const s = img?.height ?? 0;
      const { width, height } = ctx.canvas;
      if (img && (i + 1) * s <= img.width) ctx.drawImage(img, i * s, 0, s, s, 0, 0, width, height);
    },
    [img, list],
  );
  return (
    <ThumbChoice
      aria-label={label}
      animate={false}
      thumbWidth={144}
      thumbHeight={144}
      minItemWidth={min}
      options={list.map((v) => ({ value: v, label: names[v] }))}
      value={value}
      onValueChange={onChange}
      draw={draw}
    />
  );
}

/* ---------- 造型 ---------- */

function ShapeTab() {
  const own = tool.use(ownWork);
  const d = tool.use((v) => v.look);
  const picture = tool.use((v) => v.picture);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這一隻" fixed>
        <F.Text label="名字" maxLength={40} testId="slime-title" {...F.on('title')} />
        <Button
          icon={<Dices />}
          onClick={() => {
            tool.replace(normalizeDoc(randomDoc(tool.now())));
          }}
          data-testid="slime-random"
        >
          隨機配一隻
        </Button>
      </Section>
      <Section title="範本" persistKey="slime-squish:samples">
        <TemplateGallery
          aria-label="範本"
          size="sm"
          templates={TEMPLATES}
          confirm={own ? '會換掉現在的造型、手感與錄影（可以復原）。' : false}
          onApply={(t) => {
            tool.replace(withSample(tool.now(), t.data));
          }}
        />
      </Section>
      <Section title="身體" persistKey="slime-squish:body">
        <PartChoice
          label="身體"
          sheet="body"
          list={BODIES}
          names={BODY_LABEL}
          value={d.body}
          onChange={(v) =>
            tool.edit((x) => {
              x.look.body = v;
            })
          }
        />
        <F.Slide label="寬" min={0.6} max={1.5} step={0.02} unit="倍" {...look('wide')} />
        <F.Slide label="高" min={0.6} max={1.5} step={0.02} unit="倍" {...look('tall')} />
      </Section>
      <Section
        title="肚子裡的東西"
        description="身體越透明看得越清楚；拉扯時會跟著晃。"
        persistKey="slime-squish:core"
      >
        <PartChoice
          label="肚子裡的東西"
          sheet="core"
          list={CORES}
          names={CORE_LABEL}
          value={d.core}
          onChange={(v) =>
            tool.edit((x) => {
              x.look.core = v;
            })
          }
        />
        {d.core === 'picture' && (
          <DocImage
            cutout
            assets={assets}
            library="item"
            maxSide={1024}
            value={picture}
            label="放一張去背的圖"
            onChange={(v) =>
              tool.edit((x) => {
                x.picture = v;
              })
            }
          />
        )}
        {d.core !== 'none' && (
          <>
            {d.clear < 40 && (
              <Notice tone="info">身體太不透明，裡面看不見。到「質感」把透明度調高。</Notice>
            )}
            <F.Slide label="大小" min={40} max={160} unit="%" {...look('coreSize')} />
            {d.core !== 'picture' && <F.Color label="顏色" {...look('coreColor')} />}
          </>
        )}
      </Section>
      <Section title="頭上戴的" persistKey="slime-squish:hat">
        <PartChoice
          label="頭上戴的"
          sheet="hat"
          list={HATS}
          names={HAT_LABEL}
          value={d.hat}
          onChange={(v) =>
            tool.edit((x) => {
              x.look.hat = v;
            })
          }
        />
        {d.hat !== 'none' && (
          <>
            <F.Slide label="大小" min={40} max={180} unit="%" {...look('hatSize')} />
            <F.Color label="顏色" {...look('hatColor')} />
          </>
        )}
      </Section>
    </div>
  );
}

/* ---------- 質感 ---------- */

const DIALS: readonly [LookKey, string, string?][] = [
  ['clear', '透明度'],
  ['gloss', '光滑', '越高反光越亮、越小顆。'],
  ['bubbles', '泡泡'],
  ['sparkle', '亮粉'],
  ['pearl', '珍珠光', '轉動時顏色會變。'],
  ['metal', '金屬'],
  ['glow', '自己發光'],
];
function SkinTab() {
  const d = tool.use((v) => v.look);
  const now = SKIN_IDS.find((id) => {
    const s = SKINS[id];
    return (Object.keys(s) as LookKey[]).every((k) => s[k] === d[k]);
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="質感" description="只換質感，顏色不變。" fixed>
        <PartChoice<SkinId | ''>
          label="質感"
          sheet="skin"
          list={SKIN_IDS}
          names={SKIN_LABEL as Record<SkinId | '', string>}
          value={now ?? ''}
          onChange={(id) =>
            tool.edit((x) => {
              if (id) Object.assign(x.look, SKINS[id]);
            })
          }
        />
      </Section>
      <Section title="顏色" fixed>
        <Field label="配色">
          <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
            {COLORS.map(([name, a, b]) => (
              <Button
                key={name}
                size="sm"
                pressed={d.colorA === a && d.colorB === b}
                icon={
                  <span
                    aria-hidden
                    className="inline-block size-4 rounded-full border border-border"
                    style={{ background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }}
                  />
                }
                onClick={() =>
                  tool.edit((x) => {
                    x.look.colorA = a;
                    x.look.colorB = b;
                  })
                }
              >
                {name}
              </Button>
            ))}
          </fieldset>
        </Field>
        <F.Color label="身體" {...look('colorA')} />
        <F.Color label="第二個顏色" hint="花紋，還有光透過來的顏色。" {...look('colorB')} />
        <F.Pick
          label="花紋"
          {...look('pattern')}
          options={PATTERNS.map((value) => ({ value, label: PATTERN_LABEL[value] }))}
        />
        {d.pattern !== 'plain' && (
          <F.Slide label="花紋的多少" min={0} max={100} unit="%" {...look('amount')} />
        )}
      </Section>
      <Section title="細調" persistKey="slime-squish:dials">
        {DIALS.map(([k, label, hint]) => (
          <F.Slide key={k} label={label} hint={hint} min={0} max={100} unit="%" {...look(k)} />
        ))}
      </Section>
    </div>
  );
}

/* ---------- 表情 ---------- */

const faces = faceKit();
const IRIS: readonly string[] = ['sparkle', 'cat', 'round', 'hollow', 'one', 'three', 'button'];
function FaceTab() {
  const f = tool.use((v) => v.look.face);
  const skin = tool.use((v) => v.look.colorA);
  const drawEyes = useCallback(
    (ctx: CanvasRenderingContext2D, eyes: FaceLook['eyes']) => {
      faces.draw(ctx, ctx.canvas.width, { ...f, eyes }, 'normal');
      under(ctx, skin);
    },
    [f, skin],
  );
  const drawMouth = useCallback(
    (ctx: CanvasRenderingContext2D, mouth: FaceLook['mouth']) => {
      faces.draw(ctx, ctx.canvas.width, { ...f, mouth }, 'normal');
      under(ctx, skin);
    },
    [f, skin],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="眼睛" fixed>
        <ThumbChoice
          aria-label="眼睛"
          animate={false}
          thumbWidth={144}
          thumbHeight={144}
          minItemWidth={72}
          options={EYES.map((value) => ({ value, label: EYE_LABEL[value] }))}
          value={f.eyes}
          onValueChange={(v) =>
            tool.edit((x) => {
              x.look.face.eyes = v;
            })
          }
          draw={drawEyes}
        />
      </Section>
      <Section title="嘴巴" fixed>
        <ThumbChoice
          aria-label="嘴巴"
          animate={false}
          thumbWidth={144}
          thumbHeight={144}
          minItemWidth={72}
          options={MOUTHS.map((value) => ({ value, label: MOUTH_LABEL[value] }))}
          value={f.mouth}
          onValueChange={(v) =>
            tool.edit((x) => {
              x.look.face.mouth = v;
            })
          }
          draw={drawMouth}
        />
      </Section>
      <Section title="細調" fixed>
        <F.Seg
          label="腮紅"
          {...face('cheek')}
          options={CHEEKS.map((value) => ({ value, label: CHEEK_LABEL[value] }))}
        />
        {f.cheek !== 'none' && <F.Color label="腮紅的顏色" {...face('cheekColor')} />}
        <F.Color label="線條的顏色" {...face('color')} />
        {IRIS.includes(f.eyes) && <F.Color label="眼珠的顏色" {...face('iris')} />}
        <F.Slide label="大小" min={0} max={100} unit="%" {...face('size')} />
        <F.Slide label="兩眼的距離" min={0} max={100} unit="%" {...face('gap')} />
        <F.Slide label="高低" min={0} max={100} unit="%" {...face('height')} />
        <F.Switch
          label="碰到時換表情"
          hint="被戳會痛、被拍會頭暈，放著不動會眨眼。"
          {...F.on('react')}
        />
      </Section>
    </div>
  );
}
/** 臉的後面墊一塊身體的顏色 */
function under(ctx: CanvasRenderingContext2D, color: string) {
  const { width, height } = ctx.canvas;
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
}

/* ---------- 手感 ---------- */

function TouchTab() {
  const move = tool.use((d) => d.move);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="手" fixed>
        <F.Slide label="力氣" min={0} max={100} unit="%" {...F.on('power')} />
        <F.Slide
          label="範圍"
          hint="小的像手指，大的像手掌。"
          min={0}
          max={100}
          unit="%"
          {...F.on('radius')}
        />
      </Section>
      <Section title="身體" fixed>
        <F.Slide
          label="硬度"
          hint="低的像果凍，高的像橡皮球。"
          min={0}
          max={100}
          unit="%"
          get={(d) => d.feel.firm}
          set={(d, v) => {
            d.feel.firm = v;
          }}
        />
        <F.Slide
          label="停下來的快慢"
          hint="低的會晃很久。"
          min={0}
          max={100}
          unit="%"
          get={(d) => d.feel.damp}
          set={(d, v) => {
            d.feel.damp = v;
          }}
        />
        <F.Slide
          label="重量"
          hint="越重越往下攤。"
          min={0}
          max={100}
          unit="%"
          get={(d) => d.feel.sag}
          set={(d, v) => {
            d.feel.sag = v;
          }}
        />
        <F.Switch
          label="黏在地上"
          hint="打開就拉不起來。"
          get={(d) => d.feel.sticky}
          set={(d, v) => {
            d.feel.sticky = v;
          }}
        />
      </Section>
      <Section title="動作" description="沒有人碰時一直做的動作，也是動畫存的動作。" fixed>
        <PartChoice
          label="動作"
          sheet="move"
          list={MOVES}
          names={MOVE_LABEL}
          value={move}
          onChange={(v) =>
            tool.edit((x) => {
              x.move = v;
              x.from = 'move';
            })
          }
        />
        <F.Slide label="動作的大小" min={0} max={100} unit="%" {...F.on('amount')} />
      </Section>
    </div>
  );
}

/* ---------- 畫面 ---------- */

function ScreenTab() {
  const d = tool.use((v) => v.look);
  const view = useView((s) => s.data.view);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="燈光" fixed>
        <PartChoice
          label="燈光"
          sheet="light"
          list={LIGHTS}
          names={LIGHT_LABEL}
          value={d.light}
          onChange={(v) =>
            tool.edit((x) => {
              x.look.light = v;
            })
          }
        />
        <F.Slide label="影子" min={0} max={100} unit="%" {...look('shadow')} />
      </Section>
      <Section title="背景" fixed>
        <F.Seg
          label="背景"
          {...look('backdrop')}
          options={BACKDROPS.map((value) => ({ value, label: BACKDROP_LABEL[value] }))}
        />
        {d.backdrop !== 'none' && (
          <F.Color label={d.backdrop === 'fade' ? '上面' : '顏色'} {...look('backA')} />
        )}
        {d.backdrop === 'fade' && <F.Color label="下面" {...look('backB')} />}
      </Section>
      <Section title="看法" fixed>
        <Field label="看法" hint="素模只看形狀；網格看得到身體怎麼變形。存圖時也照這個。">
          <Segmented<ViewKind>
            value={view}
            onValueChange={(v) => patchView({ view: v })}
            options={VIEWS.map((value) => ({ value, label: VIEW_LABEL[value] }))}
          />
        </Field>
        <Button icon={<RotateCcw />} onClick={() => patchView({ cam: CAM })}>
          轉回正面
        </Button>
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __slime?: unknown;
  }
}
const files = docAssets(tool, assets, pictureIds);

export function App() {
  const tab = useView((s) => s.data.tab);
  useAssetCleanup(tool, assets, pictureIds);
  useEffect(() => {
    window.__slime = { doc: tool.now, edit: tool.edit, rig: getRig, view: viewNow, patchView };
    return () => {
      window.__slime = undefined;
    };
  }, []);
  const settings = useMemo(
    () => ({
      shape: <ShapeTab />,
      skin: <SkinTab />,
      face: <FaceTab />,
      touch: <TouchTab />,
      screen: <ScreenTab />,
      output: <ExportArea />,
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
      onReset={() => patchView({ cam: CAM, hand: 'poke', view: 'skin' })}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'shape', label: '造型', content: settings.shape },
            { value: 'skin', label: '質感', content: settings.skin },
            { value: 'face', label: '表情', content: settings.face },
            { value: 'touch', label: '手感', content: settings.touch },
            { value: 'screen', label: '畫面', content: settings.screen },
            { value: 'output', label: '匯出', content: settings.output },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
