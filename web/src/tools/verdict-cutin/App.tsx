/** 劇本判定 cut-in：報出劇本名，再亮出結果的一整套透明動圖。規格：docs/refactor/specs/verdict-cutin.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Segmented, Tabs } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { clipSample, polishTab, usePictureDoc, usePolishedClip } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { clipOf, cutinClip, restOf, SHEET_CELL, sheetGrid } from './draw/clip';
import { lettersOf } from './draw/letters';
import { assets, type CutinDoc, imageIds, tool } from './model';
import { OutputTab } from './OutputTab';
import { S } from './strings';
import { LookTab, MotionTab, PresetTab, WordsTab } from './tabs';

const files = docAssets(tool, assets, imageIds);

/** 全部一起看時，每一格是一顆可以按的透明按鈕 */
function SheetButtons({ d, onPick }: { d: CutinDoc; onPick: (i: number) => void }) {
  const { cells, width, height } = sheetGrid(d.verdicts.length);
  return (
    <div className="absolute inset-0">
      {cells.map(([x, y], i) => (
        <button
          key={d.verdicts[i]!.id}
          type="button"
          aria-label={`改「${d.verdicts[i]!.title || `第 ${i + 1} 種`}」`}
          onClick={() => onPick(i)}
          className="focus-visible:focus-ring absolute rounded-lg hover:bg-white/5"
          style={{
            left: `${(x / width) * 100}%`,
            top: `${(y / height) * 100}%`,
            width: `${(SHEET_CELL / width) * 100}%`,
            height: `${(SHEET_CELL / height) * 100}%`,
          }}
        />
      ))}
    </div>
  );
}

export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const [tab, setTab] = useState('preset');
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const text = lettersOf(d);
  const fontsA = usePictureFonts([[d.titleFont.family, d.titleFont.weight]], text.title);
  const fontsB = usePictureFonts([[d.font.family, d.font.weight]], text.big);
  const fontsC = usePictureFonts([[d.subFont.family, d.subFont.weight]], text.small);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const raw = useMemo(() => clipOf(d, bitmaps), [d, bitmaps, fontsA, fontsB, fontsC]);
  const clip = usePolishedClip(
    raw,
    tool.use((v) => v.polish),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const sample = useMemo(
    () => clipSample(cutinClip(d, d.verdicts[d.current] ?? d.verdicts[0]!, bitmaps), restOf(d)),
    [d, bitmaps, fontsA, fontsB, fontsC],
  );
  const playback = useClipPlayback(clip, 0.7);
  return (
    <DocToolShell
      tool={tool}
      pictureFonts={false}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'preset', label: '範本', content: <PresetTab /> },
            { value: 'words', label: '文字', content: <WordsTab /> },
            { value: 'look', label: '外觀', content: <LookTab /> },
            { value: 'motion', label: '演出', content: <MotionTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab clip={clip} playback={playback} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<string>
            aria-label="看哪一種"
            className="flex-wrap"
            value={d.sheet ? 'all' : `${d.current}`}
            onValueChange={(v) =>
              tool.edit((q) => {
                q.sheet = v === 'all';
                if (v !== 'all') q.current = Number(v);
              })
            }
            options={[
              { value: 'all', label: '全部一起看' },
              ...d.verdicts.map((v, i) => ({
                value: `${i}`,
                label: v.title.trim() || `第 ${i + 1} 種`,
              })),
            ]}
          />
          <PictureMotionStage
            clip={clip}
            playback={playback}
            label={`${S.name}預覽`}
            testId="verdict-canvas"
            /* 透明的動圖，要看疊在場景上的樣子 */
            surface="plain"
            defaultBackground={{ kind: 'dark' }}
          >
            {d.sheet ? (
              <SheetButtons
                d={d}
                onPick={(i) => {
                  tool.edit((q) => {
                    q.sheet = false;
                    q.current = i;
                  });
                  setTab('words');
                }}
              />
            ) : null}
          </PictureMotionStage>
        </div>
      }
    />
  );
}
