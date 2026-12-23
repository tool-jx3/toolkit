/** 動畫風特效：平塗的愛心、星星…與手繪色塊、軟煙、液體，透明的動圖。規格：docs/refactor/specs/anime-fx.md */
import { Plus, X } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import {
  AIMED,
  defaultPopFx,
  defaultPopLook,
  drawPopFx,
  MARKED,
  POP_GROUPS,
  POP_LABEL,
  POP_SECONDS,
  type PopKind,
  paintMarks,
  paintPopFx,
  popGroup,
  popLoops,
  popShapeName,
  WIDE,
} from '@/core/popfx';
import {
  Button,
  ColorField,
  Field,
  FontPicker,
  IconButton,
  LoopThumb,
  Section,
  Tabs,
  TemplateGallery,
  ThumbChoice,
  useTheme,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { GestureScope } from '@/ui/GestureScope';
import { PictureHandles } from '@/ui/PictureHandles';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import { usePictureFonts } from '@/ui/usePictureFonts';
import {
  type AnimeFxDoc,
  applyScene,
  canOnce,
  fxOf,
  GLOSSES,
  initialDoc,
  lookOf,
  MARKS,
  MAX_COLORS,
  type MarkId,
  PALETTES,
  SCENES,
  type Scene,
  SIZES,
  STEPS,
  setGroup,
  setKind,
  stepped,
  tool,
  usesMark,
} from './model';
import { GLOSS_LABEL, S, STEP_LABEL } from './strings';

const F = createDocFields(tool);
const markName = (id: MarkId) => (id === 'text' ? '自己打字' : popShapeName(id));
/** 縮圖停在看得出是什麼動作的那一刻 */
const STILL: Record<PopKind, number> = {
  burst: 0.32,
  rise: 0.3,
  fountain: 0.38,
  swirl: 0.4,
  beat: 0.08,
  shoot: 0.27,
  crack: 0.42,
  gather: 0.62,
  puff: 0.2,
  orbit: 0.2,
  fall: 0.3,
  firework: 0.42,
  blast: 0.4,
  cross: 0.34,
  ripple: 0.36,
  spin: 0.44,
  beads: 0.34,
  chain: 0.36,
  stripe: 0.36,
  flood: 0.27,
  cloud: 0.44,
  dust: 0.4,
  dash: 0.42,
  steam: 0.3,
  splash: 0.32,
  splat: 0.34,
  drip: 0.2,
  boil: 0.75,
  slosh: 0.38,
  vein: 0.07,
  huff: 0.14,
  sweat: 0.3,
  spray: 0.15,
  notice: 0.18,
  bulb: 0.1,
  zzz: 0.2,
  snot: 0.68,
  gloom: 0.2,
  blush: 0.1,
  silence: 0.7,
  dizzy: 0.1,
  tangle: 0.1,
  tears: 0.2,
  shock: 0.1,
  glare: 0.1,
  soul: 0.2,
  bloom: 0.3,
  glint: 0.32,
  prism: 0.42,
  compass: 0.4,
  gleam: 0.46,
  comet: 0.48,
  twinkle: 0.2,
  halo: 0.1,
  bubbles: 0.3,
  impact: 0.28,
  comic: 0.4,
  beams: 0.4,
  shockwave: 0.36,
  shatter: 0.5,
  focus: 0.1,
  speed: 0.3,
  up: 0.3,
  down: 0.3,
  heal: 0.3,
  levelup: 0.46,
  guard: 0.42,
  aura: 0.2,
  gust: 0.2,
  freeze: 0.5,
  poison: 0.3,
  strike: 0.2,
  bind: 0.45,
  eye: 0.45,
  eyes: 0.3,
  tentacle: 0.5,
  rift: 0.55,
  hypno: 0.1,
  omen: 0.68,
  creep: 0.2,
  hands: 0.7,
  bands: 0.26,
  halftone: 0.24,
  tiles: 0.24,
  rounds: 0.26,
  stamp: 0.2,
};
const THUMB = { width: 192, height: 120 };
/** 小圖：深色底，內容照目前的圖案與顏色 */
function paintThumb(ctx: CanvasRenderingContext2D, d: AnimeFxDoc, u: number): void {
  ctx.fillStyle = d.colors[0] === '#1d1a22' ? '#e9e4da' : '#26232f';
  ctx.fillRect(0, 0, THUMB.width, THUMB.height);
  const fx = {
    ...fxOf(d),
    ...THUMB,
    x: 0.5,
    y: 0.5,
    scale: 1,
    amount: Math.min(1.2, d.amount / 100),
  };
  drawPopFx(ctx, fx, lookOf(d), u * fx.seconds);
}
const withKind = (d: AnimeFxDoc, kind: PopKind): AnimeFxDoc => ({
  ...d,
  kind,
  tenths: POP_SECONDS[kind] * 10,
});
const sceneDoc = (s: Scene): AnimeFxDoc => {
  const d = initialDoc();
  applyScene(d, s);
  return d;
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
        stillTime={STILL[d.kind]}
        period={d.tenths / 10}
      />
    ),
  };
});
const LOOK = defaultPopLook();
const STAMP = defaultPopFx('burst', 96, 96);

function FxTab() {
  const d = useDeferredValue(tool.use((v) => v));
  const mark = tool.use((v) => v.mark);
  const kind = tool.use((v) => v.kind);
  const mix = tool.use((v) => v.mix);
  const font = tool.use((v) => v.font);
  const text = tool.use((v) => v.text.trim());
  const group = POP_GROUPS.find((g) => g.id === popGroup(kind))!;
  const drawKind = useCallback(
    (ctx: CanvasRenderingContext2D, v: PopKind, u: number) =>
      paintThumb(ctx, withKind(d, v), u < 0 ? STILL[v] : u),
    [d],
  );
  const [theme] = useTheme();
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換深淺色時要用新的文字色重畫
  const drawMark = useCallback(
    (ctx: CanvasRenderingContext2D, v: MarkId) => {
      const text = v === 'text';
      /* 縮圖用介面的文字色，深淺色都看得到 */
      const ink = getComputedStyle(document.documentElement).getPropertyValue('--text').trim();
      paintMarks(
        ctx,
        [{ type: 'shape', x: 48, y: 48, size: 64, rotate: 0, hole: 0, tone: 0, solid: true }],
        { ...STAMP, shape: text ? null : v },
        { ...LOOK, colors: [ink], text: '字' },
      );
    },
    [theme],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <F.Seg
        label="種類"
        hint="「圖案」是一顆一顆的；「情緒」是放在角色頭上、臉旁邊的漫畫符號；「轉場」中間會蓋滿整個畫面；普普、軟煙、液體是會黏在一起的手繪色塊。"
        columns={5}
        get={(v) => popGroup(v.kind)}
        set={setGroup}
        options={POP_GROUPS.map((g) => ({ value: g.id, label: g.label }))}
      />
      <Section title="情境" persistKey="anime-fx:scene">
        <TemplateGallery
          size="sm"
          confirm={false}
          templates={TEMPLATES.filter((t) => popGroup(t.data.set.kind) === group.id)}
          onApply={(t) => tool.edit((v) => applyScene(v, t.data))}
        />
      </Section>
      <Section title="動作" persistKey="anime-fx:kind">
        <ThumbChoice<PopKind>
          aria-label="動作"
          value={kind}
          onValueChange={(v) => tool.edit((x) => setKind(x, v))}
          options={group.kinds.map((value) => ({ value, label: POP_LABEL[value] }))}
          draw={drawKind}
          thumbWidth={THUMB.width}
          thumbHeight={THUMB.height}
          /* 靜止時每種動作停在自己的那一刻 */
          stillTime={-1}
          frames={36}
          fps={15}
        />
        {canOnce(kind) && (
          <F.Switch
            label="只播一次"
            hint="彈出來、演完、再縮回去；不打開就一直循環。"
            {...F.on('once')}
          />
        )}
        {AIMED.has(kind) && (
          <F.Slide label="方向" min={-180} max={180} unit="°" {...F.on('angle')} />
        )}
        <Button
          onClick={() =>
            tool.edit((v) => {
              v.seed = (v.seed % 99999) + 1;
            })
          }
        >
          換一種排法
        </Button>
      </Section>
      <Section title="圖案" persistKey="anime-fx:mark">
        {group.id !== 'shape' && (
          <F.Switch
            label="混入圖案"
            hint={
              kind === 'comic' ? '在爆炸框的中間放一個圖案或字。' : '在特效之外，再撒一些小圖案。'
            }
            {...F.on('mix')}
          />
        )}
        {(mix || group.id === 'shape' || MARKED.has(kind)) && (
          <>
            <ThumbChoice<MarkId>
              aria-label="圖案"
              value={mark}
              onValueChange={(v) =>
                tool.edit((x) => {
                  x.mark = v;
                })
              }
              options={MARKS.map((value) => ({ value, label: markName(value) }))}
              draw={drawMark}
              thumbWidth={96}
              thumbHeight={96}
              minItemWidth={64}
            />
            {mark === 'text' && (
              <>
                <F.Text
                  label="要放的字"
                  hint="最多 8 個字，也可以放表情符號。"
                  maxLength={8}
                  {...F.on('text')}
                />
                <Field label="字型">
                  <FontPicker
                    value={font}
                    previewText={text || '字'}
                    showWeight={!!font.family}
                    inherit={{
                      label: '預設的黑體',
                      description: '裝置上的繁體中文黑體。',
                      badge: '預設',
                    }}
                    onChange={(v) =>
                      tool.edit((x) => {
                        /* 預設的黑體固定用最粗的 */
                        x.font = v.family ? { ...v } : initialDoc().font;
                      })
                    }
                  />
                </Field>
              </>
            )}
          </>
        )}
      </Section>
    </div>
  );
}

function Colors() {
  const colors = tool.use((d) => d.colors);
  const change = (i: number, v: string) =>
    tool.edit((d) => {
      d.colors[i] = v;
    });
  return (
    <>
      <Field label="配色">
        <div className="flex flex-wrap gap-2">
          {PALETTES.map(([name, ...list]) => (
            <Button
              key={name}
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.colors = [...list];
                })
              }
            >
              <span
                className="flex overflow-hidden rounded-sm border border-border"
                aria-hidden="true"
              >
                {list.map((c) => (
                  <span key={c} className="block h-3 w-2" style={{ background: c }} />
                ))}
              </span>
              {name}
            </Button>
          ))}
        </div>
      </Field>
      {colors.map((c, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 顏色可以重複，位置就是它的身分
        <Field key={i} label={i ? `顏色 ${i + 1}` : '主色'}>
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 flex-1">
              <GestureScope gesture={tool.gesture}>
                <ColorField value={c} onChange={(v) => change(i, v)} />
              </GestureScope>
            </div>
            {i > 0 && (
              <IconButton
                label={`拿掉顏色 ${i + 1}`}
                icon={<X className="size-4" aria-hidden="true" />}
                onClick={() =>
                  tool.edit((d) => {
                    d.colors.splice(i, 1);
                  })
                }
              />
            )}
          </div>
        </Field>
      ))}
      <Button
        disabled={colors.length >= MAX_COLORS}
        onClick={() =>
          tool.edit((d) => {
            d.colors.push('#ffffff');
          })
        }
      >
        <Plus className="size-4" aria-hidden="true" />
        加一個顏色
      </Button>
    </>
  );
}
function LookTab() {
  const outlined = tool.use((d) => d.outlined);
  const rim = tool.use((d) => d.rim);
  const shadow = tool.use((d) => d.shadow);
  const glow = tool.use((d) => d.glow);
  const layered = tool.use((d) => popGroup(d.kind) !== 'shape');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="顏色" persistKey="anime-fx:color">
        <Colors />
        {layered && (
          <p className="m-0 text-muted text-xs">
            主色是最大的一塊，顏色 2 是第二層或陰影，顏色 3 是點綴。
          </p>
        )}
        <F.Seg
          label="亮點"
          hint="圖案左上角的反光；有些圖案沒有。"
          {...F.on('gloss')}
          options={GLOSSES.map((value) => ({ value, label: GLOSS_LABEL[value] }))}
        />
        <F.Switch label="描邊" hint="背景和特效的顏色接近時打開。" {...F.on('outlined')} />
        {outlined && (
          <>
            <F.Color label="描邊的顏色" {...F.on('outline')} />
            <F.Slide label="描邊粗細" min={40} max={250} unit="%" {...F.on('outlineWidth')} />
          </>
        )}
      </Section>
      <Section title="白邊、影子與光暈" persistKey="anime-fx:depth">
        <F.Switch
          label="貼紙白邊"
          hint="整個特效外面包一圈，放在什麼背景上都看得清楚。"
          {...F.on('rim')}
        />
        {rim && (
          <>
            <F.Color label="白邊的顏色" {...F.on('rimColor')} />
            <F.Slide label="白邊的粗細" min={30} max={300} unit="%" {...F.on('rimWidth')} />
          </>
        )}
        <F.Switch label="影子" hint="往右下偏的一層平塗影子。" {...F.on('shadow')} />
        {shadow && (
          <>
            <F.Color label="影子的顏色" {...F.on('shadowColor')} />
            <F.Slide label="影子的濃度" min={5} max={100} unit="%" {...F.on('shadowAlpha')} />
            <F.Slide label="影子的距離" min={20} max={400} unit="%" {...F.on('shadowFar')} />
          </>
        )}
        <F.Switch
          label="光暈"
          hint="在深色背景上最明顯；GIF 沒有半透明，要光暈請匯出 WebP 或 APNG。"
          {...F.on('glow')}
        />
        {glow && (
          <>
            <F.Color label="光暈的顏色" {...F.on('glowColor')} />
            <F.Slide label="光暈的大小" min={20} max={400} unit="%" {...F.on('glowSize')} />
          </>
        )}
      </Section>
      <Section title="份量" persistKey="anime-fx:amount">
        <F.Slide label="數量" min={20} max={300} unit="%" {...F.on('amount')} />
        <F.Slide label="小圖案的大小" min={40} max={250} unit="%" {...F.on('size')} />
        <F.Slide label="散開的範圍" min={40} max={200} unit="%" {...F.on('spread')} />
      </Section>
    </div>
  );
}
function FrameTab() {
  const wide = tool.use((d) => WIDE.has(d.kind));
  const size = tool.use((d) => `${d.width}x${d.height}`);
  const preset = (SIZES as readonly string[]).includes(size);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時間" persistKey="anime-fx:time">
        <F.Num
          label="一輪幾秒"
          min={1}
          max={12}
          step={0.1}
          unit="秒"
          get={(d) => d.tenths / 10}
          set={(d, v) => {
            d.tenths = Math.round(v * 10);
          }}
        />
        <F.Seg
          label="抽格"
          hint="格數少，看起來更像手繪動畫。"
          {...F.on('steps')}
          options={STEPS.map((value) => ({ value, label: STEP_LABEL[value] }))}
        />
      </Section>
      <Section title="畫面" persistKey="anime-fx:frame">
        <F.Slide label="整體大小" min={20} max={250} unit="%" {...F.on('scale')} />
        {!wide && (
          <>
            <F.Slide label="左右位置" min={0} max={100} unit="%" {...F.on('x')} />
            <F.Slide label="上下位置" min={0} max={100} unit="%" {...F.on('y')} />
          </>
        )}
        <F.Pick
          label="尺寸"
          get={(d) => {
            const v = `${d.width}x${d.height}`;
            return (SIZES as readonly string[]).includes(v) ? v : 'other';
          }}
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
const NO_FRAME = { width: 1, height: 1, items: [] };
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const fonts = usePictureFonts(
    usesMark(d) && d.mark === 'text' && d.font.family ? [[d.font.family, d.font.weight]] : [],
    d.text,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好了要重畫
  const clip = useMemo((): PictureClip => {
    const fx = fxOf(d);
    const look = lookOf(d);
    return {
      width: d.width,
      height: d.height,
      duration: fx.seconds,
      loop: popLoops(fx),
      frame: () => NO_FRAME,
      render: (ctx, t) => paintPopFx(ctx, fx, look, stepped(t, d.steps)),
    };
  }, [d, fonts]);
  const playback = useClipPlayback(clip, clip.loop ? 0 : 0.4);
  const name = `${usesMark(d) ? markName(d.mark) : ''}${POP_LABEL[d.kind]}`;
  const reach = Math.min(d.width, d.height) * 0.4 * (d.scale / 100);
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="fx"
          items={[
            { value: 'fx', label: '特效', content: <FxTab /> },
            { value: 'look', label: '樣子', content: <LookTab /> },
            { value: 'frame', label: '畫面', content: <FrameTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${usesMark(d) ? (d.mark === 'text' ? d.text.trim() || '字' : popShapeName(d.mark)) : ''}${POP_LABEL[d.kind]}`}
                  playback={playback}
                  format="webp"
                  sequence
                  fps={d.steps === '0' ? 24 : Number(d.steps)}
                  fpsOptions={d.steps === '0' ? [12, 15, 20, 24, 30] : [Number(d.steps), 24]}
                  plays={clip.loop ? 0 : 1}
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
          label={`${S.name}：${name}`}
          testId="fx-canvas"
          surface="plain"
          defaultBackground={{ kind: 'dark' }}
        >
          {WIDE.has(d.kind) ? null : (
            <PictureHandles
              label="特效的位置"
              width={d.width}
              height={d.height}
              items={[
                {
                  id: 'fx',
                  label: '拖曳移動特效',
                  x: (d.x / 100) * d.width,
                  y: (d.y / 100) * d.height,
                  w: reach,
                  h: reach,
                },
              ]}
              selectedId={null}
              onSelect={() => {}}
              onMove={(_, x, y) =>
                tool.edit((v) => {
                  v.x = Math.round((x / v.width) * 100);
                  v.y = Math.round((y / v.height) * 100);
                })
              }
              gesture={tool.gesture}
            />
          )}
        </PictureMotionStage>
      }
    />
  );
}
