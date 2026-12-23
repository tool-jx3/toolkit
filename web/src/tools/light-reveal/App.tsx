/** 手電筒線索：在暗處照到才看得到的痕跡。規格：docs/refactor/specs/light-reveal.md */
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Field, Section, Segmented, Tabs } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { HAND, markBox, wholePicture } from './art';
import { mountLight } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import {
  assets,
  H,
  imageIds,
  LIGHT_COLOR,
  LIGHTS,
  type LightDoc,
  MAX_ITEMS,
  type Mark,
  markName,
  newMark,
  SCENES,
  tool,
  W,
} from './model';
import { KIND_LABEL, LIGHT_LABEL, S, SCENE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function MarkTab({ id, setId }: { id: string | null; setId: (v: string) => void }) {
  const marks = tool.use((d) => d.marks);
  const light = tool.use((d) => d.light);
  const i = pickedIndex(marks, id);
  const m = marks[i];
  const on = <K extends keyof Mark>(k: K) => ({
    get: (d: LightDoc) => (d.marks[i] ?? newMark(light))[k],
    set: (d: LightDoc, v: Mark[K]) => {
      const x = d.marks[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="痕跡" persistKey="light-reveal:marks">
        <PickList
          aria-label="痕跡"
          items={marks}
          selectedId={m?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.marks))}
          create={() => newMark(light, marks.length)}
          name={markName}
          meta={(x) => KIND_LABEL[x.kind]}
          max={MAX_ITEMS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有痕跡。"
        />
      </Section>
      {m ? (
        <Section title="這個痕跡" persistKey="light-reveal:mark">
          <F.Seg
            label="種類"
            {...on('kind')}
            options={(['text', 'emblem', 'prints'] as const).map((v) => ({
              value: v,
              label: KIND_LABEL[v],
            }))}
          />
          {m.kind === 'text' ? (
            <F.Text label="字" rows={2} maxLength={40} testId="light-text" {...on('text')} />
          ) : m.kind === 'emblem' ? (
            <Field label="圖案">
              <EmblemPicker
                value={m.emblem}
                onChange={(v) =>
                  tool.edit((d) => {
                    if (v) d.marks[i]!.emblem = v;
                  })
                }
              />
            </Field>
          ) : null}
          <F.Text
            label="照到之後的說明"
            hint="可以不寫。"
            rows={2}
            maxLength={120}
            {...on('note')}
          />
          <F.Slide label="大小" unit="px" min={20} max={400} {...on('size')} />
          <F.Slide label="轉角度" unit="°" min={-180} max={180} {...on('rotate')} />
          <F.Color label="顏色" {...on('color')} />
        </Section>
      ) : null}
    </div>
  );
}
function SceneTab() {
  const scene = tool.use((d) => d.scene);
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="燈" persistKey="light-reveal:light">
        <F.Seg
          label="哪一種燈"
          get={(d) => d.light}
          set={(d, v) => {
            /* 沒改過顏色的痕跡跟著燈換 */
            for (const m of d.marks) if (m.color === LIGHT_COLOR[d.light]) m.color = LIGHT_COLOR[v];
            d.light = v;
          }}
          options={LIGHTS.map((v) => ({ value: v, label: LIGHT_LABEL[v] }))}
        />
        <F.Slide label="照多大" unit="px" min={60} max={320} step={5} {...F.on('radius')} />
        <F.Slide
          label="沒照到的地方"
          hint="0 是全黑。"
          unit="%"
          min={0}
          max={60}
          {...F.on('dim')}
        />
      </Section>
      <Section title="場景" persistKey="light-reveal:scene">
        <F.Seg
          label="底圖"
          columns={2}
          {...F.on('scene')}
          options={SCENES.map((v) => ({ value: v, label: SCENE_LABEL[v] }))}
        />
        {scene === 'image' ? (
          <Field label="圖片" hint="會裁成 1280 × 800。">
            <DocImage
              library="photo"
              assets={assets}
              value={image}
              maxSide={1800}
              onChange={(v) =>
                tool.edit((d) => {
                  d.image = v;
                })
              }
            />
          </Field>
        ) : (
          <F.Num
            label="場景編號"
            hint="換掉污漬和裂縫的位置。"
            min={1}
            max={99999}
            {...F.on('seed')}
          />
        )}
      </Section>
      <Section title="文字" persistKey="light-reveal:text">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開始前" rows={2} maxLength={300} {...F.on('intro')} />
        <F.Text label="全部找到之後" rows={2} maxLength={300} {...F.on('done')} />
        <F.Switch label="顯示找到幾個" {...F.on('count')} />
      </Section>
    </div>
  );
}

type View = 'edit' | 'dark' | 'play';
export function App() {
  const live = tool.use((d) => d);
  const d: LightDoc = useDeferredValue(live);
  const [view, setView] = useState<View>('edit');
  const [id, setId] = useState<string | null>(null);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const tick = usePictureFonts([[HAND, 700]], d.marks.map((m) => m.text).join(''));
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick）之後要重畫
  const picture = useMemo(
    () => wholePicture(d, bitmaps, view !== 'dark'),
    [d, bitmaps, view, tick],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const config = useMemo(
    () => (view === 'play' ? playConfig(d, bitmaps) : null),
    [d, bitmaps, view, tick],
  );
  const html = useCallback(async () => buildHtml(tool.now(), bitmaps), [bitmaps]);
  const name = d.title.trim() || S.name;
  const picked = live.marks[pickedIndex(live.marks, id)]?.id ?? null;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="marks"
          items={[
            { value: 'marks', label: '痕跡', content: <MarkTab id={id} setId={setId} /> },
            { value: 'scene', label: '燈與場景', content: <SceneTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="給玩家" persistKey="light-reveal:html">
                    <PlayerHtmlButton
                      build={html}
                      fileName={htmlFileName(d)}
                      note="玩家用瀏覽器打開，用滑鼠或手指照。"
                      testId="light-html"
                    />
                  </Section>
                  <PictureExport
                    current={{
                      name: `${name}-${view === 'dark' ? '沒開燈' : '照亮'}`,
                      picture,
                    }}
                    bundle={{
                      label: '沒開燈和照亮各一張（ZIP）',
                      name,
                      build: () => ({
                        pictures: [false, true].map((lit) => ({
                          name: `${name}-${lit ? '照亮' : '沒開燈'}`,
                          picture: wholePicture(d, bitmaps, lit),
                        })),
                      }),
                    }}
                  />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<View>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'edit', label: '照亮（擺位置）' },
              { value: 'dark', label: '沒開燈' },
              { value: 'play', label: '試玩' },
            ]}
          />
          {config ? (
            <MountedPlay
              id="light-play"
              css={playCss}
              mount={mountLight}
              config={config}
              testId="light-play"
            />
          ) : (
            <PictureStage picture={picture} label="手電筒線索預覽" testId="light-canvas">
              {view === 'edit' ? (
                <PictureHandles
                  label="痕跡的位置"
                  width={W}
                  height={H}
                  selectedId={picked}
                  onSelect={setId}
                  gesture={tool.gesture}
                  onMove={(k, x, y) =>
                    tool.edit((n) => {
                      const m = n.marks.find((v) => v.id === k);
                      if (m) {
                        m.x = x;
                        m.y = y;
                      }
                    })
                  }
                  items={live.marks.map((m, i) => {
                    const [w, h] = markBox(m);
                    return { id: m.id, label: markName(m, i), x: m.x, y: m.y, w, h };
                  })}
                />
              ) : null}
            </PictureStage>
          )}
        </div>
      }
    />
  );
}
