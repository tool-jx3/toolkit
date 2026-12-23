/** 數字動畫：一個數字變成另一個數字的 37 種方式，透明的動圖。規格：docs/refactor/specs/number-fx.md */
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { EASING_CHOICES } from '@/core/timeline';
import {
  Button,
  Field,
  FontPicker,
  LoopThumb,
  Section,
  Segmented,
  Tabs,
  TemplateGallery,
  ThumbChoice,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { numberClip, painter } from './draw';
import {
  applyPalette,
  applyScene,
  BACKDROPS,
  charsOf,
  EASES,
  FAMILIES,
  FAMILY_IDS,
  type FamilyId,
  familyOf,
  HAS_EASE,
  HAS_MAX,
  HAS_TREND,
  ICON_IDS,
  initialDoc,
  type NumberFxDoc,
  PALETTES,
  problems,
  SCENES,
  type Scene,
  SIZES,
  type StyleId,
  setStyle,
  TALLY_IDS,
  TINTS,
  TRENDS,
  thumbDoc,
  tool,
} from './model';
import {
  BACKDROP_LABEL,
  FAMILY_LABEL,
  ICON_LABEL,
  MODE_LABEL,
  S,
  STYLE_LABEL,
  STYLE_NOTE,
  TALLY_LABEL,
  TINT_LABEL,
  TREND_LABEL,
} from './strings';
import { MODES } from './timeline';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const THUMB = { width: 192, height: 120 };
const NIGHT = '#33303d';
const DAY = '#ddd6c8';
/** 小圖的底：外框是淺色的（深色的字）就用淺的底 */
const backOf = (d: NumberFxDoc) =>
  Number.parseInt(d.ink.slice(1, 3), 16) + Number.parseInt(d.ink.slice(3, 5), 16) < 200
    ? DAY
    : NIGHT;
function paintThumb(ctx: CanvasRenderingContext2D, d: NumberFxDoc, u: number): void {
  const p = painter(d);
  ctx.fillStyle = backOf(d);
  ctx.fillRect(0, 0, THUMB.width, THUMB.height);
  p.paint(ctx, u * p.duration);
}
const sceneDoc = (s: Scene): NumberFxDoc => {
  const d = initialDoc();
  applyScene(d, s);
  return { ...d, ...THUMB };
};
const TEMPLATES = SCENES.map((s) => {
  const d = sceneDoc(s);
  return {
    id: s.id,
    name: s.name,
    data: s,
    thumbnail: ({ playing }: { playing: boolean }) => (
      <LoopThumb
        {...THUMB}
        draw={(ctx, u) => paintThumb(ctx, d, u)}
        playing={playing}
        stillTime={0.99}
        period={painter(d).duration}
      />
    ),
  };
});

/** 小圖停在看得出是哪一種的那一刻 */
const STILL: Partial<Record<StyleId, number>> = { retype: 0.28, slash: 0.26, blur: 0.62 };

function ChangeTab() {
  const d = useDeferredValue(tool.use((v) => v));
  const style = tool.use((v) => v.style);
  const [family, setFamily] = useState<FamilyId>(() => familyOf(style));
  const [seen, setSeen] = useState(style);
  /* 套情境、復原之後，跟著換到那一類 */
  if (seen !== style) {
    setSeen(style);
    setFamily(familyOf(style));
  }
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: StyleId, u: number) =>
      paintThumb(ctx, thumbDoc(d, v), u < 0 ? (STILL[v] ?? 0.45) : u),
    [d],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="變化" description={STYLE_NOTE[style]} persistKey="number-fx:style">
        <Segmented
          aria-label="種類"
          value={family}
          onValueChange={setFamily}
          options={opts(FAMILY_IDS, FAMILY_LABEL)}
        />
        <ThumbChoice<StyleId>
          aria-label="變化"
          value={style}
          onValueChange={(v) => tool.edit((x) => setStyle(x, v))}
          options={opts<StyleId>(FAMILIES[family], STYLE_LABEL)}
          draw={draw}
          thumbWidth={THUMB.width}
          thumbHeight={THUMB.height}
          /* 靜止時每一種停在自己的那一刻 */
          stillTime={-1}
          frames={48}
          fps={24}
        />
        {(style === 'pips' || style === 'like') && (
          <F.Pick label="圖示" {...F.on('icon')} options={opts(ICON_IDS, ICON_LABEL)} />
        )}
        {style === 'tally' && (
          <F.Seg label="劃記的寫法" {...F.on('tally')} options={opts(TALLY_IDS, TALLY_LABEL)} />
        )}
      </Section>
      <Section title="情境" persistKey="number-fx:scene">
        <TemplateGallery
          size="sm"
          confirm={false}
          templates={TEMPLATES}
          onApply={(t) => tool.edit((v) => applyScene(v, t.data))}
        />
      </Section>
    </div>
  );
}
function NumbersTab() {
  const mode = tool.use((d) => d.mode);
  const style = tool.use((d) => d.style);
  const bad = {
    from: tool.use((d) => problems(d).from),
    to: tool.use((d) => problems(d).to),
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="數字" persistKey="number-fx:numbers">
        <F.Seg label="怎麼變" {...F.on('mode')} options={opts(MODES, MODE_LABEL)} />
        {mode === 'list' ? (
          <F.Text
            label="數字"
            hint="一行一個，最多 24 個。"
            rows={5}
            maxLength={400}
            {...F.on('list')}
          />
        ) : (
          <>
            <F.Text label="從" maxLength={12} error={bad.from} {...F.on('from')} />
            <F.Text label="變成" maxLength={12} error={bad.to} {...F.on('to')} />
          </>
        )}
        {HAS_MAX.has(style) && <F.Num label="滿格" min={1} max={1_000_000} {...F.on('max')} />}
        {mode !== 'count' && (
          <F.Switch
            label="再變回來"
            hint="最後回到一開始的數字，循環播放時不會跳。"
            {...F.on('back')}
          />
        )}
      </Section>
      <Section title="旁邊的字" persistKey="number-fx:words">
        <F.Text label="標題" maxLength={16} {...F.on('caption')} />
        <F.Text label="結果" hint="數字停下來才出現。" maxLength={16} {...F.on('result')} />
        <F.Switch label="寫出差多少" hint="例如「−7」「+15」。" {...F.on('delta')} />
      </Section>
    </div>
  );
}
function LookTab() {
  const font = tool.use((d) => d.font);
  const outlined = tool.use((d) => d.outlined);
  const backdrop = tool.use((d) => d.backdrop);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="顏色" persistKey="number-fx:color">
        <Field label="配色">
          <div className="flex flex-wrap gap-2">
            {PALETTES.map(([name, ink, accent, , plate]) => (
              <Button key={name} size="sm" onClick={() => tool.edit((d) => applyPalette(d, name))}>
                <span
                  className="flex overflow-hidden rounded-sm border border-border"
                  aria-hidden="true"
                >
                  {[plate, ink, accent].map((c) => (
                    <span key={c} className="block h-3 w-2" style={{ background: c }} />
                  ))}
                </span>
                {name}
              </Button>
            ))}
          </div>
        </Field>
        <F.Color label="數字" {...F.on('ink')} />
        <F.Color label="重點" {...F.on('accent')} />
        <F.Color label="重點上面的字" {...F.on('accentInk')} />
        <F.Color label="牌子" {...F.on('plate')} />
        <F.Switch label="外框" hint="直接疊在場景上也看得清楚。" {...F.on('outlined')} />
        {outlined && (
          <>
            <F.Color label="外框的顏色" {...F.on('outline')} />
            <F.Slide label="外框粗細" min={10} max={120} unit="%" {...F.on('outlineWidth')} />
          </>
        )}
      </Section>
      <Section title="字型" persistKey="number-fx:font">
        <Field label="字型">
          <FontPicker
            value={font}
            previewText="0123456789"
            onChange={(v) =>
              tool.edit((d) => {
                d.font = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title="背景" persistKey="number-fx:back">
        <F.Seg label="背景" {...F.on('backdrop')} options={opts(BACKDROPS, BACKDROP_LABEL)} />
        {backdrop !== 'none' && <F.Color label="背景的顏色" {...F.on('backColor')} />}
      </Section>
    </div>
  );
}
function MotionTab() {
  const mode = tool.use((d) => d.mode);
  const style = tool.use((d) => d.style);
  const size = tool.use((d) => `${d.width}x${d.height}`);
  const preset = (SIZES as readonly string[]).includes(size);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時間" persistKey="number-fx:time">
        <F.Num label="變之前停" min={0} max={5} step={0.1} unit="秒" {...F.on('lead')} />
        <F.Num label="變一次花" min={0.1} max={8} step={0.1} unit="秒" {...F.on('change')} />
        {mode === 'count' && (
          <F.Num label="每一格" min={0.2} max={5} step={0.1} unit="秒" {...F.on('tick')} />
        )}
        {mode !== 'count' && (
          <F.Num
            label="每次變完停"
            hint="「自己列」和「再變回來」才用得到。"
            min={0}
            max={5}
            step={0.1}
            unit="秒"
            {...F.on('hold')}
          />
        )}
        <F.Num label="最後停" min={0} max={8} step={0.1} unit="秒" {...F.on('tail')} />
        {HAS_EASE.has(style) && (
          <F.Pick
            label="快慢"
            {...F.on('ease')}
            options={EASES.map((value) => ({
              value,
              label: EASING_CHOICES.find((e) => e.value === value)!.label,
            }))}
          />
        )}
        {HAS_TREND.has(style) && (
          <F.Seg label="方向" {...F.on('trend')} options={opts(TRENDS, TREND_LABEL)} />
        )}
      </Section>
      <Section title="強調" persistKey="number-fx:accent">
        <F.Seg label="變成重點色" {...F.on('tint')} options={opts(TINTS, TINT_LABEL)} />
        <F.Switch label="震一下" hint="受傷、大失敗時用。" {...F.on('shake')} />
      </Section>
      <Section title="畫面" persistKey="number-fx:frame">
        <F.Slide label="數字大小" min={20} max={110} unit="%" {...F.on('scale')} />
        <F.Pick
          label="尺寸"
          get={() => (preset ? size : 'other')}
          set={(d, v) => {
            const [w, h] = v.split('x').map(Number);
            if (w && h) {
              d.width = w;
              d.height = h;
            }
          }}
          options={[
            ...SIZES.map((v) => ({ value: v as string, label: v.replace('x', ' × ') })),
            ...(preset ? [] : [{ value: 'other', label: '自訂' }]),
          ]}
        />
        <F.Num label="寬" min={100} max={1920} unit="px" {...F.on('width')} />
        <F.Num label="高" min={100} max={1920} unit="px" {...F.on('height')} />
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const fonts = usePictureFonts(
    d.font.source === 'google' ? [[d.font.family, d.font.weight]] : [],
    charsOf(d),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好了要重畫
  const clip = useMemo(() => numberClip(d), [d, fonts]);
  const playback = useClipPlayback(clip);
  const label = d.caption.trim() || STYLE_LABEL[d.style];
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="change"
          items={[
            { value: 'change', label: '變化', content: <ChangeTab /> },
            { value: 'numbers', label: '數字', content: <NumbersTab /> },
            { value: 'look', label: '樣子', content: <LookTab /> },
            { value: 'motion', label: '動作', content: <MotionTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${label}`}
                  playback={playback}
                  format="webp"
                  fps={24}
                  fpsOptions={[12, 15, 20, 24, 30]}
                  plays={1}
                  sequence
                />
              ),
            },
          ]}
        />
      }
      preview={
        /* 疊在畫面上的透明動畫：背景鋪滿，預設用深色才看得清楚 */
        <PictureMotionStage
          clip={clip}
          playback={playback}
          label={`${S.name}：${STYLE_LABEL[d.style]}`}
          testId="number-canvas"
          surface="plain"
          defaultBackground={{ kind: 'dark' }}
        />
      }
    />
  );
}
