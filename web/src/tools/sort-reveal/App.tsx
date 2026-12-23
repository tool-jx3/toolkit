/** 排序演出：把圖切成條打亂，再用排序演算法拼回來。規格：docs/refactor/specs/sort-reveal.md */
import { Dices } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { wavBlob } from '@/core/audio';
import { makeCanvas } from '@/core/image';
import { drawPicture } from '@/core/vector';
import type { Bitmap } from '@/core/vector/kit';
import { AudioPlayer, Button, Section } from '@/ui';
import { AudioExport } from '@/ui/AudioExport';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { planShow, samplePicture, sortClip, sortPicture } from './art';
import {
  assets,
  CUTS,
  imageIds,
  PANELS,
  type PanelKind,
  type SortDoc,
  sizeOf,
  tool,
} from './model';
import { SHUFFLES, type Shuffle, SORTS, type Sort } from './sorts';
import { sortAudio } from './sound';
import { CUT_LABEL, PANEL_LABEL, S, SHUFFLE_LABEL, SORT_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

/** 範例圖先畫成點陣圖，切片時才快 */
function sampleBitmap(): Bitmap | null {
  const { w, h } = sizeOf({ image: null });
  const c = makeCanvas(w, h);
  const g = c.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!g) return null;
  drawPicture(g, samplePicture(w, h));
  return { source: c, width: w, height: h };
}
function PictureTab() {
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖" persistKey="sort-reveal:image">
        <DocImage
          library="photo"
          assets={assets}
          value={image}
          onChange={(v) =>
            tool.edit((d) => {
              d.image = v;
            })
          }
        />
        <F.Text label="標題" hint="當檔名用。" maxLength={40} {...F.on('title')} />
      </Section>
      <Section title="切法" persistKey="sort-reveal:cut">
        <F.Seg
          label="切成"
          {...F.on('cut')}
          options={CUTS.map((v) => ({ value: v, label: CUT_LABEL[v] }))}
        />
        <F.Slide label="幾片" min={6} max={160} {...F.on('pieces')} />
        <F.Pick<Shuffle>
          label="怎麼打亂"
          {...F.on('shuffle')}
          options={SHUFFLES.map((v) => ({ value: v, label: SHUFFLE_LABEL[v] }))}
        />
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種亂法
        </Button>
      </Section>
    </div>
  );
}
function MotionTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="排序" persistKey="sort-reveal:sort">
        <F.Pick<Sort>
          label="演算法"
          {...F.on('sort')}
          options={SORTS.map((v) => ({ value: v, label: SORT_LABEL[v] }))}
        />
        <F.Switch label="先看到完整的圖" hint="再打散、排回來；頭尾接得起來。" {...F.on('whole')} />
        <F.Slide label="開始前停" unit="秒" min={0} max={5} step={0.1} {...F.on('intro')} />
        <F.Slide label="排多久" unit="秒" min={0.5} max={20} step={0.1} {...F.on('time')} />
        <F.Slide label="排完停" unit="秒" min={0} max={10} step={0.1} {...F.on('hold')} />
      </Section>
      <Section title="效果" persistKey="sort-reveal:fx">
        <F.Slide label="錯開" hint="還沒回到位置的往旁邊跑。" min={0} max={100} {...F.on('slip')} />
        <F.Slide label="染色" unit="%" min={0} max={100} {...F.on('tint')} />
        <F.Color label="顏色" {...F.on('color')} />
        <F.Switch label="標出正在比的兩片" {...F.on('marker')} />
        <F.Switch label="疊上長條圖" {...F.on('bars')} />
        <F.Switch label="排完閃一下" {...F.on('flash')} />
        <F.Pick<PanelKind>
          label="畫面上的字"
          {...F.on('panel')}
          options={PANELS.map((v) => ({ value: v, label: PANEL_LABEL[v] }))}
        />
        <F.Text label="寫什麼" maxLength={40} {...F.on('text')} />
      </Section>
    </div>
  );
}
function SoundPart({ d }: { d: SortDoc }) {
  const [blob, setBlob] = useState<Blob | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 設定改了，之前試聽的就不算數
  useEffect(() => setBlob(null), [d]);
  const make = () => sortAudio(tool.now(), planShow(tool.now()));
  return (
    <Section title="聲音" persistKey="sort-reveal:sound">
      <F.Slide label="音量" unit="%" min={0} max={100} {...F.on('volume')} />
      {blob ? (
        <AudioPlayer blob={blob} fileName={`${d.title.trim() || S.name}.wav`} />
      ) : (
        <Button onClick={() => setBlob(wavBlob(make()))} data-testid="sort-listen">
          做出來聽聽看
        </Button>
      )}
      <AudioExport current={{ name: d.title.trim() || S.name, build: make }} testId="sort-audio" />
    </Section>
  );
}
export function App() {
  const d: SortDoc = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const raw = d.image ? bitmaps.get(d.image.id) : undefined;
  const [sample] = useState(sampleBitmap);
  const src = useMemo(
    () => (raw ? { source: raw, width: raw.width, height: raw.height } : d.image ? null : sample),
    [raw, d.image, sample],
  );
  const show = useMemo(() => planShow(d), [d]);
  const clip = useMemo(() => sortClip(d, show, src), [d, show, src]);
  const views = useMemo(() => {
    const { intro, shuffle, sort } = show.parts;
    return [
      {
        value: 'mess',
        label: '打亂的樣子',
        picture: () => sortPicture(d, show, src, intro + shuffle),
      },
      {
        value: 'half',
        label: '排到一半',
        picture: () => sortPicture(d, show, src, intro + shuffle + sort / 2),
      },
      { value: 'done', label: '排好', picture: () => sortPicture(d, show, src, show.duration + 9) },
    ];
  }, [d, show, src]);
  return (
    <PictureToolShell
      tool={tool}
      id="sort"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="motion"
      tabs={[
        { value: 'picture', label: '圖與切法', content: <PictureTab /> },
        { value: 'motion', label: '排序', content: <MotionTab /> },
      ]}
      motion={{ label: '動畫', clip, fps: 24 }}
      views={views}
      files={files}
      below={`${show.spots.length} 片，${SORT_LABEL[d.sort]}要 ${show.sort.ops.length.toLocaleString('en-US')} 步；動畫 ${show.duration.toFixed(1)} 秒。`}
      output={<SoundPart d={d} />}
    />
  );
}
