/** X 橫幅預覽與裁切。規格：docs/refactor/specs/x-banner.md */
import { Plus, WandSparkles } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmap } from '@/core/assets';
import { type Picture, type PictureFormat, pictureBlob } from '@/core/vector';
import {
  Button,
  ExportPanel,
  Field,
  Notice,
  Section,
  Segmented,
  Select,
  Tabs,
  Toggle,
  useWebpSupport,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ItemListEditor } from '@/ui/ItemListEditor';
import { PictureHandles } from '@/ui/PictureHandles';
import {
  type Avatar,
  bannerPicture,
  comparePicture,
  editPicture,
  guidePicture,
  makeSource,
  PHONE,
  phonePicture,
  type Source,
  sampleArt,
  WEB,
  webPicture,
} from './art';
import {
  avoidZones,
  type Box,
  canvasOf,
  clampPlace,
  fullZoom,
  gapOf,
  imageBox,
  type Mark,
  type MarkReport,
  markBox,
  type Place,
  reportMark,
  seenOf,
  startPlace,
  VIEW,
  ZOOM,
  zonesOf,
} from './logic';
import { assets, type BannerDoc, FILLS, imageIds, initial, MAX_MARKS, newId, tool } from './model';
import { PanLayer } from './PanLayer';
import {
  CAMERA_LABEL,
  FILL_LABEL,
  FRAME_LABEL,
  S,
  SHAPE_LABEL,
  TARGET_FILE,
  TARGET_LABEL,
  type Target,
  ZONE_LABEL,
} from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((v) => ({ value: v, label: m[v] }));
const PRESET_MARKS = ['臉', 'Logo', '標題'];
type View = 'edit' | 'phone' | 'web';

/** 圖的位置只從這裡改，才不會整張跑到畫面外 */
const setPlace = (img: Source, change: (p: Place) => Place) =>
  tool.edit((d) => {
    d.place = clampPlace(img, change(d.place));
  });

function ImageTab() {
  const image = tool.use((d) => d.image);
  const frame = tool.use((d) => d.frame);
  const fill = tool.use((d) => d.fill);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="橫幅的圖" persistKey="x-banner:image">
        <DocImage
          library="photo"
          assets={assets}
          value={image}
          maxSide={4000}
          onChange={(v) =>
            tool.edit((d) => {
              const f = initial();
              d.image = v;
              d.place = v ? startPlace(v, d.frame) : f.place;
              d.marks = v ? [] : f.marks;
            })
          }
        />
      </Section>
      <Section title="大小" persistKey="x-banner:size">
        <F.Seg
          label="比例"
          hint={S.frameHint[frame]}
          {...F.on('frame')}
          options={opts(FRAME_LABEL)}
        />
        {frame === 'exact' ? (
          <F.Switch label="照 X 現在的裁法預覽" hint={S.squeezedHint} {...F.on('squeezed')} />
        ) : null}
        <F.Pick
          label="圖不夠寬的地方"
          {...F.on('fill')}
          options={FILLS.map((value) => ({ value, label: FILL_LABEL[value] }))}
        />
        {fill === 'color' ? <F.Color label="顏色" {...F.on('color')} /> : null}
      </Section>
    </div>
  );
}

function PlaceTab({
  source,
  picked,
  onPick,
}: {
  source: Source | null;
  picked: string | null;
  onPick: (id: string | null) => void;
}) {
  const d = tool.use((v) => v);
  const mark = d.marks.find((m) => m.id === picked);
  const set = (key: 'w' | 'h') => (doc: BannerDoc, v: number) => {
    const m = doc.marks.find((x) => x.id === picked);
    if (!m) return;
    const c = key === 'w' ? m.x + m.w / 2 : m.y + m.h / 2;
    m[key] = v / 100;
    m[key === 'w' ? 'x' : 'y'] = c - v / 200;
  };
  const slide = (key: keyof Place) => ({
    get: (v: BannerDoc) => v.place[key],
    set: (v: BannerDoc, n: number) => {
      v.place[key] = n;
      if (source) v.place = clampPlace(source, v.place);
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖片的位置" persistKey="x-banner:place">
        <F.Slide label="大小" unit="%" min={ZOOM.min} max={ZOOM.max} {...slide('zoom')} />
        <F.Slide label="左右" unit="px" min={-1800} max={1800} step={10} {...slide('x')} />
        <F.Slide label="上下" unit="px" min={-1200} max={1200} step={10} {...slide('y')} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={!source}
            onClick={() =>
              source && setPlace(source, () => ({ zoom: fullZoom(source, d.frame), x: 0, y: 0 }))
            }
          >
            蓋滿整張
          </Button>
          <Button
            size="sm"
            disabled={!source}
            onClick={() => source && setPlace(source, () => ({ zoom: 100, x: 0, y: 0 }))}
          >
            對齊看得到的範圍
          </Button>
        </div>
      </Section>
      <Section
        title="重要的地方"
        description="框起來，看手機和電腦上有沒有被擋住。"
        persistKey="x-banner:marks"
      >
        <ItemListEditor<Mark>
          aria-label="重要的地方"
          items={d.marks}
          getId={(m) => m.id}
          getName={(m) => m.name}
          placeholder="沒有名字"
          selectedId={picked}
          onSelect={onPick}
          onRename={(id, name) =>
            tool.edit((v) => {
              const m = v.marks.find((x) => x.id === id);
              if (m) m.name = name.slice(0, 20);
            })
          }
          onRemove={(id) =>
            tool.edit((v) => {
              v.marks = v.marks.filter((x) => x.id !== id);
            })
          }
          emptyText="還沒有。"
        />
        <div className="flex flex-wrap gap-2">
          {PRESET_MARKS.map((name) => (
            <Button
              key={name}
              size="sm"
              icon={<Plus />}
              disabled={!source || d.marks.length >= MAX_MARKS}
              onClick={() => {
                if (!source) return;
                /* 放在目前看得到的範圍正中間 */
                const b = imageBox(source, d.place);
                const w = Math.min(1, (name === '標題' ? 1100 : 420) / b.w);
                const h = Math.min(1, (name === '標題' ? 260 : 420) / b.h);
                const id = newId();
                tool.edit((v) => {
                  v.marks.push({
                    id,
                    name,
                    w,
                    h,
                    x: (VIEW.w / 2 - b.x) / b.w - w / 2,
                    y: (VIEW.h / 2 - b.y) / b.h - h / 2,
                  });
                });
                onPick(id);
              }}
            >
              {name}
            </Button>
          ))}
        </div>
        {mark ? (
          <>
            <F.Slide
              label="框的寬"
              unit="%"
              min={1}
              max={100}
              get={() => Math.round(mark.w * 100)}
              set={set('w')}
            />
            <F.Slide
              label="框的高"
              unit="%"
              min={1}
              max={100}
              get={() => Math.round(mark.h * 100)}
              set={set('h')}
            />
          </>
        ) : null}
      </Section>
    </div>
  );
}

function LookTab() {
  const avatar = tool.use((d) => d.avatar);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="你的頁面" description="只用在預覽，不會存進橫幅。" persistKey="x-banner:me">
        <Field label="頭像">
          <DocImage
            assets={assets}
            value={avatar}
            maxSide={800}
            onChange={(v) =>
              tool.edit((d) => {
                d.avatar = v;
              })
            }
          />
        </Field>
        <F.Seg label="頭像的形狀" {...F.on('shape')} options={opts(SHAPE_LABEL)} />
        <F.Text label="名字" maxLength={40} {...F.on('name')} />
        <F.Text label="帳號" maxLength={20} {...F.on('handle')} />
      </Section>
      <Section title="手機" persistKey="x-banner:phone">
        <F.Pick
          label="前鏡頭"
          hint={S.cameraHint}
          {...F.on('camera')}
          options={opts(CAMERA_LABEL)}
        />
        <F.Switch label="深色模式" {...F.on('dark')} />
      </Section>
    </div>
  );
}

const FORMATS: readonly { id: PictureFormat; label: string; description: string }[] = [
  { id: 'jpeg', label: 'JPEG', description: 'X 會再壓一次，照片與插圖用這個就夠。' },
  { id: 'png', label: 'PNG', description: '不失真，檔案比較大。' },
  { id: 'webp', label: 'WebP', description: '檔案最小；X 不一定收，放別的地方用。' },
];
function OutputTab({ build, title }: { build: (t: Target) => Picture | null; title: string }) {
  const webp = useWebpSupport();
  const [target, setTarget] = useState<Target>('banner');
  const [settings, setSettings] = useState({
    format: 'jpeg',
    fps: 30,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const pic = useMemo(() => build(target), [build, target]);
  const clear = target === 'guide' || target === 'plain';
  const formats = clear ? FORMATS.filter((f) => f.id === 'png') : FORMATS;
  const format = clear ? 'png' : settings.format;
  if (!pic) return null;
  return (
    <ExportPanel
      formats={formats.map((f) => ({
        ...f,
        description: clear ? '背景透明，疊在圖的最上層；完成後記得隱藏。' : f.description,
        disabled: f.id === 'webp' && !webp,
        disabledReason: f.id === 'webp' && !webp ? '這個瀏覽器不支援輸出 WebP。' : undefined,
      }))}
      baseSize={{ width: pic.width, height: pic.height }}
      scaleOptions={[1, 0.5]}
      settings={{ ...settings, format }}
      onSettingsChange={(s) => setSettings(clear ? { ...s, format: settings.format } : s)}
      resetKey={pic}
      headerShortcut
      extra={
        <Field label="存哪一種">
          <Select<Target> value={target} onValueChange={setTarget} options={opts(TARGET_LABEL)} />
        </Field>
      }
      onExport={async (s) => {
        const f = format as PictureFormat;
        const out = await pictureBlob(pic, f, s.scale);
        const who = target === 'banner' || target === 'compare' ? title : '';
        return {
          ...out,
          fileName: `${who ? `${who}-` : ''}${TARGET_FILE[target]}-${out.width}x${out.height}.${f === 'jpeg' ? 'jpg' : f}`,
        };
      }}
    />
  );
}

/** 有沒有被擋住，一個地方一句 */
const pct = (v: number) => `${Math.max(1, Math.round(v * 100))}%`;
const FEW = 0.015;
function sentence(r: MarkReport): string {
  const parts: string[] = [];
  if (r.cut > FEW) parts.push(`有 ${pct(r.cut)} 在畫面外`);
  for (const z of r.phone)
    if (z.part > FEW)
      parts.push(
        `${z.zone === 'avatar' ? '' : '手機上'}被${ZONE_LABEL[z.zone]}蓋住 ${pct(z.part)}`,
      );
  return parts.join('，');
}
function Report({ d, source }: { d: BannerDoc; source: Source }) {
  const seen = seenOf(d.frame, d.squeezed);
  const zones = zonesOf(d.shape, d.camera);
  const image = imageBox(source, d.place);
  const list = d.marks.map((m) => ({ m, r: reportMark(markBox(m, image), zones, seen) }));
  const bad = list.filter(({ r }) => r.phoneLost > FEW);
  const gap = gapOf(source, d.place, canvasOf(d.frame));
  const hole = gapOf(source, d.place, seen);
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="banner-report">
      {!list.length ? (
        <Notice>{S.empty}</Notice>
      ) : bad.length ? (
        <Notice
          tone="warning"
          action={
            <Button
              size="sm"
              icon={<WandSparkles />}
              onClick={() =>
                tool.edit((v) => {
                  v.place = avoidZones(
                    { width: source.width, height: source.height },
                    { ...v.place },
                    v.marks.map(({ x, y, w, h }) => ({ x, y, w, h })),
                    zones,
                    v.frame,
                    seen,
                  );
                  /* 看得到的地方要補：翻面的話臉會出現兩次 */
                  if (v.fill === 'mirror' && gapOf(source, v.place, seen) > 0.02) v.fill = 'blur';
                })
              }
            >
              幫我移到看得到的地方
            </Button>
          }
        >
          {bad.map(({ m, r }) => (
            <p key={m.id} className="m-0">
              {m.name || '沒有名字的框'}：{sentence(r)}
            </p>
          ))}
        </Notice>
      ) : (
        <Notice tone="success">
          {list.map(({ m }) => m.name || '沒有名字的框').join('、')}：手機和電腦上都看得到。
        </Notice>
      )}
      {gap > 0.002 ? (
        <p className="m-0 text-sm text-muted">
          {hole > 0.002 ? `看得到的範圍有 ${pct(hole)} 沒有圖，` : '看不到的兩側沒有圖，'}
          用「{FILL_LABEL[d.fill]}」補上。
          {hole > 0.1 ? S.narrow : null}
        </p>
      ) : null}
    </div>
  );
}

export function App() {
  useAssetCleanup(tool, assets, imageIds);
  const live = tool.use((v) => v);
  const d = useDeferredValue(live);
  const [view, setView] = useState<View>('edit');
  const [guides, setGuides] = useState(true);
  const [picked, setPicked] = useState<string | null>(null);

  const own = useAssetBitmap(assets, d.image?.id);
  const face = useAssetBitmap(assets, d.avatar?.id);
  const hasImage = !!d.image;
  const source = useMemo<Source | null>(
    () => (hasImage ? (own ? makeSource(own, own.width, own.height) : null) : sampleArt()),
    [hasImage, own],
  );
  const avatar = useMemo<Avatar | undefined>(
    () => (face ? { image: face, width: face.width, height: face.height } : undefined),
    [face],
  );
  const picture = useMemo<Picture | null>(() => {
    if (!source) return null;
    if (view === 'phone') return phonePicture(d, source, avatar);
    if (view === 'web') return webPicture(d, source, avatar);
    return editPicture(d, source, guides);
  }, [d, source, avatar, view, guides]);
  const build = useMemo(
    () =>
      (t: Target): Picture | null => {
        if (t === 'guide' || t === 'plain') return guidePicture(d, t === 'guide');
        if (!source) return null;
        return t === 'compare' ? comparePicture(d, source, avatar) : bannerPicture(d, source);
      },
    [d, source, avatar],
  );

  const c = canvasOf(live.frame);
  const seen = seenOf(live.frame, live.squeezed);
  /* 拖曳的範圍（預覽圖上的位置）與預覽圖 1 px 是橫幅的幾 px */
  const pan: { box: Box; per: number } =
    view === 'edit'
      ? { box: { x: 0, y: 0, w: c.w, h: c.h }, per: 1 }
      : view === 'phone'
        ? { box: { x: 0, y: 0, w: PHONE.w, h: PHONE.w * 0.4 }, per: seen.w / PHONE.w }
        : { box: { x: WEB.x, y: WEB.y, w: WEB.col, h: WEB.col * 0.4 }, per: seen.w / WEB.col };
  const image = source && imageBox(source, live.place);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      pictureFonts={false}
      onReset={() => setPicked(null)}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="image"
          items={[
            { value: 'image', label: '圖片', content: <ImageTab /> },
            {
              value: 'place',
              label: '位置',
              content: <PlaceTab source={source} picked={picked} onPick={setPicked} />,
            },
            { value: 'look', label: '預覽', content: <LookTab /> },
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab build={build} title={d.name.trim()} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Segmented<View>
              aria-label="看哪一種"
              value={view}
              onValueChange={setView}
              options={[
                { value: 'edit', label: '整張' },
                { value: 'phone', label: '手機' },
                { value: 'web', label: '電腦' },
              ]}
            />
            {view === 'edit' ? (
              <Field label="參考線" layout="inline">
                <Toggle checked={guides} onCheckedChange={setGuides} />
              </Field>
            ) : null}
          </div>
          {picture && source && image ? (
            <PictureStage picture={picture} label="橫幅的預覽" testId="banner-canvas" sharp>
              <PanLayer
                width={picture.width}
                height={picture.height}
                box={pan.box}
                per={pan.per}
                place={live.place}
                gesture={tool.gesture}
                onMove={(x, y) => setPlace(source, (p) => ({ ...p, x, y }))}
              />
              {view === 'edit' && guides ? (
                <div className="pointer-events-none absolute inset-0 [&_button]:pointer-events-auto">
                  <PictureHandles
                    label="重要的地方"
                    width={c.w}
                    height={c.h}
                    items={live.marks.map((m) => {
                      const b = markBox(m, image);
                      return {
                        id: m.id,
                        label: `移動「${m.name || '沒有名字的框'}」`,
                        x: b.x + b.w / 2 - c.x,
                        y: b.y + b.h / 2 - c.y,
                        w: b.w,
                        h: b.h,
                      };
                    })}
                    selectedId={picked}
                    onSelect={setPicked}
                    gesture={tool.gesture}
                    onMove={(id, x, y) =>
                      tool.edit((v) => {
                        const m = v.marks.find((k) => k.id === id);
                        if (!m) return;
                        m.x = (x + c.x - image.x) / image.w - m.w / 2;
                        m.y = (y + c.y - image.y) / image.h - m.h / 2;
                      })
                    }
                  />
                </div>
              ) : null}
            </PictureStage>
          ) : (
            <Notice tone="progress">正在讀圖…（一直沒出現的話，請重新放一次）</Notice>
          )}
          {source ? <Report d={d} source={source} /> : null}
        </div>
      }
    />
  );
}
