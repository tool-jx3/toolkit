/** 足跡：沿著路線排腳印。規格：docs/refactor/specs/footprint-trail.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import type { Bitmap } from '@/core/vector/kit';
import { Button, Field, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { trailPicture, walkOf } from './art';
import {
  assets,
  GROUNDS,
  H,
  imageIds,
  LOOK_COLOR,
  LOOKS,
  MAX_POINTS,
  MAX_TRAILS,
  makeTrail,
  type Trail,
  type TrailDoc,
  tool,
  W,
} from './model';
import { PRINT_IDS, PRINTS, type Print } from './prints';
import { GROUND_LABEL, LOOK_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const GROUPS = (['人', '動物', '怪物'] as const).map((label) => ({
  label,
  options: PRINT_IDS.filter((p) => PRINTS[p].group === label).map((p) => ({
    value: p,
    label: PRINTS[p].label,
  })),
}));

function TrailTab({ trail, setId }: { trail: Trail; setId: (id: string) => void }) {
  const trails = tool.use((d) => d.trails);
  const walks = !PRINTS[trail.print].trail;
  const change = (fn: (t: Trail) => void) => (d: TrailDoc) => {
    const t = d.trails.find((x) => x.id === trail.id);
    if (t) fn(t);
  };
  const on = <K extends keyof Trail>(k: K) => ({
    get: () => trail[k],
    set: (d: TrailDoc, v: Trail[K]) =>
      change((t) => {
        t[k] = v;
      })(d),
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="路線" persistKey="footprint-trail:list">
        <PickList
          aria-label="路線"
          items={trails}
          selectedId={trail.id}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.trails))}
          create={() => {
            const y = 160 + ((trails.length * 230) % 700);
            return makeTrail('shoe', {
              seed: trails.length + 1,
              points: [
                [160, y],
                [800, y + 90],
                [1440, y],
              ],
            });
          }}
          name={(t) => PRINTS[t.print].label}
          meta={(t) => LOOK_LABEL[t.look]}
          max={MAX_TRAILS}
          min={1}
          addLabel="加一條"
          removeLabel="拿掉"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={trail.points.length >= MAX_POINTS}
            onClick={() =>
              tool.edit(
                change((t) => {
                  /* 加在最長的那一段中間 */
                  let at = 0;
                  let long = -1;
                  t.points.slice(1).forEach((p, i) => {
                    const q = t.points[i]!;
                    const s = Math.hypot(p[0] - q[0], p[1] - q[1]);
                    if (s > long) [at, long] = [i, s];
                  });
                  const [a, b] = [t.points[at]!, t.points[at + 1]!];
                  t.points.splice(at + 1, 0, [
                    Math.round((a[0] + b[0]) / 2),
                    Math.round((a[1] + b[1]) / 2),
                  ]);
                }),
              )
            }
          >
            加一個點
          </Button>
          <Button
            disabled={trail.points.length <= 2}
            onClick={() =>
              tool.edit(
                change((t) => {
                  t.points.splice(-1, 1);
                }),
              )
            }
          >
            拿掉最後一點
          </Button>
          <Button
            onClick={() =>
              tool.edit(
                change((t) => {
                  t.points.reverse();
                }),
              )
            }
          >
            倒著走
          </Button>
        </div>
      </Section>
      <Section title={PRINTS[trail.print].label} persistKey="footprint-trail:one">
        <F.Pick<Print>
          label="誰的腳"
          get={() => trail.print}
          set={(d, v) =>
            change((t) => {
              t.print = v;
              t.size = PRINTS[v].size;
              t.stride = PRINTS[v].stride;
            })(d)
          }
          options={GROUPS}
          testId="trail-print"
        />
        <F.Seg
          label="樣子"
          columns={2}
          get={() => trail.look}
          set={(d, v) =>
            change((t) => {
              if (t.color === LOOK_COLOR[t.look]) t.color = LOOK_COLOR[v];
              t.look = v;
            })(d)
          }
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Color label="顏色" {...on('color')} />
        <F.Slide label="大小" min={12} max={260} unit="px" {...on('size')} />
        {walks && (
          <>
            <F.Slide
              label="一步多遠"
              hint="跑的時候拉大。"
              min={60}
              max={500}
              unit="%"
              {...on('stride')}
            />
            <F.Slide label="兩腳分多開" min={0} max={250} unit="%" {...on('spread')} />
            <F.Slide label="跛腳" min={0} max={100} unit="%" {...on('limp')} />
            <F.Switch label="拖著腳走" {...on('drag')} />
          </>
        )}
        <F.Slide
          label={walks ? '走得多亂' : '扭得多大'}
          min={0}
          max={100}
          unit="%"
          {...on('sway')}
        />
        {walks && <F.Switch label="越走越淡" {...on('fade')} />}
        <F.Slide label="濃淡" min={10} max={100} unit="%" {...on('alpha')} />
      </Section>
    </div>
  );
}
function GroundTab() {
  const image = tool.use((d) => d.image);
  return (
    <Section title="地面" persistKey="footprint-trail:ground">
      <Field label="自己的地圖或照片" hint="會填滿 1600 × 1000 的範圍，超出的裁掉。">
        <DocImage
          library="photo"
          assets={assets}
          value={image}
          maxSide={2400}
          onChange={(v) =>
            tool.edit((d) => {
              d.image = v;
            })
          }
        />
      </Field>
      {!image && (
        <F.Seg
          label="內建的地面"
          columns={3}
          {...F.on('ground')}
          options={GROUNDS.map((v) => ({ value: v, label: GROUND_LABEL[v] }))}
        />
      )}
      <F.Switch label="連地面一起匯出" hint="關掉就只有腳印，背景透明。" {...F.on('withGround')} />
    </Section>
  );
}
export function App() {
  const d: TrailDoc = useDeferredValue(tool.use((v) => v));
  const [id, setId] = useState<string | null>(null);
  const trail = d.trails[pickedIndex(d.trails, id)]!;
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const b = d.image ? bitmaps.get(d.image.id) : undefined;
  const img = useMemo<Bitmap | null>(
    () => (b ? { source: b, width: b.width, height: b.height } : null),
    [b],
  );
  const views = useMemo(
    () => [
      {
        value: 'trail',
        label: '足跡',
        picture: () => trailPicture(d, img),
        overlay: (
          <PictureHandles
            width={W}
            height={H}
            label="路線的點"
            items={trail.points.map(([x, y], i) => ({
              id: String(i),
              label: i === 0 ? '起點' : i === trail.points.length - 1 ? '終點' : `第 ${i + 1} 個點`,
              x,
              y,
              w: 58,
              h: 58,
            }))}
            selectedId={null}
            onSelect={() => {}}
            onMove={(n, x, y) =>
              tool.edit((v) => {
                const t = v.trails.find((q) => q.id === trail.id);
                if (t?.points[Number(n)]) t.points[Number(n)] = [x, y];
              })
            }
            gesture={tool.gesture}
          />
        ),
      },
    ],
    [d, img, trail],
  );
  const count = walkOf(trail).length;
  return (
    <PictureToolShell
      tool={tool}
      id="trail"
      name={S.name}
      title=""
      usage={S.usage}
      files={files}
      tabs={[
        { value: 'trail', label: '路線', content: <TrailTab trail={trail} setId={setId} /> },
        { value: 'ground', label: '地面', content: <GroundTab /> },
      ]}
      views={views}
      below={count ? `選到的這一條有 ${count} 個腳印。拖圓點改路線。` : '拖圓點改路線。'}
    />
  );
}
