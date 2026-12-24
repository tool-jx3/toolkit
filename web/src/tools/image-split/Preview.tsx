/**
 * 預覽欄：切法預覽（F30）、切割與進度（F31、F32）、結果（F33～F35、F44、F50）。
 */
import { Download, FolderArchive, Scissors, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatBytes } from '@/core/files';
import {
  Button,
  IconButton,
  Notice,
  ProgressBar,
  Stage,
  TextOutputPanel,
  useToast,
  withShortcut,
} from '@/ui';
import { SampleButton, SamplePicture } from '@/ui/SampleCover';
import {
  cancelSplit,
  downloadRoomZip,
  downloadTile,
  downloadZip,
  listText,
  type ResultTile,
  resultTiles,
  startSplit,
} from './actions';
import { cellText, type Grid, gridTiles, tileCount } from './grid';
import { MAX_TILES } from './model';
import type { Plan } from './plan';
import { loadSample } from './sample';
import samplePicture from './sample.webp';
import type { SourceImage } from './source';
import { useRun, useSource } from './store';
import { num, S } from './strings';
import { tileNumber } from './text';

/** 預覽圖的長邊上限（輸出照原解析度） */
const PREVIEW_MAX = 2048;

/** 第一格的縮圖（長邊 2048 px 以內） */
function usePreviewBitmap(source: SourceImage | null): ImageBitmap | null {
  const [bmp, setBmp] = useState<ImageBitmap | null>(null);
  useEffect(() => {
    if (!source) {
      setBmp(null);
      return;
    }
    let alive = true;
    const k = Math.min(1, PREVIEW_MAX / Math.max(source.width, source.height));
    const data = new ImageData(source.frames[0], source.width, source.height);
    createImageBitmap(data, {
      resizeWidth: Math.max(1, Math.round(source.width * k)),
      resizeHeight: Math.max(1, Math.round(source.height * k)),
      resizeQuality: 'high',
    })
      .then((b) => {
        if (alive) setBmp(b);
        else b.close();
      })
      .catch(() => {
        if (alive) setBmp(null);
      });
    return () => {
      alive = false;
    };
  }, [source]);
  useEffect(() => () => bmp?.close(), [bmp]);
  return bmp;
}

function PreviewCanvas({
  bitmap,
  total,
  scaled,
}: {
  bitmap: ImageBitmap | null;
  total: { w: number; h: number };
  scaled: { width: number; height: number };
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const k = Math.min(1, PREVIEW_MAX / Math.max(total.w, total.h));
  const cw = Math.max(1, Math.round(total.w * k));
  const ch = Math.max(1, Math.round(total.h * k));
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!bitmap) return;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, scaled.width * k, scaled.height * k);
  }, [bitmap, k, scaled.width, scaled.height]);
  return <canvas ref={ref} width={cw} height={ch} className="absolute inset-0 block size-full" />;
}

/** 切線、補邊、編號（座標＝補邊後的整張圖的 px） */
function GridOverlay({
  grid,
  unit,
  scaled,
  selected,
}: {
  grid: Grid;
  unit: number;
  scaled: { width: number; height: number };
  selected: number | null;
}) {
  const W = grid.x.total;
  const H = grid.y.total;
  const tiles = gridTiles(grid, unit);
  const count = tiles.length;
  const label = Math.max(8, Math.min(...tiles.map((t) => Math.min(t.w, t.h))) * 0.22);
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 block size-full"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
    >
      <defs>
        <pattern
          id="image-split-pad"
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="12" height="12" fill="var(--surface)" fillOpacity="0.55" />
          <line x1="0" y1="0" x2="0" y2="12" stroke="var(--text-muted)" strokeWidth="4" />
        </pattern>
      </defs>
      {scaled.width < W && (
        <rect
          x={scaled.width}
          y={0}
          width={W - scaled.width}
          height={H}
          fill="url(#image-split-pad)"
        />
      )}
      {scaled.height < H && (
        <rect
          x={0}
          y={scaled.height}
          width={scaled.width}
          height={H - scaled.height}
          fill="url(#image-split-pad)"
        />
      )}
      {tiles.map((t) => (
        <rect
          key={t.index}
          x={t.x}
          y={t.y}
          width={t.w}
          height={t.h}
          fill={selected === t.index ? 'var(--accent)' : 'none'}
          fillOpacity={selected === t.index ? 0.25 : 0}
          stroke={selected === t.index ? 'var(--accent)' : 'var(--text)'}
          strokeWidth={selected === t.index ? 3 : 1.5}
          strokeDasharray={selected === t.index ? undefined : '6 4'}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {tiles.map((t) => (
        <text
          key={`n${t.index}`}
          x={t.x + t.w / 2}
          y={t.y + t.h / 2}
          fontSize={label}
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--text)"
          stroke="var(--bg)"
          strokeWidth={label * 0.12}
          paintOrder="stroke"
          fontWeight={700}
        >
          {tileNumber(t.index, count)}
        </text>
      ))}
    </svg>
  );
}

function Progress() {
  const run = useRun();
  if (run.status !== 'running') return null;
  const p = run.progress;
  const text = p ? S.splitting(p.pass, p.done, p.total) : S.preparing;
  return (
    <div className="flex flex-col gap-1.5" data-testid="split-progress">
      <div className="flex items-center gap-2">
        <ProgressBar
          value={p ? p.done / Math.max(1, p.total) : null}
          label={text}
          className="flex-1"
        />
        <Button size="sm" variant="ghost" icon={<X />} onClick={cancelSplit}>
          {S.cancel}
        </Button>
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        {text}
      </p>
    </div>
  );
}

function TileRow({
  plan,
  tile,
  count,
  selected,
}: {
  plan: Plan;
  tile: ResultTile;
  count: number;
  selected: boolean;
}) {
  return (
    <li
      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 border-border border-b px-2 py-1.5 text-sm last:border-b-0 data-[selected=true]:bg-accent-soft"
      data-selected={selected}
      data-testid="tile-row"
    >
      <button
        type="button"
        className="focus-ring rounded-sm font-mono font-semibold text-accent"
        aria-pressed={selected}
        aria-label={`${S.colNo} ${tileNumber(tile.index, count)}`}
        onClick={() => useRun.setState({ selected: selected ? null : tile.index })}
      >
        {tileNumber(tile.index, count)}
      </button>
      <div className="min-w-0">
        <div className="truncate" title={tile.fileName}>
          {tile.fileName}
        </div>
        <div className="flex flex-wrap gap-x-3 text-muted text-xs">
          <span>
            X {cellText(tile.cx)}、Y {cellText(tile.cy)}
          </span>
          <span>
            {cellText(tile.cw)} × {cellText(tile.ch)} 格
          </span>
          <span>
            {num(tile.w)} × {num(tile.h)} px
          </span>
          <span data-testid="tile-bytes">{formatBytes(tile.bytes.length)}</span>
        </div>
      </div>
      <IconButton
        size="sm"
        variant="ghost"
        label={S.downloadTile(tile.fileName)}
        icon={<Download />}
        onClick={() => downloadTile(plan, tile)}
      />
    </li>
  );
}

function Results({ plan }: { plan: Plan }) {
  const toast = useToast();
  const result = useRun((s) => s.result);
  const status = useRun((s) => s.status);
  const error = useRun((s) => s.error);
  const selected = useRun((s) => s.selected);
  const [building, setBuilding] = useState(false);
  const valid = !!result && result.key === plan.key;
  const tiles = useMemo(
    () => (result && valid ? resultTiles(plan, result.tiles) : []),
    [plan, result, valid],
  );
  const text = useMemo(
    () => (result && valid ? listText(plan, result, tiles) : ''),
    [plan, result, valid, tiles],
  );
  if (status === 'error' && error)
    return (
      <Notice tone="danger">
        <span data-testid="split-error">{error}</span>
      </Notice>
    );
  if (status === 'cancelled') return <Notice tone="info">{S.cancelled}</Notice>;
  if (!result) return null;
  if (!valid)
    return (
      <Notice tone="warning">
        <span data-testid="stale">{S.stale}</span>
      </Notice>
    );
  const total = tiles.reduce((s, t) => s + t.bytes.length, 0);
  const largest = Math.max(...tiles.map((t) => t.bytes.length));
  const refined = tileCount(result.grid) !== tileCount(result.initial);
  const notify = (n: { title: string; tone: 'info' | 'success' | 'warning' | 'danger' }) =>
    toast(n);
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="results">
      {refined && (
        <Notice tone="info">
          <span data-testid="refined">
            {S.refined(
              plan.limit / 1000,
              result.grid.y.count,
              result.grid.x.count,
              result.initial.y.count,
              result.initial.x.count,
            )}
            {plan.format.format === 'png' && tileCount(result.grid) >= 4 * tileCount(result.initial)
              ? ` ${S.photoHint}`
              : ''}
          </span>
        </Notice>
      )}
      <p className="text-sm" data-testid="result-summary">
        {S.resultSummary(tiles.length, total, largest)}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          icon={<Download />}
          onClick={() => downloadZip(plan, tiles, text, notify)}
        >
          {S.downloadZip}
        </Button>
        <Button
          icon={<FolderArchive />}
          loading={building}
          onClick={async () => {
            setBuilding(true);
            try {
              await downloadRoomZip(plan, tiles, notify);
            } finally {
              setBuilding(false);
            }
          }}
        >
          {S.downloadRoom}
        </Button>
      </div>
      <div>
        <h3 className="mb-1 font-semibold text-sm">{S.tileList}</h3>
        <ul
          className="max-h-80 overflow-y-auto rounded-md border border-border bg-surface"
          aria-label={S.tileList}
        >
          {tiles.map((t) => (
            <TileRow
              key={t.index}
              plan={plan}
              tile={t}
              count={tiles.length}
              selected={selected === t.index}
            />
          ))}
        </ul>
      </div>
      <TextOutputPanel
        title={S.listTitle}
        text={text}
        hint={S.listHint}
        font="mono"
        messages={{ copied: S.copied }}
      />
    </div>
  );
}

export function Preview({ plan }: { plan: Plan | null }) {
  const toast = useToast();
  const source = useSource((s) => (plan && s.id === plan.image.id ? s.source : null));
  const sourceStatus = useSource((s) => s.status);
  const bitmap = usePreviewBitmap(source);
  const run = useRun();
  const result = run.result && plan && run.result.key === plan.key ? run.result : null;
  const grid = result?.grid ?? plan?.grid ?? null;
  if (!plan || !grid) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-border border-dashed p-6 text-center text-muted text-sm">
        <SamplePicture src={samplePicture} alt="一張大圖標好切線與編號" className="max-h-80" />
        {S.emptyPreview}
        <SampleButton onUse={() => loadSample(toast)} />
      </div>
    );
  }
  const total = { w: grid.x.total, h: grid.y.total };
  const running = run.status === 'running';
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Stage
        width={total.w}
        height={total.h}
        defaultBackground={{ kind: 'checker' }}
        maxViewportHeight="min(46dvh, 440px)"
      >
        <div
          className="relative size-full"
          data-testid="preview"
          role="img"
          aria-label={S.previewLabel}
        >
          <PreviewCanvas bitmap={bitmap} total={total} scaled={plan.scaled} />
          {/* 1 格比上限大時切不了：不畫切線（格子沒有意義） */}
          {!plan.impossible && (
            <GridOverlay
              grid={grid}
              unit={plan.input.unit}
              scaled={plan.scaled}
              selected={result ? run.selected : null}
            />
          )}
        </div>
      </Stage>
      {sourceStatus === 'missing' && <Notice tone="warning">{S.imageMissing}</Notice>}
      {sourceStatus === 'error' && <Notice tone="danger">{S.decodeError(plan.image.name)}</Notice>}
      {plan.impossible ? (
        <p className="text-danger text-sm" data-testid="plan-summary">
          {S.unitTooBig}
        </p>
      ) : (
        <p className="text-sm" data-testid="plan-summary">
          {S.planSummary(
            plan.grid.y.count,
            plan.grid.x.count,
            cellText(plan.totalCells.w),
            cellText(plan.totalCells.h),
          )}
          {plan.image.animated ? `；${S.firstFrame}` : ''}
        </p>
      )}
      {plan.tooMany && (
        <p className="text-danger text-sm" role="alert">
          {S.tooManyTiles(plan.count, MAX_TILES)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          icon={<Scissors />}
          title={withShortcut(S.splitButton, 'mod+enter')}
          disabled={!plan.ready || sourceStatus !== 'ready' || running}
          onClick={() => void startSplit(plan)}
          data-testid="split"
        >
          {S.splitButton}
        </Button>
      </div>
      <Progress />
      <Results plan={plan} />
    </div>
  );
}
