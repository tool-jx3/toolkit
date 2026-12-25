/** 左邊的設定：圖片、調整、消除、簽名、匯出 */
import { Eraser, FolderOpen, ImagePlus, RotateCcw, Star, Trash2, WandSparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AUTO_KINDS, developImage, type Look, PLAIN_LOOK } from '@/core/image/develop';
import {
  AnchorPicker,
  type AnchorValue,
  Button,
  type ExportContext,
  ExportPanel,
  type ExportSettings,
  Field,
  FileDrop,
  FontPicker,
  IconButton,
  Notice,
  Section,
  Segmented,
  Slider,
  TextInput,
  ThumbnailList,
  Toggle,
  useToast,
  useWebpSupport,
} from '@/ui';
import { ThumbButton } from '@/ui/ChibiFields';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { type ModelCache, ModelDownloadPanel } from '@/ui/ModelDownload';
import { SamplePicture } from '@/ui/SampleCover';
import { addFiles, keepThumbs, pickImages, removeImage, thumbOf } from './actions';
import { autoValues, useAdjust } from './adjust';
import { cancelErase, closeModel, eraseMarks, useErase } from './erase';
import { type Content, exportImages } from './exporting';
import { modelSpec } from './lama';
import {
  assets,
  currentItem,
  FIRST_LOOK,
  type firstSign,
  type Item,
  MAX_FAVORITES,
  type Method,
  newId,
  SIGN_EDGES,
  STRENGTHS,
  setSide,
  sideNow,
  step,
  tool,
  useSide,
} from './model';
import { PRESETS, samePreset } from './presets';
import samplePicture from './sample.webp';
import { sampleFiles } from './samples';
import { drawSign, signHeight } from './sign';
import {
  AUTO_HINT,
  AUTO_LABEL,
  EDGE_LABEL,
  LOOK_GROUPS,
  LOOK_HINT,
  LOOK_LABEL,
  S,
  STRENGTH_LABEL,
} from './strings';

const F = createDocFields(tool);
const COLUMN = 'flex min-w-0 flex-col gap-4';

/* ---------- 圖片 ---------- */

function useThumbs(items: readonly Item[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = items.map((v) => v.asset).join('|');
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 就是 items 用到的圖
  useEffect(() => {
    let alive = true;
    const used = new Set(items.map((v) => v.asset));
    keepThumbs(used);
    setUrls((p) => Object.fromEntries(Object.entries(p).filter(([id]) => used.has(id))));
    for (const id of used)
      void thumbOf(id).then((u) => {
        if (alive && u) setUrls((p) => (p[id] === u ? p : { ...p, [id]: u }));
      });
    return () => {
      alive = false;
    };
  }, [key]);
  return urls;
}

export function useAddImages() {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const add = async (make: () => Promise<readonly File[]> | readonly File[]) => {
    setBusy('讀取中…');
    try {
      const files = await make();
      if (!files.length) return;
      const r = await addFiles(files, (i, n) => n > 1 && setBusy(`讀取第 ${i + 1}／${n} 張…`));
      for (const title of r.problems) toast({ title, tone: r.added ? 'warning' : 'danger' });
    } finally {
      setBusy(null);
    }
  };
  return {
    busy,
    drop: (files: File[]) => add(() => files),
    samples: () => add(sampleFiles),
    folder: async () => {
      /* 先選好再顯示讀取中；取消就什麼都不做 */
      const files = await pickImages();
      if (files.length) await add(() => files);
    },
  };
}

export function AddImages({ big }: { big?: boolean }) {
  const { busy, drop, samples, folder } = useAddImages();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FileDrop
        multiple
        compact={!big}
        accept="image/*"
        filterByAccept={false}
        library="photo"
        icon={<ImagePlus />}
        label={S.drop}
        hint={S.dropHint}
        onFiles={drop}
      />
      {big ? null : (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<FolderOpen />} disabled={!!busy} onClick={() => void folder()}>
            選整個資料夾
          </Button>
          <Button
            size="sm"
            icon={<WandSparkles />}
            disabled={!!busy}
            onClick={() => void samples()}
          >
            用範例圖試試
          </Button>
        </div>
      )}
      {busy ? <Notice tone="progress">{busy}</Notice> : null}
      {big ? (
        <SamplePicture
          src={samplePicture}
          alt="調整好色彩、簽上名字的插圖"
          className="max-h-96 self-center"
        />
      ) : null}
    </div>
  );
}

export function ImagesTab() {
  const images = tool.use((d) => d.images);
  const current = useSide((s) => s.data.current);
  const urls = useThumbs(images);
  const working = useErase((s) => !!s.work);
  const selected = images.find((v) => v.id === current)?.id ?? images[0]?.id ?? null;
  return (
    <div className={COLUMN}>
      <Section title="加圖片" persistKey="illust-touchup:add">
        <AddImages />
      </Section>
      <Section title={`圖片（${images.length} 張）`} fixed>
        <ThumbnailList
          aria-label="放進來的圖片"
          empty="還沒有圖片。"
          minItemWidth={96}
          selectedId={selected}
          onSelect={(id) => setSide({ current: id })}
          onRemove={removeImage}
          removeDisabled={working}
          items={images.map((v) => ({
            id: v.id,
            name: v.name,
            image: urls[v.asset] ?? null,
            meta: `${v.width} × ${v.height}`,
            status: v.patches.length ? ('done' as const) : undefined,
            statusLabel: '消除過',
          }))}
        />
        {images.length > 1 ? (
          <Button
            size="sm"
            icon={<Trash2 />}
            className="self-start"
            disabled={working}
            onClick={() =>
              step((d) => {
                d.images = [];
              })
            }
          >
            全部拿掉
          </Button>
        ) : null}
        <p className="m-0 text-sm text-muted">調整和簽名所有圖共用一份，消除每張分開。</p>
      </Section>
    </div>
  );
}

/* ---------- 調整 ---------- */

const PRESET_SIDE = 112;
/** 縮圖：現在這張圖套上那一組數值 */
function usePresetThumb(look: Look) {
  const small = useAdjust((s) => s.small);
  return useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const { width: W, height: H } = ctx.canvas;
      ctx.clearRect(0, 0, W, H);
      if (!small) return;
      const k = Math.max(W / small.width, H / small.height);
      const [w, h] = [small.width * k, small.height * k];
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(small, (W - w) / 2, (H - h) / 2, w, h);
      const d = ctx.getImageData(0, 0, W, H);
      d.data.set(developImage(d.data, W, H, look));
      ctx.putImageData(d, 0, 0);
    },
    [small, look],
  );
}
function PresetButton({ name, look, pressed }: { name: string; look: Look; pressed: boolean }) {
  const draw = usePresetThumb(look);
  return (
    <ThumbButton
      label={name}
      draw={draw}
      width={PRESET_SIDE}
      height={PRESET_SIDE}
      pressed={pressed}
      onClick={() =>
        step((d) => {
          d.look = { ...look };
          d.auto = 'off';
        })
      }
    />
  );
}
const GRID = 'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 p-0';

function Favorites() {
  const list = useSide((s) => s.data.favorites);
  const look = tool.use((d) => d.look);
  const auto = tool.use((d) => d.auto);
  const [name, setName] = useState('');
  const save = () => {
    const title = name.trim() || `我的組合 ${list.length + 1}`;
    const rest = sideNow().favorites.filter((v) => v.name !== title);
    setSide({
      favorites: [...rest, { id: newId(), name: title, look: { ...tool.now().look } }].slice(
        -MAX_FAVORITES,
      ),
    });
    setName('');
  };
  return (
    <Section
      title="我的組合"
      description="把現在的滑桿存起來，下次按一下就套用。同名的會換掉。"
      persistKey="illust-touchup:mine"
    >
      <div className="flex min-w-0 items-end gap-2">
        <Field label="名稱" className="min-w-0 flex-1">
          <TextInput
            value={name}
            maxLength={20}
            placeholder={`我的組合 ${list.length + 1}`}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && save()}
          />
        </Field>
        <Button icon={<Star />} onClick={save}>
          存起來
        </Button>
      </div>
      {list.length ? (
        <ul className={GRID} aria-label="我的組合">
          {list.map((v) => (
            <li key={v.id} className="relative min-w-0">
              <PresetButton
                name={v.name}
                look={v.look}
                pressed={auto === 'off' && samePreset(look, v.look)}
              />
              <IconButton
                size="sm"
                variant="secondary"
                className="absolute top-1 right-1"
                label={`刪除「${v.name}」`}
                icon={<Trash2 />}
                onClick={() =>
                  setSide({ favorites: sideNow().favorites.filter((q) => q.id !== v.id) })
                }
              />
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}

export function AdjustTab() {
  const auto = tool.use((d) => d.auto);
  const look = tool.use((d) => d.look);
  const resting = auto !== 'off';
  return (
    <div className={COLUMN}>
      <Section title="自動補正" persistKey="illust-touchup:auto">
        <F.Seg
          label="樣子"
          hint={AUTO_HINT[auto]}
          options={(['off', ...AUTO_KINDS] as const).map((value) => ({
            value,
            label: AUTO_LABEL[value],
          }))}
          {...F.on('auto')}
        />
        {auto !== 'off' ? (
          <>
            <F.Slide
              label="補正的強度"
              min={0}
              max={100}
              get={(d) => (d.auto === 'off' ? 50 : d.amount[d.auto])}
              set={(d, v) => {
                if (d.auto !== 'off') d.amount[d.auto] = v;
              }}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  const v = autoValues(tool.now());
                  if (v)
                    step((d) => {
                      d.look = v;
                      d.auto = 'off';
                      d.strength = 'normal';
                    });
                }}
              >
                換成滑桿自己調
              </Button>
            </div>
          </>
        ) : null}
      </Section>
      <Section title="組合" persistKey="illust-touchup:presets">
        <ul className={GRID} aria-label="內建的組合">
          {PRESETS.map((v) => (
            <li key={v.id} className="min-w-0">
              <PresetButton
                name={v.name}
                look={v.look}
                pressed={!resting && samePreset(look, v.look)}
              />
            </li>
          ))}
        </ul>
        <F.Seg
          label="強弱"
          hint={resting ? '自動補正開著，這裡先不算。' : '下面的數值整組變淡或變濃。'}
          disabled={resting}
          options={STRENGTHS.map((value) => ({ value, label: STRENGTH_LABEL[value] }))}
          {...F.on('strength')}
        />
      </Section>
      {LOOK_GROUPS.map((g) => (
        <Section key={g.title} title={g.title} persistKey={`illust-touchup:${g.keys[0]}`}>
          {g.keys.map((k) => (
            <F.Slide
              key={k}
              label={LOOK_LABEL[k]}
              hint={LOOK_HINT[k]}
              min={k === 'glow' ? 0 : -100}
              max={100}
              disabled={resting}
              get={(d) => d.look[k]}
              set={(d, v) => {
                d.look[k] = v;
              }}
            />
          ))}
        </Section>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          icon={<RotateCcw />}
          disabled={resting}
          onClick={() =>
            step((d) => {
              d.look = { ...FIRST_LOOK };
              d.strength = 'normal';
            })
          }
        >
          回到一開始的數值
        </Button>
        <Button
          size="sm"
          disabled={resting}
          onClick={() =>
            step((d) => {
              d.look = { ...PLAIN_LOOK };
            })
          }
        >
          全部歸零
        </Button>
      </div>
      <Favorites />
    </div>
  );
}

/* ---------- 消除 ---------- */

export const methodOf = (chosen: Method | null, model: ModelCache): Method =>
  chosen ?? (model.state.status === 'ready' ? 'ai' : 'quick');

const methodNow = (model: ModelCache) => methodOf(sideNow().method, model);
/** 消掉塗的地方；沒成功的原因寫在按鈕下面 */
export async function eraseNow(model: ModelCache): Promise<void> {
  const item = currentItem();
  const method = methodNow(model);
  if (!item?.marks.length || useErase.getState().work) return;
  if (method === 'ai' && model.state.status !== 'ready') return;
  useErase.setState({ note: null });
  const r = await eraseMarks(item, { method, match: sideNow().match });
  if (r.ok) {
    if (!r.count)
      useErase.setState({ note: { tone: 'info', text: '塗的地方都擦掉了，沒有東西要消。' } });
    if (!r.stored) useErase.setState({ note: { tone: 'warning', text: S.notStored } });
  } else if (!r.cancelled) {
    useErase.setState({ note: { tone: 'danger', text: `沒有消掉：${r.error}` } });
    if (r.modelGone) void model.refresh();
  }
}

function Progress() {
  const work = useErase((s) => s.work);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!work) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [work]);
  if (!work) return null;
  const part = work.total > 1 ? `第 ${work.index}／${work.total} 塊` : '';
  const doing = work.opening ? '準備 AI 模型' : `消除中${part ? `，${part}` : ''}`;
  return (
    <Notice
      tone="progress"
      action={
        <Button size="sm" onClick={cancelErase}>
          取消
        </Button>
      }
    >
      <span data-testid="erase-progress">
        {doing}（{Math.max(0, Math.round((Date.now() - work.startedAt) / 1000))} 秒）
      </span>
    </Notice>
  );
}

export function EraseTab({ model, item }: { model: ModelCache; item: Item | null }) {
  const brush = useSide((s) => s.data.brush);
  const match = useSide((s) => s.data.match);
  const method = methodOf(
    useSide((s) => s.data.method),
    model,
  );
  const ready = method === 'quick' || model.state.status === 'ready';
  const note = useErase((s) => s.note);
  const work = useErase((s) => s.work);
  const backend = useErase((s) => s.backend);
  return (
    <div className={COLUMN}>
      <Section title="塗要消掉的東西" fixed>
        <Field label="粗細" hint="在圖上按右鍵拖曳，可以擦掉塗的。也可以按 [ 和 ] 改粗細。">
          <Slider min={2} max={200} value={brush} onChange={(v) => setSide({ brush: v })} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Eraser />}
            disabled={!item?.marks.length || !ready || !!work}
            onClick={() => void eraseNow(model)}
          >
            消掉塗的地方
          </Button>
          <Button
            disabled={!item?.marks.length || !!work}
            onClick={() =>
              step((d) => {
                const v = d.images.find((q) => q.id === item?.id);
                if (v) v.marks = [];
              })
            }
          >
            重塗
          </Button>
        </div>
        <Progress />
        {note && !work ? <Notice tone={note.tone}>{note.text}</Notice> : null}
        <p className="m-0 text-sm text-muted">
          要消的東西整個塗滿，再往外多塗一點。一次塗一小塊會比一次塗一大片乾淨；沒消好可以按復原，或再塗一次。
        </p>
        <Button
          size="sm"
          className="self-start"
          icon={<RotateCcw />}
          disabled={!item?.patches.length || !!work}
          onClick={() =>
            step((d) => {
              const v = d.images.find((q) => q.id === item?.id);
              if (v) v.patches = [];
            })
          }
        >
          這張的消除全部還原
        </Button>
      </Section>
      <Section title="怎麼補" persistKey="illust-touchup:method">
        <Field
          label="方法"
          hint={
            method === 'ai'
              ? '會照線條和畫風補畫。第一次要下載，之後不用網路。沒有顯示卡加速的電腦，一塊大約 10～30 秒。'
              : '拿旁邊的樣子拼過來，不用下載。天空、牆壁、漸層、布料很適合；線條、頭髮、臉會補不好，請用 AI。'
          }
        >
          <Segmented<Method>
            value={method}
            onValueChange={(v) => setSide({ method: v })}
            disabled={!!work}
            fullWidth
            options={[
              { value: 'quick', label: '快速補圖' },
              { value: 'ai', label: '動漫專用 AI' },
            ]}
          />
        </Field>
        <Field
          label="顏色融進旁邊"
          hint="補好的地方和旁邊有色差時，自動拉成一樣，不會浮一塊。"
          layout="inline"
        >
          <Toggle checked={match} onCheckedChange={(v) => setSide({ match: v })} />
        </Field>
        {method === 'ai' ? (
          <ModelDownloadPanel
            spec={modelSpec()}
            {...model}
            deleteDisabled={!!work}
            remove={async () => {
              closeModel();
              await model.remove();
            }}
            readyExtra={
              backend ? (
                <p className="m-0 text-xs text-muted">
                  {backend === 'webgpu' ? '用顯示卡算。' : '用處理器算。'}
                </p>
              ) : null
            }
          />
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 簽名 ---------- */

/** 九宮格：照簽名現在的大小貼到那一格，離邊留一點 */
function placeSign(v: AnchorValue): void {
  const item = currentItem();
  if (!item) return;
  const { sign } = tool.now();
  const high = signHeight(sign, item.width, item.height);
  const [w, h] =
    sign.kind === 'image' && sign.image
      ? [(high * sign.image.width) / sign.image.height, high]
      : [(drawSign({ ...sign, edge: 'none' }, high, null)?.width ?? 0) - high * 0.16, high];
  const gap = Math.min(item.width, item.height) * 0.03;
  const spot = (at: string, size: number, full: number) =>
    at === 'm' || at === 'c' ? 0.5 : (size / 2 + gap) / full;
  const x = spot(v[1]!, w, item.width);
  const y = spot(v[0]!, h, item.height);
  step((d) => {
    d.sign.x = Math.min(1, Math.max(0, v[1] === 'r' ? 1 - x : x));
    d.sign.y = Math.min(1, Math.max(0, v[0] === 'b' ? 1 - y : y));
  });
}

export function SignTab() {
  const on = tool.use((d) => d.sign.on);
  const kind = tool.use((d) => d.sign.kind);
  const edge = tool.use((d) => d.sign.edge);
  const font = tool.use((d) => d.sign.font);
  const text = tool.use((d) => d.sign.text);
  const image = tool.use((d) => d.sign.image);
  const tint = tool.use((d) => d.sign.tint);
  const at = <K extends keyof ReturnType<typeof firstSign>>(key: K) => ({
    get: (d: ReturnType<typeof tool.now>) => d.sign[key],
    set: (d: ReturnType<typeof tool.now>, v: ReturnType<typeof firstSign>[K]) => {
      d.sign[key] = v;
    },
  });
  return (
    <div className={COLUMN}>
      <Section title="簽名" fixed>
        <F.Switch label="加上簽名" {...at('on')} />
        {on ? (
          <>
            <F.Seg
              label="用什麼"
              options={[
                { value: 'text', label: '文字' },
                { value: 'image', label: '圖片' },
              ]}
              {...at('kind')}
            />
            {kind === 'text' ? (
              <F.Text label="寫什麼" maxLength={60} {...at('text')} />
            ) : (
              <>
                <DocImage
                  cutout
                  assets={assets}
                  value={image}
                  maxSide={1600}
                  label="拖放或貼上簽名圖"
                  onChange={(v) =>
                    step((d) => {
                      d.sign.image = v;
                    })
                  }
                />
                <F.Switch
                  label="白底當成透明"
                  hint="白紙上寫的簽名拍照或掃描後可以直接用。"
                  {...at('dropWhite')}
                />
                <F.Switch label="染成一個顏色" {...at('tint')} />
              </>
            )}
            {kind === 'text' || tint ? <F.Color label="顏色" {...at('color')} /> : null}
            <F.Slide label="大小" min={1} max={60} step={0.5} unit="%" {...at('size')} />
            <F.Slide label="不透明度" min={5} max={100} unit="%" {...at('opacity')} />
            <F.Slide label="轉一個角度" min={-90} max={90} unit="°" {...at('turn')} />
            <F.Seg
              label="邊緣"
              options={SIGN_EDGES.map((value) => ({ value, label: EDGE_LABEL[value] }))}
              {...at('edge')}
            />
            {edge !== 'none' ? <F.Color label="邊緣的顏色" {...at('edgeColor')} /> : null}
          </>
        ) : null}
      </Section>
      {on ? (
        <Section title="位置" persistKey="illust-touchup:place">
          <Field label="放在哪裡" hint="選一格，或直接在圖上拖。">
            <AnchorPicker value="" showLabel={false} onChange={placeSign} />
          </Field>
        </Section>
      ) : null}
      {on && kind === 'text' ? (
        <Section title="字型" persistKey="illust-touchup:font">
          <FontPicker
            value={font}
            previewText={text || 'my sign'}
            onChange={(v) =>
              tool.edit((d) => {
                d.sign.font = { ...v };
              })
            }
          />
        </Section>
      ) : null}
    </div>
  );
}

/* ---------- 匯出 ---------- */

export function OutputTab({ item }: { item: Item | null }) {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [scope, setScope] = useState<'one' | 'all'>('one');
  const [content, setContent] = useState<Content>('done');
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '畫質不變，保留透明。' },
      { id: 'jpg', label: 'JPG', description: '檔案小；透明的地方會變白。' },
      {
        id: 'webp',
        label: 'WebP',
        description: '檔案小，也保留透明。',
        disabled: !webp,
        disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
      },
    ],
    [webp],
  );
  const key = useMemo(() => ({ d, scope, content, id: item?.id }), [d, scope, content, item?.id]);
  if (!item) return <Notice>{S.noImage}</Notice>;
  const items = scope === 'all' ? d.images : [item];
  return (
    <ExportPanel
      formats={formats}
      defaultSettings={{ format: 'png', scale: 1 }}
      baseSize={{ width: item.width, height: item.height }}
      scaleOptions={[0.25, 0.5, 0.75, 1]}
      resetKey={key}
      headerShortcut
      extra={
        <>
          {d.images.length > 1 ? (
            <Field label="哪些圖">
              <Segmented
                value={scope}
                onValueChange={setScope}
                fullWidth
                options={[
                  { value: 'one', label: '這一張' },
                  { value: 'all', label: `全部 ${d.images.length} 張` },
                ]}
              />
            </Field>
          ) : null}
          <Field
            label="存什麼"
            hint={
              content === 'done'
                ? '消除、調整、簽名都有。'
                : '只有消掉東西，顏色和原圖一樣，也沒有簽名。'
            }
          >
            <Segmented<Content>
              value={content}
              onValueChange={setContent}
              fullWidth
              options={[
                { value: 'done', label: '完成的樣子' },
                { value: 'erased', label: '只有消除' },
              ]}
            />
          </Field>
          <p className="m-0 text-sm text-muted">
            存出來的是新的圖檔，不會帶著原圖裡的附加資料（例如 AI 繪圖的提示詞、拍照地點）。
          </p>
        </>
      }
      onExport={(set: ExportSettings, ctx: ExportContext) =>
        exportImages(tool.now(), items, content, set, ctx)
      }
    />
  );
}
