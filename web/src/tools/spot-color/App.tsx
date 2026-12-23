/** 限定色立繪：立繪變成幾個顏色加大片留白，再疊上裝飾。規格：docs/refactor/specs/spot-color.md */
import { useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { peekArt, useArts } from '@/core/artlib/sources';
import { useAssetBitmaps } from '@/core/assets';
import { imageSize } from '@/core/image';
import { Button, Notice, Tabs } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { Stage } from '@/ui/Stage';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { ArrangeLayer, ItemList, QuickBar } from './Arrange';
import { FIGURE, findItem } from './actions';
import { FIGURE_H, FIGURE_W } from './figure';
import { Inspector } from './Inspector';
import { artsOf, assets, imageIds, sizeOf } from './model';
import { OutputTab } from './OutputTab';
import { tool } from './presets';
import { usePresetThumbs, useSpotPreview } from './render';
import { S } from './strings';
import { FigureTab, PresetTab, ToneTab } from './tabs';

const files = docAssets(tool, assets, imageIds);
type Tab = 'preset' | 'figure' | 'tone' | 'items' | 'out';
const FONTS: readonly (readonly [string, number])[] = [
  ['Noto Sans TC', 700],
  ['Noto Sans TC', 900],
  ['Noto Serif TC', 700],
  ['Noto Serif TC', 900],
];

export function App() {
  useAssetCleanup(tool, assets, imageIds);
  const live = tool.use((v) => v);
  const d = useDeferredValue(live);
  const [tab, setTab] = useState<Tab>('preset');
  const [picked, setPicked] = useState<string | null>(null);
  const selected =
    picked === FIGURE ? (live.solo ? null : FIGURE) : findItem(live, picked) ? picked : null;
  /* 點畫面上的東西就換到它的設定；取消選取時留在原來的分頁 */
  const select = useCallback((id: string | null) => {
    setPicked(id);
    if (id) setTab((t) => (id === FIGURE ? (t === 'tone' ? t : 'figure') : 'items'));
  }, []);

  const arts = useArts(useMemo(() => artsOf(d), [d]));
  const { bitmaps, missing } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const own = d.image ? bitmaps.get(d.image.id) : undefined;
  const words = d.items.filter((i) => i.kind === 'text').map((i) => i.text);
  const letters = usePictureFonts(words.length ? FONTS : [], words.join(''));

  const canvas = useRef<HTMLCanvasElement>(null);
  const { ready, busy, failed } = useSpotPreview(canvas, d, own, `${arts.tick}-${letters}`);
  const ownKey = d.image?.id;
  const thumbs = usePresetThumbs(
    useMemo(
      () => (ownKey && own ? { id: ownKey, bitmap: own, cut: d.cut } : null),
      [ownKey, own, d.cut],
    ),
    !ready || (!!d.image && !own),
  );
  const [w, h] = sizeOf(d);
  const art = !d.image && d.sample.startsWith('art:') ? peekArt(d.sample.slice(4)) : undefined;
  const ratio = d.image
    ? d.image.height / d.image.width
    : d.sample.startsWith('art:')
      ? art
        ? imageSize(art).height / imageSize(art).width
        : 0
      : FIGURE_H / FIGURE_W;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      onReset={() => setPicked(null)}
      settings={
        <Tabs<Tab>
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'preset', label: '範本', content: <PresetTab thumbs={thumbs} /> },
            { value: 'figure', label: '立繪', content: <FigureTab hasImage={!!live.image} /> },
            { value: 'tone', label: '分色', content: <ToneTab /> },
            {
              value: 'items',
              label: '裝飾',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <ItemList selected={selected} onSelect={select} />
                  {selected && selected !== FIGURE ? (
                    <Inspector id={selected} />
                  ) : (
                    <p className="m-0 text-sm text-muted">
                      點清單或畫面上的裝飾，這裡就會出現它的設定。
                    </p>
                  )}
                </div>
              ),
            },
            { value: 'out', label: '匯出', content: <OutputTab /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Stage
            width={w}
            height={h}
            aria-label="限定色立繪的預覽"
            maxViewportHeight="min(76dvh, 860px)"
          >
            <canvas
              ref={canvas}
              data-testid="spot-canvas"
              data-busy={busy}
              className="block size-full"
            />
            {tab === 'out' ? null : (
              <ArrangeLayer selected={selected} onSelect={select} ratio={ratio} />
            )}
          </Stage>
          {tab === 'out' ? null : <QuickBar selected={selected} onSelect={select} />}
          {ready ? null : <p className="m-0 text-sm text-muted">正在畫第一張…</p>}
          {failed ? (
            <Notice
              tone="danger"
              action={
                <Button size="sm" onClick={() => location.reload()}>
                  重新整理
                </Button>
              }
            >
              這張圖算不出來，請重新整理；還是不行就換一張小一點的圖。
            </Notice>
          ) : null}
          {arts.failed ? (
            <Notice tone="warning">有內建的圖沒有下載成功，請檢查網路後重新整理。</Notice>
          ) : null}
          {missing.length ? (
            <Notice tone="warning">上傳的立繪讀不到了，請重新放一次。</Notice>
          ) : null}
        </div>
      }
    />
  );
}
