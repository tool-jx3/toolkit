/** 材質底紋：挑一種材質、弄舊，做出四邊接得起來的底紋與 3D 用的貼圖。規格：docs/refactor/specs/texture-maker.md */
import { ImagePlus, Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { createAssetStore } from '@/core/assets';
import type { Picture } from '@/core/vector';
import { Button, Notice, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import type { PictureClip } from '@/ui/PictureMotion';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { ThumbChoice } from '@/ui/ThumbChoice';
import {
  makeAway,
  mapCanvas,
  onePicture,
  readPhoto,
  solidClip,
  tiledPicture,
  toCanvas,
} from './art';
import { GROUPS, KIND, KIND_IDS, type KindId } from './kinds';
import { MAPS, type Made, make, type Photo } from './make';
import {
  applyKind,
  applyPreset,
  initialDoc,
  PIXELS,
  presetIs,
  recipeOf,
  SHAPES,
  SIZES,
  type TextureDoc,
  TOOL_ID,
  tool,
} from './model';
import { PRESETS } from './presets';
import { GROUP_LABEL, MAP_FILE, MAP_LABEL, S, SHAPE_LABEL } from './strings';

const F = createDocFields(tool);
const assets = createAssetStore(TOOL_ID);
const imageIds = (d: TextureDoc) => [d.image?.id];
const files = docAssets(tool, assets, imageIds);

const thumbs = new Map<string, HTMLCanvasElement>();
function thumb(ctx: CanvasRenderingContext2D, key: string, set: (d: TextureDoc) => void): void {
  let c = thumbs.get(key);
  if (!c) {
    const d = initialDoc();
    set(d);
    c = toCanvas(make(recipeOf(d), 176).lit, 176);
    thumbs.set(key, c);
  }
  ctx.drawImage(c, 0, 0, ctx.canvas.width, ctx.canvas.height);
}
const drawKind = (ctx: CanvasRenderingContext2D, id: string) =>
  thumb(ctx, id, (d) => {
    Object.assign(d, { wear: 0, crack: 0, dirt: 0 });
    applyKind(d, id as KindId);
    d.count = Math.max(1, Math.round(d.count * 0.7));
  });
const drawPreset = (ctx: CanvasRenderingContext2D, id: string) =>
  thumb(ctx, `p:${id}`, (d) => {
    applyPreset(d, PRESETS.find((p) => p.id === id)!);
    d.count = Math.max(1, Math.round(d.count * 0.7));
  });

function StartTab() {
  const d = tool.use((v) => v);
  const [group, setGroup] = useState<string>(d.kind === 'photo' ? 'photo' : KIND[d.kind].group);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="現成的" persistKey="texture:presets">
        <ThumbChoice
          aria-label="現成的"
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={PRESETS.find((p) => presetIs(d, p))?.id ?? ''}
          onValueChange={(id) => {
            const p = PRESETS.find((x) => x.id === id)!;
            tool.edit((n) => applyPreset(n, p));
            setGroup(KIND[p.kind].group);
          }}
          draw={drawPreset}
          thumbWidth={176}
          thumbHeight={132}
          minItemWidth={104}
          animate={false}
        />
      </Section>
      <Section title="材質" persistKey="texture:kind">
        <div className="flex flex-wrap gap-1.5">
          {[...GROUPS, 'photo' as const].map((g) => (
            <Button key={g} size="sm" pressed={group === g} onClick={() => setGroup(g)}>
              {g === 'photo' ? '自己的圖' : GROUP_LABEL[g]}
            </Button>
          ))}
        </div>
        {group === 'photo' ? (
          <>
            <DocImage
              assets={assets}
              value={d.image}
              maxSide={2400}
              label="布料、牆壁、地面的照片"
              onChange={(image) =>
                tool.edit((n) => {
                  n.image = image;
                  n.kind = image ? 'photo' : 'flagstone';
                })
              }
            />
            {d.image && d.kind !== 'photo' ? (
              <Button
                icon={<ImagePlus />}
                onClick={() =>
                  tool.edit((n) => {
                    n.kind = 'photo';
                  })
                }
              >
                用這張圖
              </Button>
            ) : null}
            <F.Slide
              label="邊緣疊多寬"
              hint="看得到接縫就往右調。"
              min={5}
              max={60}
              unit="%"
              {...F.on('overlap')}
            />
            <F.Slide
              label="光線拉平"
              hint="照片一邊亮一邊暗時往右調。"
              min={0}
              max={100}
              unit="%"
              {...F.on('even')}
            />
          </>
        ) : (
          <ThumbChoice
            aria-label="材質"
            options={KIND_IDS.filter((k) => KIND[k].group === group).map((k) => ({
              value: k,
              label: KIND[k].label,
            }))}
            value={d.kind === 'photo' ? '' : d.kind}
            onValueChange={(id) => tool.edit((n) => applyKind(n, id as KindId))}
            draw={drawKind}
            thumbWidth={176}
            thumbHeight={132}
            minItemWidth={104}
            animate={false}
          />
        )}
      </Section>
    </div>
  );
}
const color = (i: 0 | 1 | 2) => ({
  get: (d: TextureDoc) => d.colors[i],
  set: (d: TextureDoc, v: string) => {
    d.colors[i] = v;
  },
});
function LookTab() {
  const kind = tool.use((d) => d.kind);
  const names = kind === 'photo' ? null : KIND[kind].names;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="形狀" persistKey="texture:shape">
        {names ? (
          <>
            <F.Slide label="一張裡有幾塊" hint="越多越小。" min={1} max={60} {...F.on('count')} />
            <F.Slide label="不整齊" min={0} max={100} unit="%" {...F.on('rough')} />
          </>
        ) : null}
        <F.Slide label="起伏" min={0} max={100} unit="%" {...F.on('depth')} />
        <F.Num label="編號" hint="同一個編號長得一樣。" min={1} max={99999} {...F.on('seed')} />
      </Section>
      {names ? (
        <Section title="顏色" persistKey="texture:color">
          <F.Color label={names[0]} {...color(0)} />
          <F.Color label={names[1]} {...color(1)} />
          <F.Color label={names[2]} {...color(2)} />
        </Section>
      ) : null}
      <Section title="調色" persistKey="texture:tone">
        <F.Slide label="亮度" min={-60} max={60} {...F.on('bright')} />
        <F.Slide label="對比" min={-60} max={100} {...F.on('contrast')} />
        <F.Slide label="鮮豔" min={-100} max={100} {...F.on('vivid')} />
        <F.Slide
          label="減少顏色"
          hint="0 是不減；3～5 階像手繪的平塗。"
          min={0}
          max={12}
          unit="階"
          {...F.on('steps')}
        />
        <F.Seg
          label="變成像素畫"
          columns={3}
          get={(d) => `${d.pixels}`}
          set={(d, v) => {
            d.pixels = Number(v);
          }}
          options={PIXELS.map((p) => ({ value: `${p}`, label: p ? `${p} 點` : '不要' }))}
        />
      </Section>
    </div>
  );
}
function AgeTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="用舊了" persistKey="texture:wear">
        <F.Slide
          label="磨損"
          hint="凸出來的邊先被磨白。"
          min={0}
          max={100}
          unit="%"
          {...F.on('wear')}
        />
        <F.Slide label="裂縫" min={0} max={100} unit="%" {...F.on('crack')} />
        <F.Slide label="髒污" hint="先積在縫裡。" min={0} max={100} unit="%" {...F.on('dirt')} />
        <F.Color label="髒污的顏色" {...F.on('dirtColor')} />
      </Section>
      <Section title="自然" persistKey="texture:nature">
        <F.Slide label="青苔" min={0} max={100} unit="%" {...F.on('moss')} />
        <F.Color
          label="青苔的顏色"
          hint="改成白色就是積雪，改成紅色像黴菌。"
          {...F.on('mossColor')}
        />
        <F.Slide label="積水" hint="低的地方先淹。" min={0} max={100} unit="%" {...F.on('wet')} />
      </Section>
      <Button
        onClick={() =>
          tool.edit((d) => {
            Object.assign(d, { wear: 0, crack: 0, dirt: 0, moss: 0, wet: 0 });
          })
        }
      >
        全部變回新的
      </Button>
    </div>
  );
}
function LightTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="光影" persistKey="texture:light">
        <F.Slide
          label="光從哪邊來"
          hint="90 是上面，135 是左上。"
          min={0}
          max={360}
          unit="°"
          {...F.on('light')}
        />
        <F.Slide
          label="光多高"
          hint="越低，影子越明顯。"
          min={15}
          max={90}
          unit="°"
          {...F.on('high')}
        />
        <F.Slide
          label="光影多重"
          hint="0 就是只有顏色。"
          min={0}
          max={100}
          unit="%"
          {...F.on('shade')}
        />
      </Section>
      <Section title="3D 用的貼圖" persistKey="texture:3d">
        <F.Switch
          label="法線的上下反過來"
          hint="Unity、Blender 不用開；Unreal 要開。"
          {...F.on('flip')}
        />
      </Section>
    </div>
  );
}

const NO_CLIP: PictureClip = {
  width: 480,
  height: 480,
  duration: 1,
  loop: true,
  frame: () => ({ width: 480, height: 480, items: [] }),
};
const BLANK: Picture = { width: 512, height: 512, items: [] };

/** 先做一張小的馬上看到，再做原尺寸的 */
function useMade(d: TextureDoc) {
  const key = JSON.stringify([recipeOf(d), d.size]);
  const image = d.kind === 'photo' ? d.image?.id : undefined;
  const photoKey = image ? `${image}|${d.overlap}|${d.even}` : '';
  const [photo, setPhoto] = useState<{ key: string; photo: Photo | null }>({
    key: '',
    photo: null,
  });
  const [state, setState] = useState<{ made: Made | null; key: string; failed: boolean }>({
    made: null,
    key: '',
    failed: false,
  });
  const { overlap, even } = d;
  useEffect(() => {
    if (!image) return;
    let live = true;
    readPhoto(assets, image, overlap, even).then(
      (p) => live && setPhoto({ key: photoKey, photo: p }),
      () => live && setPhoto({ key: photoKey, photo: null }),
    );
    return () => {
      live = false;
    };
  }, [image, overlap, even, photoKey]);
  const ready = !photoKey || photo.key === photoKey;
  const all = `${key}|${photoKey}`;
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const [recipe, size] = JSON.parse(key) as [ReturnType<typeof recipeOf>, number];
    const pic = photoKey ? photo.photo : null;
    void (async () => {
      try {
        if (size > 512) {
          const quick = await makeAway(recipe, 512, pic);
          if (!live) return;
          setState({ made: quick, key: '', failed: false });
        }
        const made = await makeAway(recipe, size, pic);
        if (live) setState({ made, key: all, failed: false });
      } catch {
        if (live) setState((s) => ({ ...s, key: all, failed: true }));
      }
    })();
    return () => {
      live = false;
    };
  }, [key, ready, photo, photoKey, all]);
  return {
    made: state.made,
    failed: state.failed,
    busy: state.key !== all,
    lost: !!photoKey && ready && !photo.photo,
  };
}

export function App() {
  useAssetCleanup(tool, assets, imageIds);
  const d: TextureDoc = useDeferredValue(tool.use((v) => v));
  const [view, setView] = useState('one');
  const { made, busy, failed, lost } = useMade(d);
  const lit = useMemo(() => (made ? mapCanvas(made, 'lit') : null), [made]);
  const other = useMemo(() => (made ? mapCanvas(made, d.map) : null), [made, d.map]);
  const clip = useMemo(
    () => (made ? solidClip(made, d.shape, d.seconds, d.flip) : NO_CLIP),
    [made, d.shape, d.seconds, d.flip],
  );
  const motion = useMemo(
    () => ({ label: '立體看', clip, fps: 20, fpsOptions: [12, 20, 30] }),
    [clip],
  );
  const one = useCallback(() => (lit ? onePicture(lit) : BLANK), [lit]);
  const many = useCallback(() => (lit ? tiledPicture(lit, d.tiles) : BLANK), [lit, d.tiles]);
  const third = useCallback(() => (other ? onePicture(other) : BLANK), [other]);
  const base = d.title.trim() || S.name;
  const views = useMemo(
    () => [
      { value: 'one', label: '底紋', picture: one, name: base },
      { value: 'many', label: '鋪開看', picture: many },
      { value: 'maps', label: '3D 用的貼圖', picture: third, name: `${base}_${MAP_FILE[d.map]}` },
    ],
    [one, many, third, base, d.map],
  );
  const bundle = useMemo(
    () => ({
      label: '底紋與 3D 用的貼圖（ZIP）',
      pictures: () =>
        made
          ? MAPS.map((id) => ({
              name: `${base}_${MAP_FILE[id]}`,
              picture: onePicture(mapCanvas(made, id)),
            }))
          : [],
    }),
    [made, base],
  );
  return (
    <PictureToolShell
      tool={tool}
      id="texture"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="one"
      view={view}
      onView={setView}
      files={files}
      tabs={[
        { value: 'start', label: '材質', content: <StartTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
        { value: 'age', label: '老舊', content: <AgeTab /> },
        { value: 'light', label: '光影', content: <LightTab /> },
      ]}
      motion={motion}
      views={views}
      exact
      waiting={busy}
      bundle={bundle}
      pictureFonts={false}
      below={busy ? '正在做…' : `${d.size} × ${d.size}，四邊接得起來`}
      strip={
        <div className="flex min-w-0 flex-col gap-3">
          {lost ? <Notice tone="warning">這張圖讀不到了，再放一次。</Notice> : null}
          {failed ? <Notice tone="warning">沒有做成功，把尺寸改小一點再試試。</Notice> : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              icon={<Shuffle />}
              data-testid="texture-next"
              onClick={() =>
                tool.edit((n) => {
                  n.seed = ((n.seed * 7919 + 104729) % 99999) + 1;
                })
              }
            >
              換一張
            </Button>
          </div>
          {view === 'many' ? (
            <F.Slide label="一邊鋪幾張" min={2} max={6} unit="張" {...F.on('tiles')} />
          ) : view === 'maps' ? (
            <F.Pick
              label="看哪一張"
              {...F.on('map')}
              options={MAPS.map((m) => ({ value: m, label: MAP_LABEL[m] }))}
            />
          ) : view === 'motion' ? (
            <F.Seg
              label="貼在什麼上面"
              {...F.on('shape')}
              options={SHAPES.map((s) => ({ value: s, label: SHAPE_LABEL[s] }))}
            />
          ) : null}
        </div>
      }
      options={
        <F.Seg
          label="尺寸"
          hint="2048 要多等幾秒。"
          get={(n) => `${n.size}`}
          set={(n, v) => {
            n.size = Number(v) as TextureDoc['size'];
          }}
          options={SIZES.map((s) => ({ value: `${s}`, label: `${s}` }))}
        />
      }
      output={
        <Section title="檔名與動畫" persistKey="texture:name">
          <F.Text label="名字" hint="存檔的檔名。" maxLength={60} {...F.on('title')} />
          <F.Slide label="立體看：轉一圈幾秒" min={2} max={10} unit="秒" {...F.on('seconds')} />
        </Section>
      }
    />
  );
}
