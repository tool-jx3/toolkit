/** 遊戲大招特效：107 種立體的遊戲特效，換色、調整、轉鏡頭，存成透明的動圖或影片。規格：docs/refactor/specs/game-vfx.md */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Notice, Tabs } from '@/ui';
import { createCameraPad } from '@/ui/CameraPad';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { effectOf } from './catalog';
import { clipOf, posterOf, stage } from './clip';
import { assets, CAMERA_LIMITS, imageIds, tool } from './model';
import { OutputTab } from './OutputTab';
import { PickTab, type Sieve } from './PickTab';
import { S } from './strings';
import { TuneTab } from './TuneTab';
import { useModule } from './useModule';
import { ViewTab } from './ViewTab';

const files = docAssets(tool, assets, imageIds);
const { CameraPad } = createCameraPad(tool, CAMERA_LIMITS);
type Tab = 'pick' | 'tune' | 'view' | 'output';
export function App() {
  const later = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(later).filter((x): x is string => !!x),
  );
  const [tab, setTab] = useState<Tab>('pick');
  const [sieve, setSieve] = useState<Sieve>('all');
  const { module, error } = useModule(later);

  /* 只改標題時畫面不用重算 */
  const { title: _title, ...look } = later;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 逐項比較，內容一樣就用同一份
  const drawn = useMemo(() => later, Object.values(look));
  const picture = (drawn.picture && bitmaps.get(drawn.picture.id)) ?? null;
  const clip = useMemo(() => clipOf(drawn, { module, picture }), [drawn, module, picture]);
  const fine = useMemo(
    () => clipOf(drawn, { module, picture, fine: true }),
    [drawn, module, picture],
  );
  const playback = useClipPlayback(clip, clip.loop ? 0 : 0.4);

  /* 換特效：從頭播；停住的時候跳到看得到的那一刻 */
  const fresh = useRef(false);
  const { playing, onTimeChange } = playback;
  useEffect(() => {
    if (!fresh.current || !module) return;
    fresh.current = false;
    onTimeChange(playing ? 0 : posterOf(drawn) * clip.duration);
  }, [drawn, clip, module, playing, onTimeChange]);

  const name = `${S.name}-${later.title || effectOf(later.effect).name}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs<Tab>
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            {
              value: 'pick',
              label: '特效',
              content: (
                <PickTab
                  sieve={sieve}
                  onSieve={setSieve}
                  onWear={() => {
                    fresh.current = true;
                  }}
                />
              ),
            },
            { value: 'tune', label: '調整', content: <TuneTab /> },
            { value: 'view', label: '畫面', content: <ViewTab /> },
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab clip={fine} ready={!!module} name={name} playback={playback} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {stage() ? null : (
            <Notice tone="danger">
              這個瀏覽器不能用 WebGL2，畫不出特效。請更新瀏覽器，或打開「硬體加速」再試一次。
            </Notice>
          )}
          {error && <Notice tone="danger">{error}</Notice>}
          <PictureMotionStage
            clip={clip}
            playback={playback}
            label={`${S.name}：${effectOf(later.effect).name}`}
            testId="fx-canvas"
            surface="plain"
            defaultBackground={{ kind: 'dark' }}
          >
            <CameraPad />
            {!module && !error && (
              <p
                role="status"
                className="pointer-events-none absolute inset-x-0 bottom-3 m-0 text-center text-sm text-white"
              >
                正在準備「{effectOf(later.effect).name}」…
              </p>
            )}
          </PictureMotionStage>
        </div>
      }
    />
  );
}
