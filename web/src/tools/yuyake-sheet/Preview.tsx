/**
 * 預覽（規格 F40～F41）：角色卡放在可縮放的檢視區（PagedViewport）；配合寬度、縮小、放大。
 * 內容超過一頁 A4 時提醒（列印會分頁）。
 */
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mmToPx, stepZoom } from '@/core/paged';
import { Button, IconButton, Notice } from '@/ui';
import { PagedViewport, type PagedViewportHandle } from '@/ui/PagedViewport';
import type { Character, Rules } from './model';
import { SheetView } from './SheetView';
import { PAGE_HEIGHT_MM, SHEET_CSS, SHEET_ROOT_CLASS } from './sheetCss';
import { useView } from './store';
import { S } from './strings';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 3;
const FIT_MAX = 1.5;

/** 預覽排好的角色卡（列印、匯出 PNG 用） */
export const previewApi: { page: () => HTMLElement | null } = { page: () => null };

function useSheetStyle(): void {
  useLayoutEffect(() => {
    let el = document.getElementById('yuyake-sheet-style') as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement('style');
      el.id = 'yuyake-sheet-style';
      document.head.appendChild(el);
    }
    el.textContent = SHEET_CSS;
  }, []);
}

export function Preview({
  character,
  characters,
  rules,
}: {
  character: Character;
  characters: readonly Character[];
  rules: Rules;
}) {
  useSheetStyle();
  const zoomSetting = useView((v) => v.data.zoom);
  const vp = useRef<PagedViewportHandle>(null);
  const host = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [long, setLong] = useState(false);

  useEffect(() => {
    previewApi.page = () => host.current?.querySelector<HTMLElement>('.ys-page') ?? null;
    return () => {
      previewApi.page = () => null;
    };
  }, []);

  /* 配合寬度的倍率：檢視區寬度改變時重算 */
  useLayoutEffect(() => {
    const s = vp.current?.scroller;
    if (!s) return;
    const measure = () => {
      if (s.clientWidth > 0) setFit(vp.current?.fitWidthZoom(ZOOM_MIN, FIT_MAX) ?? 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(s);
    return () => ro.disconnect();
  }, []);

  /* 內容超過一頁 A4 嗎（排版尺寸，不受縮放影響） */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 角色或規則改變就重量
  useLayoutEffect(() => {
    const page = host.current?.querySelector<HTMLElement>('.ys-page');
    if (page) setLong(page.offsetHeight > mmToPx(PAGE_HEIGHT_MM) + 1);
  }, [character, characters, rules]);

  const z = zoomSetting === 'fit' ? fit : zoomSetting;
  const setZoom = (v: number | 'fit') => useView.getState().patch({ zoom: v });
  const step = (dir: number) => {
    const next = stepZoom(z, dir);
    if (next !== null) setZoom(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, next)));
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label={S.preview.zoom}>
        <IconButton
          label={S.preview.zoomOut}
          icon={<ZoomOut />}
          size="sm"
          onClick={() => step(-1)}
          disabled={z <= ZOOM_MIN + 1e-6 || stepZoom(z, -1) === null}
        />
        <span className="w-12 text-center text-sm tabular-nums" data-testid="zoom-value">
          {Math.round(z * 100)}%
        </span>
        <IconButton
          label={S.preview.zoomIn}
          icon={<ZoomIn />}
          size="sm"
          onClick={() => step(1)}
          disabled={z >= ZOOM_MAX - 1e-6 || stepZoom(z, 1) === null}
        />
        <Button
          size="sm"
          variant={zoomSetting === 'fit' ? 'secondary' : 'ghost'}
          icon={<Maximize2 />}
          aria-pressed={zoomSetting === 'fit'}
          onClick={() => setZoom('fit')}
        >
          {S.preview.fit}
        </Button>
      </div>
      {long ? (
        <Notice tone="info">
          <span data-testid="sheet-long">{S.preview.long}</span>
        </Notice>
      ) : null}
      <PagedViewport
        ref={vp}
        zoom={z}
        onZoomChange={(nz) => setZoom(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, nz)))}
        contentWidth={mmToPx(210)}
        minZoom={ZOOM_MIN}
        maxZoom={ZOOM_MAX}
        padding={12}
        aria-label={S.preview.region}
        className="h-[60dvh] rounded-md bg-surface-2 lg:h-[calc(100dvh-19rem)] lg:min-h-80"
      >
        <div ref={host} className={SHEET_ROOT_CLASS} data-testid="sheet-paper">
          <SheetView character={character} characters={characters} rules={rules} />
        </div>
      </PagedViewport>
    </div>
  );
}
