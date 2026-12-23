/** 滑鼠游標產生器：像素小人的整組游標。規格：docs/refactor/specs/cursor-maker.md */
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { loadBundledFont } from '@/core/fonts/bundled';
import { getImageData } from '@/core/image';
import { Section, Segmented, Tabs } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { playbackShortcuts } from '@/ui/playbackShortcuts';
import { type Playback, usePlaybackFrame } from '@/ui/usePlayback';
import { FRAMES } from './compose';
import { Downloads } from './Downloads';
import { type FrameSet, frameSet, type Pixelated } from './frames';
import { assets, imageIds, titleOf, tool } from './model';
import type { Role } from './parts';
import { pixelate } from './pixelate';
import { SIZES } from './raster';
import { ActTab, BoardTab, CharacterTab, ColorTab, SymbolTab } from './Settings';
import { CELLS, showcaseClip } from './showcase';
import { ROLE, S } from './strings';
import { TryOut } from './TryOut';

const files = docAssets(tool, assets, imageIds);

/** 預覽上面疊一層按鈕：點哪一格就改哪個游標 */
function Cells({ role, onRole }: { role: Role; onRole: (r: Role) => void }) {
  return (
    <div className="absolute inset-0">
      {CELLS.map((c) => (
        <button
          key={c.role}
          type="button"
          title={ROLE[c.role]}
          aria-label={ROLE[c.role]}
          aria-pressed={c.role === role}
          data-testid={`cursor-cell-${c.role}`}
          onClick={() => onRole(c.role)}
          className="focus-visible:focus-ring absolute cursor-pointer border-solid border-transparent bg-transparent hover:border-accent aria-pressed:border-accent"
          style={{
            left: `${c.x * 100}%`,
            top: `${c.y * 100}%`,
            width: `${c.width * 100}%`,
            height: `${c.height * 100}%`,
            borderWidth: 'calc(3px / var(--stage-scale, 1))',
            borderRadius: 'calc(6px / var(--stage-scale, 1))',
          }}
        />
      ))}
    </div>
  );
}
function SizeOne({
  set,
  role,
  size,
  pace,
  playback,
}: {
  set: FrameSet;
  role: Role;
  size: number;
  pace: number;
  playback: Playback;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const draw = useCallback(
    (time: number) => {
      const t = Math.min(FRAMES - 1, Math.floor((time * 60) / pace + 1e-6));
      const b = set.bitmap(role, t, size);
      ref.current
        ?.getContext('2d')
        ?.putImageData(
          new ImageData(new Uint8ClampedArray(b.data.slice().buffer), size, size),
          0,
          0,
        );
    },
    [set, role, size, pace],
  );
  usePlaybackFrame(playback.clock, draw, { layout: true });
  return (
    <figure className="m-0 flex flex-col items-center gap-1">
      <canvas
        ref={ref}
        width={size}
        height={size}
        role="img"
        aria-label={`${ROLE[role]} ${size} px`}
      />
      <figcaption className="text-xs tabular-nums text-muted">{size}</figcaption>
    </figure>
  );
}
function Sizes(p: { set: FrameSet; role: Role; pace: number; playback: Playback }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="m-0 text-sm text-fg" data-testid="cursor-selected">
        <b>{ROLE[p.role]}</b>
        <span className="text-muted">　實際大小（px）</span>
      </p>
      <div
        className="checker flex shrink-0 flex-wrap items-end gap-4 rounded-md border border-border p-3"
        data-testid="cursor-sizes"
      >
        {SIZES.map((size) => (
          <SizeOne key={size} size={size} {...p} />
        ))}
      </div>
    </div>
  );
}

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const [role, setRole] = useState<Role>('arrow');
  const [tab, setTab] = useState('character');
  const [view, setView] = useState<'set' | 'try'>('set');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void loadBundledFont('cubic-11')
      .catch(() => undefined)
      .then(() => setReady(true));
  }, []);
  const { bitmaps } = useAssetBitmaps(assets, imageIds(d));
  const images = useMemo<Pixelated>(() => {
    const m = new Map<
      string,
      { figure: ReturnType<typeof pixelate>; center: ReturnType<typeof pixelate> }
    >();
    for (const [id, b] of bitmaps) {
      const px = getImageData(b);
      m.set(id, {
        figure: pixelate(px, d.pixel, 'figure'),
        center: pixelate(px, d.pixel, 'center'),
      });
    }
    return m;
  }, [bitmaps, d.pixel]);
  const set = useMemo(() => frameSet(d, images), [d, images]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（ready 變了）要重畫
  const clip = useMemo(() => showcaseClip(d, set), [d, set, ready]);
  const playback = useClipPlayback(clip);
  const { toggle, onTimeChange, pause } = playback;
  const shortcuts = useMemo(
    () =>
      playbackShortcuts({
        toggle,
        rewind: () => {
          pause();
          onTimeChange(0);
        },
      }),
    [toggle, onTimeChange, pause],
  );
  /* 點格子就切到「動作」；已經在看別的分頁時也切過去 */
  const choose = (r: Role) => {
    setRole(r);
    if (tab === 'character' || tab === 'color' || tab === 'board') setTab('act');
  };
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={shortcuts}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'character', label: '角色', content: <CharacterTab /> },
            { value: 'act', label: '動作', content: <ActTab role={role} setRole={setRole} /> },
            { value: 'symbol', label: '符號', content: <SymbolTab /> },
            { value: 'color', label: '顏色', content: <ColorTab /> },
            { value: 'board', label: '展示圖', content: <BoardTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Downloads images={images} role={role} />
                  <Section
                    title="展示圖"
                    description="17 個排成一張，放在社群或配布頁上。"
                    persistKey="cursor-maker:showcase"
                  >
                    <PictureMotionExport
                      clip={clip}
                      name={`${titleOf(d)}-展示圖`}
                      playback={playback}
                      fps={60 / d.pace}
                      fpsOptions={[60 / d.pace]}
                      scaleOptions={[1, 2]}
                    />
                  </Section>
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'set', label: '整組' },
              { value: 'try', label: '試用' },
            ]}
          />
          {view === 'set' ? (
            <>
              <PictureMotionStage
                clip={clip}
                label="整組游標"
                testId="cursor-set"
                maxViewportHeight="min(56dvh, 520px)"
                playback={playback}
              >
                <Cells role={role} onRole={choose} />
              </PictureMotionStage>
              <Sizes set={set} role={role} pace={d.pace} playback={playback} />
            </>
          ) : (
            <TryOut set={set} pace={d.pace} role={role} onRole={choose} />
          )}
        </div>
      }
    />
  );
}
