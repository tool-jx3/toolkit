/** 魔女結界：剪紙拼貼的異空間，一格一格抖。規格：docs/refactor/specs/witch-barrier.md */
import { useCallback, useDeferredValue, useMemo } from 'react';
import { drawPicture } from '@/core/vector';
import { createRandom, mix, polygon, shuffled, smooth } from '@/core/vector/kit';
import { type PropId, propShapes } from '@/core/vector/papercuts';
import { Button, Section, Tabs } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { barrierClip, DOODLES, paper } from './draw';
import {
  DOODLE_IDS,
  type DoodleId,
  LAYOUTS,
  PALETTES,
  PAPERS,
  type Paper,
  SIZES,
  THEMES,
  tool,
} from './model';
import { PROP_GROUPS, themeProps } from './props';
import {
  COLOR_LABEL,
  DOODLE_LABEL,
  LAYOUT_LABEL,
  PAPER_LABEL,
  S,
  SIZE_LABEL,
  THEME_LABEL,
} from './strings';

const F = createDocFields(tool);
const reroll = () =>
  tool.edit((d) => {
    d.seed = (d.seed % 99999) + 1;
  });

function SceneTab() {
  const layer = tool.use((d) => d.layer);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="結界" persistKey="barrier:scene">
        <F.Pick
          label="主題"
          get={(d) => d.theme}
          set={(d, v) => {
            d.theme = v;
            d.colors = [...PALETTES[v]];
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Seg
          label="用在哪裡"
          {...F.on('layer')}
          options={[
            { value: 'scene', label: '整張背景' },
            { value: 'frame', label: '透明的前景框' },
          ]}
        />
        {layer === 'scene' ? (
          <F.Pick
            label="空間"
            {...F.on('layout')}
            options={LAYOUTS.map((v) => ({ value: v, label: LAYOUT_LABEL[v] }))}
          />
        ) : null}
        <F.Pick
          label="尺寸"
          {...F.on('canvas')}
          options={SIZES.map((v) => ({ value: v, label: SIZE_LABEL[v] }))}
        />
        <Button variant="primary" onClick={reroll}>
          換一種排法
        </Button>
      </Section>
      <Section title="顏色" persistKey="barrier:colors">
        {COLOR_LABEL.map((label, i) => (
          <F.Color
            key={label}
            label={label}
            get={(d) => d.colors[i]!}
            set={(d, v) => {
              d.colors[i] = v;
            }}
          />
        ))}
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.colors = [...PALETTES[d.theme]];
            })
          }
        >
          改回這個主題的顏色
        </Button>
      </Section>
    </div>
  );
}
const THUMB = 96;
/** 有就拿掉、沒有就加上（照 all 的順序放） */
const toggled = <V extends string>(list: readonly V[], v: V, all: readonly V[]): V[] =>
  all.filter((x) => (x === v ? !list.includes(v) : list.includes(x)));
const ALL_PROPS = PROP_GROUPS.flatMap((g) => g.items.map((q) => q.id));
type Ctx2D = CanvasRenderingContext2D;

function PropGroups() {
  const props = tool.use((d) => d.props);
  const colors = useDeferredValue(tool.use((d) => d.colors));
  const draw = useCallback(
    (ctx: Ctx2D, id: PropId) => {
      const [base, a, b, c, k] = colors;
      drawPicture(
        ctx,
        {
          width: THUMB,
          height: THUMB,
          background: base,
          items: [
            {
              type: 'group',
              x: THUMB / 2,
              y: THUMB / 2,
              scale: 0.76,
              items: propShapes(id, { a, b, c, p: mix(base, '#ffffff', 0.82), k }),
            },
          ],
        },
        1,
      );
    },
    [colors],
  );
  return (
    <>
      {PROP_GROUPS.map((g) => {
        const ids = g.items.map((q) => q.id);
        const on = ids.filter((id) => props.includes(id)).length;
        return (
          <Section
            key={g.label}
            title={g.label}
            persistKey={`barrier:props:${g.label}`}
            defaultOpen={g === PROP_GROUPS[0]}
            summary={on ? `挑了 ${on} 種` : `${ids.length} 種`}
          >
            <ThumbToggles
              aria-label={g.label}
              values={props}
              onToggle={(id) =>
                tool.edit((d) => {
                  d.props = toggled(d.props, id, ALL_PROPS);
                })
              }
              draw={draw}
              size={THUMB}
              options={g.items.map((q) => ({ value: q.id, label: q.label }))}
            />
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.props = ALL_PROPS.filter((id) =>
                    ids.includes(id) ? on < ids.length : d.props.includes(id),
                  );
                })
              }
            >
              {on < ids.length ? '這一類全部選' : '這一類全部不選'}
            </Button>
          </Section>
        );
      })}
    </>
  );
}
function PickTab() {
  const source = tool.use((d) => d.source);
  const count = tool.use((d) => d.props.length);
  const papers = tool.use((d) => d.papers);
  const doodles = tool.use((d) => d.doodles);
  const colors = useDeferredValue(tool.use((d) => d.colors));
  const drawPaper = useCallback(
    (ctx: Ctx2D, v: Paper) => {
      const [base, a] = colors;
      ctx.fillStyle = paper(ctx, v, a, mix(a, base, 0.6), 22);
      ctx.fillRect(0, 0, THUMB, THUMB);
    },
    [colors],
  );
  const drawDoodle = useCallback(
    (ctx: Ctx2D, v: DoodleId) => {
      const [base, a] = colors;
      const q = DOODLES[v];
      const pts = q
        .pts(createRandom('thumb'))
        .map(([x, y]) => [(x * 0.34 + 0.5) * THUMB, (y * 0.34 + 0.5) * THUMB] as const);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, THUMB, THUMB);
      ctx.strokeStyle = a;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(q.soft ? smooth(pts) : polygon(pts, false)));
    },
    [colors],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="剪紙" persistKey="barrier:source">
        <F.Seg
          label="用哪些"
          get={(d) => d.source}
          set={(d, v) => {
            d.source = v;
            if (v === 'pick' && !d.props.length) d.props = themeProps(d.theme);
          }}
          options={[
            { value: 'theme', label: '主題的' },
            { value: 'pick', label: '自己挑' },
          ]}
        />
        {source === 'pick' ? (
          <>
            <p className="text-sm text-fg-muted" data-testid="barrier-count">
              {count ? `挑了 ${count} 種` : '一種都沒挑，畫面上不會有剪紙。'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() =>
                  tool.edit((d) => {
                    d.props = themeProps(d.theme);
                  })
                }
              >
                換成主題的
              </Button>
              <Button
                data-testid="barrier-random"
                onClick={() =>
                  tool.edit((d) => {
                    d.seed = (d.seed % 99999) + 1;
                    const got = shuffled(ALL_PROPS, createRandom(`pick-${d.seed}`)).slice(0, 14);
                    d.props = ALL_PROPS.filter((id) => got.includes(id));
                  })
                }
              >
                隨機挑 14 種
              </Button>
              <Button
                disabled={!count}
                onClick={() =>
                  tool.edit((d) => {
                    d.props = [];
                  })
                }
              >
                全部不選
              </Button>
            </div>
          </>
        ) : null}
      </Section>
      {source === 'pick' ? <PropGroups /> : null}
      <Section title="花紋紙" persistKey="barrier:papers" summary={`${papers.length} 種`}>
        <ThumbToggles
          aria-label="花紋紙"
          values={papers}
          onToggle={(v) =>
            tool.edit((d) => {
              const next = toggled(d.papers, v, PAPERS);
              /* 至少留一種 */
              if (next.length) d.papers = next;
            })
          }
          draw={drawPaper}
          size={THUMB}
          options={PAPERS.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
        />
      </Section>
      <Section title="蠟筆塗鴉" persistKey="barrier:doodles" summary={`${doodles.length} 種`}>
        <ThumbToggles
          aria-label="蠟筆塗鴉"
          values={doodles}
          onToggle={(v) =>
            tool.edit((d) => {
              d.doodles = toggled(d.doodles, v, DOODLE_IDS);
            })
          }
          draw={drawDoodle}
          size={THUMB}
          options={DOODLE_IDS.map((v) => ({ value: v, label: DOODLE_LABEL[v] }))}
        />
      </Section>
    </div>
  );
}
function DetailTab() {
  const layer = tool.use((d) => d.layer);
  const boil = tool.use((d) => d.boil);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="剪紙" persistKey="barrier:cut">
        <F.Slide label="數量" min={20} max={200} unit="%" {...F.on('amount')} />
        <F.Slide label="大小" min={50} max={200} unit="%" {...F.on('size')} />
        <F.Slide
          label="中間留空"
          hint="立繪站在中間時留大一點。"
          min={0}
          max={80}
          unit="%"
          {...F.on('clear')}
        />
        <F.Slide label="蠟筆塗鴉" min={0} max={200} unit="%" {...F.on('scribble')} />
        {layer === 'scene' ? (
          <F.Slide label="四周變暗" min={0} max={100} unit="%" {...F.on('gloom')} />
        ) : null}
        <F.Text
          label="魔女文字"
          hint="英文字母與數字；空著就不貼紙條。"
          maxLength={80}
          {...F.on('runes')}
        />
      </Section>
      <Section title="抖動" persistKey="barrier:boil">
        <F.Slide label="幅度" hint="0 就完全不動。" min={0} max={100} unit="%" {...F.on('boil')} />
        {boil ? (
          <>
            <F.Slide label="一秒換幾次" min={2} max={12} unit="次" {...F.on('rate')} />
            <F.Slide label="一輪" min={1} max={6} unit="秒" {...F.on('seconds')} />
          </>
        ) : null}
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const clip = useMemo(() => barrierClip(d), [d]);
  const playback = useClipPlayback(clip);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="scene"
          items={[
            { value: 'scene', label: '結界', content: <SceneTab /> },
            { value: 'pick', label: '元素', content: <PickTab /> },
            { value: 'detail', label: '細節', content: <DetailTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${THEME_LABEL[d.theme]}`}
                  playback={playback}
                  format="webp"
                  fps={d.rate}
                  fpsOptions={[d.rate]}
                />
              ),
            },
          ]}
        />
      }
      preview={
        /* 整個畫面的動畫，不是一張紙 */
        <PictureMotionStage
          clip={clip}
          playback={playback}
          label={`${S.name}預覽`}
          testId="barrier-canvas"
          surface="plain"
        />
      }
    />
  );
}
