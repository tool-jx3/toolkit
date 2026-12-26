/** 科幻彈出視窗：面板或自己的圖，像全像投影一樣彈出來。規格：docs/refactor/specs/holo-popup.md */
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Segmented, Tabs } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { clipSample, polishTab, usePictureDoc, usePolishedClip } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { popupClip } from './clip';
import { assets, imageIds, pageName, tool } from './model';
import { OutputTab } from './OutputTab';
import { lettersOf } from './panel';
import { S } from './strings';
import { ContentTab, LookTab, MotionTab, PresetTab } from './tabs';

const files = docAssets(tool, assets, imageIds);

export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const [tab, setTab] = useState('preset');
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const text = useMemo(() => lettersOf(d), [d]);
  const fontsA = usePictureFonts([[d.titleFont.family, d.titleFont.weight]], text.title);
  const fontsB = usePictureFonts(
    [
      [d.font.family, d.font.weight],
      [d.font.family, Math.min(900, Math.max(700, d.font.weight + 200))],
    ],
    text.body,
  );
  const fontsC = usePictureFonts([[d.codeFont.family, d.codeFont.weight]], text.code);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const raw = useMemo(
    () => popupClip(d, d.pages[d.current] ?? d.pages[0]!, bitmaps),
    [d, bitmaps, fontsA, fontsB, fontsC],
  );
  const clip = usePolishedClip(
    raw,
    tool.use((v) => v.polish),
  );
  const sample = useMemo(() => clipSample(raw, raw.rest), [raw]);
  const playback = useClipPlayback(clip, d.repeat ? 0 : 1);
  /* 系統設定減少動態時不會自動播，停在成品而不是空白的第一格 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在開頁時做一次
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      playback.onTimeChange(raw.rest);
  }, []);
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
            { value: 'content', label: '內容', content: <ContentTab /> },
            { value: 'look', label: '外觀', content: <LookTab /> },
            { value: 'motion', label: '動態', content: <MotionTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab clip={clip} rest={raw.rest} playback={playback} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {d.pages.length > 1 ? (
            <Segmented<string>
              aria-label="看哪一張"
              className="flex-wrap"
              value={`${d.current}`}
              onValueChange={(v) =>
                tool.edit((q) => {
                  q.current = Number(v);
                })
              }
              options={d.pages.map((p, i) => ({ value: `${i}`, label: pageName(p, i) }))}
            />
          ) : null}
          <PictureMotionStage
            clip={clip}
            playback={playback}
            label={`${S.name}預覽`}
            testId="popup-canvas"
            /* 透明的動圖，要看疊在場景上的樣子 */
            surface="plain"
            defaultBackground={{ kind: 'dark' }}
          />
        </div>
      }
    />
  );
}
