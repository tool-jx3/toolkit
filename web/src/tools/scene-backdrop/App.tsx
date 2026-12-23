/** 剪影背景：層層剪影的風景，分層匯出、六種時間。規格：docs/refactor/specs/scene-backdrop.md */

import { Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { SCENE_LABEL, SCENE_OPTIONS, TIME_LABEL, TIME_OPTIONS } from '@/core/vector/scenery';
import { Button, Field, Section, Segmented } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { backdropPicture, layerPictures, timePictures } from './art';
import { type BackdropDoc, SIZE, SIZES, tool } from './model';
import { S, SIZE_LABEL } from './strings';

const F = createDocFields(tool);

function SceneTab() {
  const light = tool.use((d) => d.light);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="風景" persistKey="scene-backdrop:scene">
        <F.Seg label="地方" columns={4} {...F.on('scene')} options={SCENE_OPTIONS} />
        <F.Seg label="時間" columns={3} {...F.on('time')} options={TIME_OPTIONS} />
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="backdrop-next"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一張
        </Button>
        <F.Num label="第幾張" min={1} max={99999} {...F.on('seed')} />
        <F.Pick
          label="尺寸"
          {...F.on('size')}
          options={SIZES.map((v) => ({ value: v, label: SIZE_LABEL[v] }))}
        />
      </Section>
      <Section title="細節" persistKey="scene-backdrop:detail">
        <F.Slide label="幾層" min={2} max={6} {...F.on('layers')} />
        <F.Slide label="霧" min={0} max={100} unit="%" {...F.on('mist')} />
        <F.Slide label="雲" min={0} max={100} unit="%" {...F.on('clouds')} />
        <F.Switch label="太陽或月亮" {...F.on('light')} />
        {light && (
          <>
            <F.Slide label="左右" min={0} max={100} unit="%" {...F.on('x')} />
            <F.Slide label="上下" min={0} max={100} unit="%" {...F.on('y')} />
          </>
        )}
        <F.Switch label="前景的草與枝葉" {...F.on('front')} />
        <F.Switch label="燈火、炊煙、船、鳥" {...F.on('details')} />
      </Section>
    </div>
  );
}
export function App() {
  const d: BackdropDoc = useDeferredValue(usePictureDoc(tool));
  const [pack, setPack] = useState<'layers' | 'times'>('layers');
  const [w, h] = SIZE[d.size];
  const views = useMemo(
    () => [
      {
        value: 'scene',
        label: '背景',
        picture: () => backdropPicture(d),
        overlay: d.light ? (
          <PictureHandles
            width={w}
            height={h}
            label="太陽或月亮的位置"
            items={[
              {
                id: 'light',
                label: '太陽或月亮',
                x: (d.x / 100) * w,
                y: (d.y / 100) * h,
                w: 150,
                h: 150,
              },
            ]}
            selectedId={null}
            onSelect={() => {}}
            onMove={(_, x, y) =>
              tool.edit((v) => {
                v.x = Math.round((x / w) * 100);
                v.y = Math.round((y / h) * 100);
              })
            }
            gesture={tool.gesture}
          />
        ) : undefined,
      },
    ],
    [d, w, h],
  );
  const base = `${SCENE_LABEL[d.scene]}-${TIME_LABEL[d.time]}`;
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="backdrop"
      name={S.name}
      title={base}
      usage={S.usage}
      tabs={[{ value: 'scene', label: '風景', content: <SceneTab /> }]}
      views={views}
      options={
        <Field label="一次存好幾張">
          <Segmented
            value={pack}
            onValueChange={setPack}
            options={[
              { value: 'layers', label: '一層一張' },
              { value: 'times', label: '六種時間' },
            ]}
            fullWidth
          />
        </Field>
      }
      bundle={
        pack === 'layers'
          ? { label: '一層一張（ZIP）', pictures: () => layerPictures(d) }
          : { label: '六種時間（ZIP）', pictures: () => timePictures(d) }
      }
    />
  );
}
