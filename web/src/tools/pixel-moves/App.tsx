/** 像素招式：按鈕、清單、開關用像素畫的必殺技完成自己的工作。規格：docs/refactor/specs/pixel-moves.md */
import { Plus, Trash2 } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { loadBundledFont } from '@/core/fonts/bundled';
import { Button, Field, IconButton, Section, Select } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { moveClip, pixelSheet, stageOf } from './clip';
import { buildHtml, htmlFileName, mountHere, playConfig, playCss, titleOf } from './exportHtml';
import { DOTS, GROUNDS, type MovesDoc, now, THEMES, tool } from './model';
import { FORMS, MOVE_IDS, RAMPS, SAMPLES, sample } from './rules';
import { GROUND_LABEL, RAMP_LABEL, S, THEME_LABEL } from './strings';
import type { MoveData, MoveId } from './types';

const F = createDocFields(tool);
/** 綁到現在這一招的一個欄位 */
const on = <K extends keyof MoveData>(k: K) => ({
  get: (d: MovesDoc) => now(d)[k],
  set: (d: MovesDoc, v: MoveData[K]) => {
    now(d)[k] = v;
  },
});
const THUMB = { lead: 0.4, tail: 0.6 };

function MoveTab({ ready }: { ready: boolean }) {
  const move = tool.use((d) => d.move);
  const theme = tool.use((d) => d.theme);
  /* 縮圖一招一張，演到要停的地方；換深淺或字型載好才重做 */
  const stages = useMemo(() => {
    void ready;
    const made = new Map<MoveId, { draw: (ctx: CanvasRenderingContext2D, k: number) => void }>();
    return (id: MoveId) => {
      let s = made.get(id);
      if (!s) {
        const look = { theme, ground: 'page', color: '', bar: false } as const;
        const st = stageOf(look, id, sample(id), THUMB);
        const show = pixelSheet(st.K.W, st.K.H, st.K.data);
        s = {
          draw(ctx, k) {
            st.paint(
              k === STILL ? THUMB.lead + (STILL_AT[id] * st.plan.ms) / 1000 : k * st.duration,
            );
            show(ctx, ctx.canvas.width, ctx.canvas.height);
          },
        };
        made.set(id, s);
      }
      return s;
    };
  }, [theme, ready]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: MoveId, k: number) => stages(id).draw(ctx, k),
    [stages],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="選一招" persistKey="pixel-moves:move">
        <ThumbChoice
          aria-label="招式"
          options={MOVE_IDS.map((id) => ({
            value: id,
            label: FORMS[id].label,
            description: FORMS[id].about,
          }))}
          value={move}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.move = v;
            })
          }
          draw={draw}
          thumbWidth={320}
          thumbHeight={146}
          minItemWidth={128}
          stillTime={STILL}
          fps={20}
          frames={80}
        />
      </Section>
    </div>
  );
}
/** 縮圖靜止時的那一格（占整招的比例） */
const STILL = -1;
const STILL_AT: Record<MoveId, number> = {
  beam: 0.55,
  bolt: 0.35,
  sunburst: 0.55,
  ward: 0.42,
  status: 0.6,
  poison: 0.55,
  claw: 0.42,
  steel: 0.42,
  drain: 0.6,
  mind: 0.5,
  tide: 0.8,
  dig: 0.55,
  ghost: 0.42,
  decoy: 0.5,
};

function ItemsSection({ move }: { move: MoveId }) {
  const form = FORMS[move].items;
  const items = tool.use((d) => now(d).items);
  const pick = tool.use((d) => now(d).pick);
  const box = useRef<HTMLDivElement>(null);
  if (!form) return null;
  const field = (i: number, k: 'text' | 'note') => ({
    get: (d: MovesDoc) => now(d).items[i]?.[k] ?? '',
    set: (d: MovesDoc, v: string) => {
      const x = now(d).items[i];
      if (x) x[k] = v;
    },
  });
  return (
    <Section title={form.label} persistKey="pixel-moves:items">
      <div ref={box} className="flex min-w-0 flex-col gap-3">
        {items.map((_, i) => {
          const tag = form.fixed ? form.fixed[i] : `${i + 1}`;
          const free = !form.fixed && items.length > form.min;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: 項目沒有自己的 id，欄位的值都從文件讀
            <div key={i} className="flex min-w-0 items-end gap-2">
              <div
                className={`grid min-w-0 flex-1 gap-2 ${form.note && !form.noteRows ? (form.noteMax > 12 ? 'grid-cols-[2fr_3fr]' : 'grid-cols-[3fr_2fr]') : ''}`}
              >
                <F.Text
                  label={form.fixed?.length === 1 ? form.text : `${tag}：${form.text}`}
                  maxLength={form.textMax}
                  testId={`moves-item-${i}`}
                  {...field(i, 'text')}
                />
                {form.note ? (
                  <F.Text
                    label={form.noteRows ? `${tag}：${form.note}` : form.note}
                    maxLength={form.noteMax}
                    rows={form.noteRows}
                    {...field(i, 'note')}
                  />
                ) : null}
              </div>
              {free ? (
                <IconButton
                  label={`拿掉第 ${i + 1} 項`}
                  icon={<Trash2 />}
                  onClick={() =>
                    tool.edit((d) => {
                      const m = now(d);
                      m.items.splice(i, 1);
                      if (m.pick > i || m.pick >= m.items.length) m.pick = Math.max(0, m.pick - 1);
                    })
                  }
                />
              ) : null}
            </div>
          );
        })}
      </div>
      {!form.fixed && items.length < form.max ? (
        <Button
          icon={<Plus />}
          onClick={() => {
            tool.edit((d) => void now(d).items.push({ text: '', note: '' }));
            requestAnimationFrame(() =>
              box.current
                ?.querySelector<HTMLInputElement>(`[data-testid="moves-item-${items.length}"]`)
                ?.focus(),
            );
          }}
        >
          加一項
        </Button>
      ) : null}
      {form.pick ? (
        <Field label={form.pick}>
          <Select
            value={String(Math.min(pick, items.length - 1))}
            onValueChange={(v) =>
              tool.edit((d) => {
                now(d).pick = Number(v);
              })
            }
            options={items.map((x, i) => ({
              value: String(i),
              label: x.text.trim() || form.fixed?.[i] || `第 ${i + 1} 項`,
            }))}
            data-testid="moves-pick"
          />
        </Field>
      ) : null}
    </Section>
  );
}
function ContentTab() {
  const move = tool.use((d) => d.move);
  const form = FORMS[move];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="範例" persistKey="pixel-moves:samples">
        <div className="flex flex-wrap gap-2">
          {SAMPLES[move].map((x, i) => (
            <Button
              key={x.name}
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.data[move] = sample(move, i);
                })
              }
            >
              {x.name}
            </Button>
          ))}
        </div>
        <p className="m-0 text-sm text-muted">會換掉這一招的內容；可以復原。</p>
      </Section>
      <Section key={`${move}-fields`} title={form.label} persistKey="pixel-moves:fields">
        {form.fields.map((f) =>
          f.kind === 'text' ? (
            <F.Text
              key={f.label}
              label={f.label}
              hint={f.hint}
              maxLength={f.max}
              testId={`moves-${f.key}`}
              {...on(f.key)}
            />
          ) : f.kind === 'num' ? (
            <F.Num
              key={f.label}
              label={f.label}
              hint={f.hint}
              unit={f.unit}
              min={f.min}
              max={f.max}
              step={f.step}
              {...on(f.key)}
            />
          ) : (
            <F.Switch
              key={f.label}
              label={f.label}
              hint={f.hint}
              get={(d) => !!now(d)[f.key]}
              set={(d, v) => {
                now(d)[f.key] = v ? 1 : 0;
              }}
            />
          ),
        )}
      </Section>
      <ItemsSection key={`${move}-items`} move={move} />
      <Section key={`${move}-says`} title="訊息列" persistKey="pixel-moves:says">
        <p className="m-0 text-sm text-muted">
          {form.words.map((w) => `{${w}}`).join('、')} 會換成上面填的內容。
        </p>
        {form.says.map((label, i) => (
          <F.Text
            key={label}
            label={label}
            maxLength={40}
            testId={`moves-say-${i}`}
            get={(d) => now(d).says[i] ?? ''}
            set={(d, v) => {
              now(d).says[i] = v;
            }}
          />
        ))}
      </Section>
    </div>
  );
}
function LookTab() {
  const move = tool.use((d) => d.move);
  const ground = tool.use((d) => d.ground);
  const form = FORMS[move];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="顏色" persistKey="pixel-moves:color">
        <F.Seg
          label="深淺"
          {...F.on('theme')}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Seg
          label="背景"
          hint={move === 'claw' ? '暗爪會把整個畫面換成黑夜，天黑之後不透明。' : undefined}
          {...F.on('ground')}
          options={GROUNDS.map((v) => ({ value: v, label: GROUND_LABEL[v] }))}
        />
        {ground === 'color' ? <F.Color label="背景的顏色" {...F.on('color')} /> : null}
        {form.hue ? <F.Color label={`${form.hue}的顏色`} {...on('hue')} /> : null}
        {form.ramp ? (
          <F.Pick
            label="特效的顏色"
            {...on('ramp')}
            options={RAMPS.map((v) => ({ value: v, label: RAMP_LABEL[v] }))}
          />
        ) : null}
      </Section>
      <Section title="畫面與時間" persistKey="pixel-moves:time">
        <F.Switch label="訊息列" {...F.on('bar')} />
        <F.Seg
          label="一個點多大"
          {...F.on('dot')}
          options={DOTS.map((v) => ({ value: v, label: `${v} px` }))}
        />
        <F.Slide label="開始前停" unit="秒" min={0} max={5} step={0.1} {...F.on('lead')} />
        <F.Slide label="結束後停" unit="秒" min={0} max={10} step={0.1} {...F.on('tail')} />
      </Section>
      <Section title="給玩家的 HTML" persistKey="pixel-moves:play">
        <F.Switch label="聲音" hint="玩家按下去才會響；動畫檔沒有聲音。" {...F.on('sound')} />
      </Section>
    </div>
  );
}

export function App() {
  const d: MovesDoc = useDeferredValue(tool.use((v) => v));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void loadBundledFont('cubic-11').then(() => setReady(true));
  }, []);
  const clip = useMemo(() => {
    void ready;
    return moveClip(d);
  }, [d, ready]);
  const config = useMemo(() => {
    void ready;
    return playConfig(d);
  }, [d, ready]);
  const { theme, ground, color, bar } = d;
  const css = useMemo(() => playCss({ theme, ground, color, bar }), [theme, ground, color, bar]);
  const build = useCallback(async () => {
    await loadBundledFont('cubic-11');
    return buildHtml(tool.now());
  }, []);
  return (
    <PictureToolShell
      tool={tool}
      id="moves"
      name={S.name}
      title={titleOf(d)}
      usage={S.usage}
      tabs={[
        { value: 'move', label: '招式', content: <MoveTab ready={ready} /> },
        { value: 'content', label: '內容', content: <ContentTab /> },
        { value: 'look', label: '外觀', content: <LookTab /> },
      ]}
      start="motion"
      below={FORMS[d.move].about}
      play={{
        config,
        css,
        mount: mountHere,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能自己按，手機也可以，有聲音。',
      }}
      motion={{
        label: '動畫',
        clip,
        fps: 20,
        fpsOptions: [10, 20, 25, 30],
        scaleOptions: [1, 2],
        gap: 0.6,
      }}
    />
  );
}
