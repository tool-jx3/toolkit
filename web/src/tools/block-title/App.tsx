/** 方塊立體標題：把字變成一格一格方塊堆成的立體標題。規格：docs/refactor/specs/block-title.md */
import { Dices } from 'lucide-react';
import { useEffect } from 'react';
import { Button, Tabs, TemplateGallery, type TemplateItem } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { CameraTab } from './CameraTab';
import * as doc from './doc';
import { ExportArea } from './ExportArea';
import { exportTitle } from './exporting';
import { FormTab } from './FormTab';
import { assets, imageIds, setTexture, tool } from './model';
import { Preview } from './Preview';
import { SkinTab } from './SkinTab';
import { SAMPLE_TAGS, SAMPLES, type Sample } from './samples';
import { getStudio, lease, patchView, shown, type TabId, useView, viewNow } from './session';
import { S } from './strings';
import { TextTab } from './TextTab';
import { TEXTURE_IDS, type TextureId } from './textures';
import { sampleThumb } from './thumbs';

const SAMPLE_ITEMS: TemplateItem<Sample>[] = SAMPLES.map((v) => ({
  id: v.id,
  name: v.name,
  description: v.description,
  tags: [v.tag],
  thumbnail: sampleThumb(v.id),
  data: v,
}));
/** 每一段換一種材質，彼此不重複 */
function shuffle() {
  const pool = TEXTURE_IDS.filter((id) => id !== 'image' && id !== 'flat');
  const next = (): TextureId =>
    pool.splice(Math.floor(Math.random() * pool.length), 1)[0] ?? 'stone';
  tool.edit((d) => {
    for (const l of d.layers) if (l.kind === 'text' || l.shape === 'slab') setTexture(l, next());
  });
}
function SamplesTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div>
        <Button icon={<Dices />} onClick={shuffle}>
          每一段隨機換材質
        </Button>
      </div>
      <TemplateGallery
        aria-label="範本"
        templates={SAMPLE_ITEMS}
        confirm={false}
        tagOrder={[...SAMPLE_TAGS]}
        onApply={(t) => {
          const d = t.data.data();
          tool.edit((v) => Object.assign(v, d, { name: v.name }));
          patchView({ layer: d.layers[0]?.id ?? '' });
        }}
      />
    </div>
  );
}

declare global {
  interface Window {
    /** 測試與拍縮圖用 */
    __block?: unknown;
  }
}
const files = docAssets(tool, assets, imageIds);
export function App() {
  const tab = useView((s) => s.data.tab);
  useAssetCleanup(tool, assets, imageIds);
  useEffect(() => {
    window.__block = {
      now: tool.now,
      edit: tool.edit,
      studio: getStudio,
      shown,
      lease,
      doc,
      exportTitle,
      lists: { SAMPLES, TEXTURE_IDS },
    };
    return () => {
      window.__block = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      getFiles={files.getFiles}
      beforeLoad={files.beforeLoad}
      shortcuts={[
        {
          keys: 'space',
          label: '播放／停住動畫',
          group: '預覽',
          handler: () => patchView({ play: !viewNow().play }),
        },
      ]}
      onReset={() => {
        const { tab: here } = viewNow();
        useView.getState().reset();
        patchView({ tab: here });
      }}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'samples', label: '範本', content: <SamplesTab /> },
            { value: 'text', label: '字與圖案', content: <TextTab /> },
            { value: 'skin', label: '材質', content: <SkinTab /> },
            { value: 'form', label: '立體與彎曲', content: <FormTab /> },
            { value: 'camera', label: '鏡頭', content: <CameraTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
