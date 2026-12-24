/** 插圖調整與消除：調整明暗顏色、消掉多餘的東西、加簽名，一次處理很多張。規格：docs/refactor/specs/illust-touchup.md */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ensureFont } from '@/core/fonts';
import { IconButton, Notice, Segmented, type Shortcut, Tabs } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { useModelCache } from '@/ui/ModelDownload';
import { useFacesVersion } from '@/ui/usePictureFaces';
import { go } from './actions';
import { requestAdjust, useAdjust } from './adjust';
import { modelSpec } from './lama';
import {
  assets,
  currentOf,
  fileIds,
  type PaintTool,
  type Sign,
  setSide,
  sideNow,
  tool,
  useSide,
} from './model';
import { AddImages, AdjustTab, EraseTab, eraseNow, ImagesTab, OutputTab, SignTab } from './panels';
import { PAINT_LABEL, S, type Tab, VIEW_LABEL, VIEWS, type ViewMode } from './strings';
import { Viewer } from './Viewer';

const files = docAssets(tool, assets, fileIds);
const spec = modelSpec();
const PAINTS: readonly PaintTool[] = ['paint', 'unpaint', 'move'];

/** 簽名的字型載好了會變的數字 */
function useSignFont(s: Sign): number {
  const [tick, setTick] = useState(0);
  const faces = useFacesVersion();
  const { family, weight } = s.font;
  const on = s.on && s.kind === 'text';
  useEffect(() => {
    if (!on) return;
    let alive = true;
    void ensureFont(family, weight ?? 400, s.text || 'A').then(() => {
      if (alive) setTick((n) => n + 1);
    });
    return () => {
      alive = false;
    };
  }, [on, family, weight, s.text]);
  return tick + faces * 1000;
}

export function App() {
  useAssetCleanup(tool, assets, fileIds);
  const model = useModelCache(spec);
  const images = tool.use((d) => d.images);
  const look = tool.use((d) => d.look);
  const strength = tool.use((d) => d.strength);
  const auto = tool.use((d) => d.auto);
  const amount = tool.use((d) => d.amount);
  const sign = tool.use((d) => d.sign);
  const current = useSide((s) => s.data.current);
  const paint = useSide((s) => s.data.tool);
  const error = useAdjust((s) => s.error);
  const item = currentOf(images, current);
  const [tab, setTab] = useState<Tab>('images');
  const [view, setView] = useState<ViewMode>('split');
  const fontTick = useSignFont(sign);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 塗的筆畫不影響底圖，只看原圖與補好的塊
  useEffect(() => {
    requestAdjust(item, { look, strength, auto, amount });
  }, [item?.id, item?.asset, item?.patches, look, strength, auto, amount]);

  /* 消除、簽名要看完成的樣子；對照的分隔線會擋到 */
  const views: readonly ViewMode[] =
    tab === 'erase' || tab === 'sign' ? VIEWS.filter((v) => v !== 'split') : VIEWS;
  const shown = views.includes(view) ? view : 'after';

  const shortcuts = useMemo<Shortcut[]>(() => {
    const brush = (k: number) => () =>
      setSide({
        brush: Math.min(200, Math.max(2, Math.round(sideNow().brush * k + (k > 1 ? 1 : -1)))),
      });
    const pick = (t: PaintTool) => () => {
      setTab('erase');
      setSide({ tool: t });
    };
    const erasing = '消除';
    const looking = '看圖';
    return [
      { keys: 'b', label: '塗要消掉的地方', group: erasing, handler: pick('paint') },
      { keys: 'e', label: '擦掉塗的', group: erasing, handler: pick('unpaint') },
      { keys: 'v', label: '移動畫面', group: erasing, handler: pick('move') },
      { keys: '[', label: '筆細一點', group: erasing, handler: brush(1 / 1.2) },
      { keys: ']', label: '筆粗一點', group: erasing, handler: brush(1.2) },
      { keys: 'x', label: '消掉塗的地方', group: erasing, handler: () => void eraseNow(model) },
      { keys: '1', label: VIEW_LABEL.split, group: looking, handler: () => setView('split') },
      { keys: '2', label: VIEW_LABEL.after, group: looking, handler: () => setView('after') },
      { keys: '3', label: VIEW_LABEL.before, group: looking, handler: () => setView('before') },
      { keys: 'a', label: '上一張', group: looking, handler: () => go(-1) },
      { keys: 'd', label: '下一張', group: looking, handler: () => go(1) },
    ];
  }, [model]);

  const at = item ? images.indexOf(item) : -1;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={shortcuts}
      pictureFonts={false}
      {...files}
      settings={
        <Tabs<Tab>
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'images', label: '圖片', content: <ImagesTab /> },
            { value: 'adjust', label: '調整', content: <AdjustTab /> },
            { value: 'erase', label: '消除', content: <EraseTab model={model} item={item} /> },
            { value: 'sign', label: '簽名', content: <SignTab /> },
            { value: 'output', label: '匯出', content: <OutputTab item={item} /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {item ? (
            <>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Segmented<ViewMode>
                  aria-label="看哪一種"
                  value={shown}
                  onValueChange={setView}
                  options={views.map((value) => ({ value, label: VIEW_LABEL[value] }))}
                />
                {tab === 'erase' ? (
                  <Segmented<PaintTool>
                    aria-label="在圖上做什麼"
                    value={paint}
                    onValueChange={(v) => setSide({ tool: v })}
                    options={PAINTS.map((value) => ({ value, label: PAINT_LABEL[value] }))}
                  />
                ) : null}
                {images.length > 1 ? (
                  <div className="ml-auto flex items-center gap-1">
                    <IconButton
                      label="上一張"
                      icon={<ChevronLeft />}
                      disabled={at <= 0}
                      onClick={() => go(-1)}
                    />
                    <output className="text-sm tabular-nums" data-testid="counter">
                      {at + 1}／{images.length}
                    </output>
                    <IconButton
                      label="下一張"
                      icon={<ChevronRight />}
                      disabled={at >= images.length - 1}
                      onClick={() => go(1)}
                    />
                  </div>
                ) : null}
              </div>
              <Viewer item={item} tab={tab} view={shown} onView={setView} fontTick={fontTick} />
              <p className="m-0 truncate text-sm text-muted" data-testid="file-name">
                {item.name}（{item.width} × {item.height}）
              </p>
              {error ? <Notice tone="danger">{error}</Notice> : null}
            </>
          ) : (
            <AddImages big />
          )}
        </div>
      }
    />
  );
}
