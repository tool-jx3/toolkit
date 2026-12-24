/** 「會動的地方」：加一個、清單、選到的那一個的設定 */
import { Copy, Dices, Eraser, FlipHorizontal2, Pipette, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Field, FieldRow, IconButton, LayerList, Notice, Section, Slider } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { FileDrop } from '@/ui/ImageDrop';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { useToast } from '@/ui/Toast';
import { KIND, KINDS, type Kind, PICKS, paramsOf } from './kinds';
import {
  assets,
  type CineDoc,
  MAX_SIDE,
  MAX_SPOTS,
  mirrored,
  newSpot,
  type Spot,
  tool,
  twin,
} from './model';
import { type Mode, PICK_LABEL, S } from './strings';
import { kindThumb, THUMB_W } from './thumbs';

const F = createDocFields(tool);
const MAX_FILM = 200e6;
/** 有隨機的排法 */
const RANDOM: readonly Kind[] = [
  'rain',
  'fall',
  'steam',
  'blink',
  'sway',
  'fire',
  'light',
  'twinkle',
];

export interface SpotTools {
  /** 選到的那一個 */
  spot: Spot | null;
  select: (id: string) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  /** 挑顏色時要寫進哪裡 */
  pickColor: (to: 'pick' | 'color') => void;
  brush: number;
  setBrush: (v: number) => void;
}

function AddSpot({ select, setMode }: SpotTools) {
  const full = tool.use((d) => d.spots.length >= MAX_SPOTS);
  if (full) return <Notice tone="warning">最多 {MAX_SPOTS} 個，先刪掉不要的。</Notice>;
  return (
    <ThumbToggles<Kind>
      aria-label="加一個會動的地方"
      options={KINDS.map((value) => ({ value, label: KIND[value].name }))}
      values={[]}
      dim={false}
      size={THUMB_W}
      minItemWidth={92}
      animate="hover"
      period={2}
      draw={kindThumb}
      onToggle={(kind) => {
        const s = newSpot(kind);
        tool.edit((d) => {
          d.spots.push(s);
        });
        select(s.id);
        setMode(KIND[kind].area === 'shape' ? 'lasso' : 'adjust');
      }}
    />
  );
}

function SpotList({ spot, select }: SpotTools) {
  const spots = tool.use((d) => d.spots);
  return (
    <LayerList
      aria-label="會動的地方"
      items={spots.map((s) => ({ id: s.id, name: s.name || KIND[s.kind].name, visible: s.on }))}
      mode="drop"
      compact
      thumbSize={{ width: 0, height: 0 }}
      selectedId={spot?.id ?? null}
      onSelect={select}
      empty={<p className="m-0 text-sm text-muted">{S.empty}</p>}
      onVisibleChange={(id, on) =>
        tool.edit((d) => {
          const s = d.spots.find((v) => v.id === id);
          if (s) s.on = on;
        })
      }
      onMove={(a, b) =>
        tool.edit((d) => {
          const [x] = d.spots.splice(a, 1);
          if (x) d.spots.splice(b, 0, x);
        })
      }
      renderActions={(item, i) => (
        <IconButton
          size="sm"
          label={`刪掉「${item.name}」`}
          icon={<Trash2 />}
          onClick={() => {
            if (item.id === spot?.id) select((spots[i + 1] ?? spots[i - 1])?.id ?? '');
            tool.edit((d) => {
              d.spots = d.spots.filter((v) => v.id !== item.id);
            });
          }}
        />
      )}
    />
  );
}

const FilmDrop = ({ spot, busy, error }: { spot: Spot; busy: number | null; error: string }) => {
  const toast = useToast();
  return (
    <Field label="影片或動圖">
      <div className="flex min-w-0 flex-col gap-2">
        <FileDrop
          compact
          accept="video/*,image/gif,image/webp,image/png,image/apng"
          label="把影片拖到這裡"
          aria-label="電視裡的影片"
          hint="MP4、WebM、GIF 都可以。沒有聲音。"
          mine={false}
          onFiles={async ([file]) => {
            if (!file) return;
            if (file.size > MAX_FILM) {
              toast({ title: '影片太大，請先剪成 200 MB 以下', tone: 'warning' });
              return;
            }
            const r = await assets.add(file);
            tool.edit((d) => {
              const s = d.spots.find((v) => v.id === spot.id);
              if (s) s.film = { id: r.id, name: file.name };
            });
            if (!r.persisted)
              toast({ title: '這段影片沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
          }}
        />
        {spot.film ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{spot.film.name}</span>
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  const s = d.spots.find((v) => v.id === spot.id);
                  if (s) s.film = null;
                })
              }
            >
              拿掉
            </Button>
          </div>
        ) : (
          <p className="m-0 text-sm text-muted">還沒放影片，先顯示雜訊。</p>
        )}
        {busy !== null ? (
          <Notice tone="progress">準備影片 {Math.round(busy * 100)}%</Notice>
        ) : error ? (
          <Notice tone="danger">{error}</Notice>
        ) : null}
      </div>
    </Field>
  );
};

export function SpotPanel({
  busy,
  error,
  ...tools
}: SpotTools & { busy: number | null; error: string }) {
  const { spot, select, setMode, mode, brush, setBrush, pickColor } = tools;
  const [adding, setAdding] = useState(false);
  const none = tool.use((d) => !d.spots.length);
  const full = tool.use((d) => d.spots.length >= MAX_SPOTS);
  const image = tool.use((d) => d.image);
  /** 選到的那一個的某一項；剛被刪掉時用 spot 自己的 */
  const on = <K extends keyof Spot>(k: K) => ({
    get: (d: CineDoc): Spot[K] => (d.spots.find((v) => v.id === spot?.id) ?? spot!)[k],
    set: (d: CineDoc, v: Spot[K]) => {
      const s = d.spots.find((q) => q.id === spot?.id);
      if (s) s[k] = v;
    },
  });
  const change = (fn: (s: Spot) => void) =>
    tool.edit((d) => {
      const s = d.spots.find((v) => v.id === spot?.id);
      if (s) fn(s);
    });
  const copy = (make: (s: Spot) => Spot) => {
    const s = make(spot!);
    tool.edit((d) => {
      d.spots.splice(d.spots.findIndex((v) => v.id === spot!.id) + 1, 0, s);
    });
    select(s.id);
    setMode('adjust');
  };
  const spec = spot ? KIND[spot.kind] : null;
  const wrongSize =
    !!spot &&
    !!image &&
    [spot.shut, spot.half].some(
      (v) => v && Math.abs(v.width / v.height - image.width / image.height) > 0.01,
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="加一個"
        description="選好之後，在圖上拖著圈出範圍。"
        open={adding || none}
        onOpenChange={setAdding}
      >
        <AddSpot
          {...tools}
          select={(id) => {
            select(id);
            setAdding(false);
          }}
        />
      </Section>
      <Section title="會動的地方" description="排在下面的畫在上面。" persistKey="cinemagraph:list">
        <SpotList {...tools} />
      </Section>
      {spot && spec ? (
        <>
          <Section title={`「${spot.name || spec.name}」的動作`} persistKey="cinemagraph:motion">
            <p className="m-0 text-sm text-muted">{spec.lead}</p>
            {spec.styles ? (
              <F.Pick
                label={spot.kind === 'screen' ? '播什麼' : '樣子'}
                {...on('style')}
                options={spec.styles}
                testId="cine-style"
              />
            ) : null}
            {spot.kind === 'screen' && spot.style === 'film' ? (
              <FilmDrop spot={spot} busy={busy} error={error} />
            ) : null}
            {spot.kind === 'screen' && spot.style === 'image' ? (
              <Field label="圖片">
                <DocImage
                  assets={assets}
                  value={spot.picture}
                  maxSide={1280}
                  onChange={(v) =>
                    change((s) => {
                      s.picture = v;
                    })
                  }
                />
              </Field>
            ) : null}
            {spot.kind === 'blink' && spot.style === 'image' ? (
              <>
                {(['shut', 'half'] as const).map((k) => (
                  <Field
                    key={k}
                    label={k === 'shut' ? '閉眼的圖' : '半閉的圖（可以不放）'}
                    hint={k === 'shut' ? '和原圖一樣大、其他地方一樣的差分。' : undefined}
                  >
                    <DocImage
                      assets={assets}
                      value={spot[k]}
                      maxSide={MAX_SIDE}
                      onChange={(v) =>
                        change((s) => {
                          s[k] = v;
                        })
                      }
                    />
                  </Field>
                ))}
                {wrongSize ? (
                  <Notice tone="warning">這張圖和原圖的比例不一樣，眼睛的位置會跑掉。</Notice>
                ) : null}
              </>
            ) : null}
            {paramsOf(spot.kind, spot.style).map((p) => (
              <F.Slide
                key={p.key}
                label={p.label}
                hint={p.hint}
                min={p.min}
                max={p.max}
                step={p.step}
                unit={p.unit}
                get={(d) => (d.spots.find((v) => v.id === spot.id) ?? spot).n[p.key] ?? p.def}
                set={(d, v) => {
                  const s = d.spots.find((q) => q.id === spot.id);
                  if (s) s.n[p.key] = v;
                }}
              />
            ))}
            {spec.color &&
            (spot.kind !== 'screen' || spot.style === 'wave') &&
            (spot.kind !== 'blink' || spot.style === 'draw') ? (
              <>
                {spec.color.auto ? (
                  <F.Switch label={`${spec.color.label}自動配`} {...on('auto')} />
                ) : null}
                {spot.auto ? null : (
                  <FieldRow columns={2}>
                    <F.Color label={spec.color.label} {...on('color')} />
                    {spot.kind === 'blink' ? (
                      <Button
                        className="self-end"
                        icon={<Pipette />}
                        pressed={mode === 'color'}
                        onClick={() => pickColor('color')}
                      >
                        從圖上挑
                      </Button>
                    ) : null}
                  </FieldRow>
                )}
              </>
            ) : null}
            {spec.color2 && spot.style === 'draw' ? (
              <>
                {spec.color2.auto ? (
                  <F.Switch label={`${spec.color2.label}自動配`} {...on('auto2')} />
                ) : null}
                {spot.auto2 ? null : <F.Color label={spec.color2.label} {...on('color2')} />}
              </>
            ) : null}
            {spot.kind === 'screen' ? <F.Switch label="左右相反" {...on('flip')} /> : null}
            <div className="flex flex-wrap gap-2">
              {RANDOM.includes(spot.kind) ? (
                <Button
                  size="sm"
                  icon={<Dices />}
                  onClick={() =>
                    change((s) => {
                      s.seed = (s.seed % 99999) + 1;
                    })
                  }
                >
                  換一種排法
                </Button>
              ) : null}
              <Button size="sm" icon={<Copy />} disabled={full} onClick={() => copy(twin)}>
                再做一個一樣的
              </Button>
              {spot.kind === 'screen' ? (
                <Button
                  size="sm"
                  icon={<FlipHorizontal2 />}
                  disabled={full}
                  onClick={() => copy(mirrored)}
                >
                  做玻璃上的倒影
                </Button>
              ) : null}
            </div>
          </Section>
          <Section title="範圍" persistKey="cinemagraph:area">
            {spec.area === 'shape' ? (
              <F.Pick
                label="哪些地方會動"
                hint="例如窗外比窗框暗，選「只有暗的地方」就不用沿著窗框圈。"
                {...on('pick')}
                options={PICKS.map((value) => ({ value, label: PICK_LABEL[value] }))}
                testId="cine-pick"
              />
            ) : null}
            {spec.area === 'shape' && spot.pick !== 'all' ? (
              <>
                {spot.pick === 'like' || spot.pick === 'unlike' ? (
                  <FieldRow columns={2}>
                    <F.Color label="哪個顏色" {...on('pickColor')} />
                    <Button
                      className="self-end"
                      icon={<Pipette />}
                      pressed={mode === 'color'}
                      onClick={() => pickColor('pick')}
                    >
                      從圖上挑
                    </Button>
                  </FieldRow>
                ) : null}
                <F.Slide label="挑多少" unit="%" min={0} max={100} {...on('pickLevel')} />
              </>
            ) : null}
            <F.Slide
              label="邊緣多柔"
              hint="越大，會動和不會動的地方接得越順。"
              min={0}
              max={100}
              {...on('soft')}
            />
            {spec.area === 'shape' ? <F.Switch label="轉角圓滑" {...on('round')} /> : null}
            <Field label="筆的粗細" hint="「補上」「擦掉」用的筆。">
              <Slider value={brush} min={0.4} max={20} step={0.2} unit="%" onChange={setBrush} />
            </Field>
            <Button
              icon={<Eraser />}
              disabled={!spot.strokes.length}
              onClick={() =>
                change((s) => {
                  s.strokes = [];
                })
              }
            >
              清掉補上與擦掉的地方
            </Button>
            <F.Text label="名字" maxLength={30} {...on('name')} />
          </Section>
        </>
      ) : null}
    </div>
  );
}
