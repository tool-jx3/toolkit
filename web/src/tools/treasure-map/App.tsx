/** 藏寶圖製作：自動畫的島、地標、路線、撕成幾片。規格：docs/refactor/specs/treasure-map.md */
import { Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { HAND_FONT, mapPicture, piecePicture } from './art';
import { piecesOf } from './island';
import {
  H,
  MARKS,
  MAX_MARKS,
  type MapDoc,
  type Mark,
  newMark,
  PAPERS,
  type Pieces,
  tool,
  W,
} from './model';
import { MARK_LABEL, PAPER_LABEL, S } from './strings';

const F = createDocFields(tool);
const nameOf = (m: Mark, i: number) => m.name.trim() || `${MARK_LABEL[m.kind]} ${i + 1}`;

function MarksTab({ id, setId }: { id: string | null; setId: (id: string) => void }) {
  const marks = tool.use((d) => d.marks);
  const i = pickedIndex(marks, id);
  const on = <K extends keyof Mark>(k: K) => ({
    get: (d: MapDoc) => (d.marks[i] ?? newMark())[k],
    set: (d: MapDoc, v: Mark[K]) => {
      const x = d.marks[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="地標" persistKey="treasure-map:marks">
        <PickList
          aria-label="地標"
          items={marks}
          selectedId={marks[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.marks))}
          create={() => newMark()}
          name={nameOf}
          meta={(m) => (m.route ? '路線' : '')}
          max={MAX_MARKS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有地標。"
        />
      </Section>
      {i >= 0 ? (
        <Section title="這個地標" persistKey="treasure-map:mark">
          <F.Pick
            label="種類"
            {...on('kind')}
            options={MARKS.map((v) => ({ value: v, label: MARK_LABEL[v] }))}
          />
          <F.Text label="名字" hint="可以不寫。" maxLength={20} testId="map-mark" {...on('name')} />
          <F.Switch label="路線經過這裡" {...on('route')} />
          <F.Slide label="大小" min={30} max={200} {...on('size')} />
        </Section>
      ) : null}
    </div>
  );
}
function MapTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="島" persistKey="treasure-map:island">
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="map-next"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一座島
        </Button>
        <F.Slide label="島的大小" unit="%" min={30} max={100} {...F.on('land')} />
        <F.Slide label="海岸多曲折" unit="%" min={0} max={100} {...F.on('rough')} />
        <F.Switch label="自動畫山和樹" {...F.on('scenery')} />
        <F.Switch label="海怪" {...F.on('monster')} />
        <F.Switch label="羅盤" {...F.on('compass')} />
        <F.Switch label="方格" {...F.on('grid')} />
      </Section>
      <Section title="字與紙" persistKey="treasure-map:paper">
        <F.Text label="標題" maxLength={30} testId="map-title" {...F.on('title')} />
        <F.Text label="下面的字" maxLength={80} {...F.on('verse')} />
        <F.Seg
          label="紙"
          {...F.on('paper')}
          options={PAPERS.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
        />
        <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('age')} />
        <F.Switch label="邊緣燒焦" {...F.on('burnt')} />
        <F.Color label="墨水" {...F.on('ink')} />
        <F.Color label="路線和叉" {...F.on('red')} />
      </Section>
      <Section title="撕成幾片" persistKey="treasure-map:pieces">
        <F.Seg<Pieces>
          label="幾片"
          {...F.on('pieces')}
          options={[
            { value: '1', label: '不撕' },
            { value: '2', label: '2' },
            { value: '3', label: '3' },
            { value: '4', label: '4' },
            { value: '6', label: '6' },
          ]}
        />
      </Section>
    </div>
  );
}
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [id, setId] = useState<string | null>(null);
  const [view, setView] = useState<'whole' | 'pieces'>('whole');
  const words = `${d.title}${d.verse}${d.marks.map((m) => m.name).join('')}北`;
  const tick = usePictureFonts(
    [
      [HAND_FONT, 400],
      [HAND_FONT, 700],
    ],
    words,
  );
  const split = d.pieces !== '1';
  const apart = split && view === 'pieces';
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const picture = useMemo(() => mapPicture(d, apart), [d, apart, tick]);
  const name = d.title.trim() || S.name;
  const picked = live.marks[pickedIndex(live.marks, id)]?.id ?? null;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="marks"
          items={[
            { value: 'marks', label: '地標', content: <MarksTab id={id} setId={setId} /> },
            { value: 'map', label: '島與紙', content: <MapTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name: apart ? `${name}-碎片` : name, picture }}
                  bundle={
                    split
                      ? {
                          label: '每一片（透明背景，ZIP）',
                          name: `${name}-碎片`,
                          build: () => ({
                            pictures: piecesOf(d).map((_, i) => ({
                              name: `${name}-第 ${i + 1} 片`,
                              picture: piecePicture(d, i),
                            })),
                          }),
                        }
                      : undefined
                  }
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {split ? (
            <Segmented
              aria-label="預覽"
              value={view}
              onValueChange={setView}
              options={[
                { value: 'whole', label: '整張（擺地標）' },
                { value: 'pieces', label: '撕開的樣子' },
              ]}
            />
          ) : null}
          <PictureStage picture={picture} label="藏寶圖預覽" testId="map-canvas">
            {apart ? null : (
              <PictureHandles
                width={W}
                height={H}
                label="地標的位置"
                items={live.marks.map((m, i) => ({
                  id: m.id,
                  label: nameOf(m, i),
                  x: m.x,
                  y: m.y,
                  w: m.size * 1.15,
                  h: m.size * 1.15,
                }))}
                selectedId={picked}
                onSelect={setId}
                onMove={(mid, x, y) =>
                  tool.edit((n) => {
                    const m = n.marks.find((k) => k.id === mid);
                    if (m) {
                      m.x = x;
                      m.y = y;
                    }
                  })
                }
                gesture={tool.gesture}
              />
            )}
          </PictureStage>
        </div>
      }
    />
  );
}
