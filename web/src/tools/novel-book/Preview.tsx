/** 右邊的書頁：跨頁、單頁、捲動、一覽；雙擊跳回原稿，檢查的地方標出來 */
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn, IconButton, Notice, Segmented, Select, Slider, Toggle } from '@/ui';
import { SamplePicture } from '@/ui/SampleCover';
import { useScrollFocus } from '@/ui/useScrollFocus';
import { useVirtualRows } from '@/ui/useVirtualRows';
import { type Book, drawPage, lineRect, type Mark, type Spread, spreads } from './book';
import { MARK_LABEL } from './check';
import { pageCanvas } from './draw';
import { useBookView, type ViewMode } from './model';
import samplePicture from './sample.webp';
import { useBookCtx } from './useBook';

const MODES: readonly { value: ViewMode; label: string }[] = [
  { value: 'spread', label: '跨頁' },
  { value: 'page', label: '單頁' },
  { value: 'scroll', label: '捲動' },
  { value: 'overview', label: '一覽' },
];
const ZOOMS = ['0', '0.5', '0.75', '1', '1.5', '2', '3'] as const;
const PAD = 16;
const THUMB = 132;

function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** 點的地方對到原稿的哪一句（點在行與行中間時取最近的） */
export function hitAt(
  b: Book,
  index: number,
  x: number,
  y: number,
): { chapter: number; start: number; end: number } | null {
  let best: { chapter: number; start: number; end: number } | null = null;
  let near = b.geo.pitch * 1.5;
  for (const h of drawPage(b, index, true).hits) {
    if (h.chapter < 0) continue;
    const dx = Math.max(h.x - x, 0, x - (h.x + h.w));
    const dy = Math.max(h.y - y, 0, y - (h.y + h.h));
    const d = Math.hypot(dx, dy);
    if (d >= near && best) continue;
    if (d > near) continue;
    near = d;
    best = { chapter: h.chapter, start: h.src, end: h.end };
    if (!d) break;
  }
  return best;
}

function PageView({
  index,
  scale,
  shadow,
  marks,
}: {
  index: number;
  scale: number;
  shadow: boolean;
  marks: readonly Mark[];
}) {
  const { book, images, spot, toSource } = useBookCtx();
  const ref = useRef<HTMLCanvasElement>(null);
  const { geo, doc } = book;
  const { paper, ink, gray } = doc.output;
  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    pageCanvas(book, index, Math.min(scale * dpr, 4096 / Math.max(geo.w, geo.h)), {
      colors: { paper, ink },
      images,
      canvas,
      gray,
    });
  }, [book, index, scale, images, paper, ink, gray, geo.w, geo.h]);
  const page = book.pages[index];
  const box = (r: { x: number; y: number; w: number; h: number }): CSSProperties => ({
    left: (r.x - 3) * scale,
    top: (r.y - 3) * scale,
    width: (r.w + 6) * scale,
    height: (r.h + 6) * scale,
  });
  const onDoubleClick = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = page?.flow;
    if (f?.kind === 'image') {
      toSource({ chapter: f.chapter, start: f.src, end: f.src });
      return;
    }
    const hit = hitAt(book, index, (e.clientX - r.left) / scale, (e.clientY - r.top) / scale);
    if (hit) toSource(hit);
  };
  const spotRect = spot?.page === index ? lineRect(book, index, spot.column, spot.line) : null;
  const spine =
    shadow && page?.side
      ? `linear-gradient(to ${page.side === 'left' ? 'left' : 'right'}, rgb(0 0 0 / .18), rgb(0 0 0 / .05) 4%, transparent 11%)`
      : undefined;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 雙擊是捷徑；鍵盤用原稿的「看游標在哪一頁」與檢查清單
    <div
      className="relative shrink-0 touch-manipulation select-none overflow-hidden shadow-2"
      style={{ width: geo.w * scale, height: geo.h * scale }}
      onDoubleClick={onDoubleClick}
      data-testid="page"
      data-page={index + 1}
    >
      <canvas ref={ref} className="block size-full" role="img" aria-label={pageName(book, index)} />
      {spine ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: spine }}
        />
      ) : null}
      {marks.map((m) => {
        const r =
          m.column !== undefined && m.line !== undefined
            ? lineRect(book, index, m.column, m.line)
            : null;
        return r ? (
          <div
            key={`${m.kind}-${m.column}-${m.line}`}
            aria-hidden
            title={MARK_LABEL[m.kind]}
            data-testid="mark"
            className="absolute rounded-sm bg-warning/15 outline outline-1 outline-warning"
            style={box(r)}
          />
        ) : null;
      })}
      {spotRect ? (
        <div
          aria-hidden
          data-testid="spot"
          className="pointer-events-none absolute rounded-sm outline-2 outline-accent"
          style={box(spotRect)}
        />
      ) : null}
    </div>
  );
}

const KIND = {
  cover: '封面',
  back: '封底',
  title: '書名頁',
  image: '圖片',
  toc: '目錄',
  text: '內文',
  blank: '空白頁',
  colophon: '版權頁',
} as const;
export function pageName(b: Book, index: number): string {
  const p = b.pages[index];
  if (!p) return '';
  return `第 ${index + 1} 張，${KIND[p.kind]}${p.folio === null ? '' : `，第 ${p.folio} 頁`}`;
}

/** 捲動與一覽：只畫看得到的列 */
function Rows({
  rows,
  height,
  current,
  children,
  viewport,
  onSeen,
}: {
  rows: number;
  height: number;
  /** 目前的頁在第幾列 */
  current: number;
  children: (row: number) => ReactNode;
  viewport: React.RefObject<HTMLDivElement | null>;
  /** 自己捲到別的列（目前的頁跟著換） */
  onSeen?: (row: number) => void;
}) {
  const v = useVirtualRows({
    count: rows,
    scrollRef: viewport,
    rowHeight: height,
    overscan: 1,
    minCount: 1,
    headerOffset: PAD,
  });
  const jump = useRef(v.scrollToIndex);
  jump.current = v.scrollToIndex;
  const seen = useRef({ row: -1, onSeen });
  seen.current.onSeen = onSeen;
  const follow = !!onSeen;
  useEffect(() => {
    const el = viewport.current;
    if (!el || !follow) return;
    const onScroll = () => {
      const row = Math.floor((el.scrollTop + el.clientHeight / 2 - PAD) / height);
      const next = Math.max(0, Math.min(rows - 1, row));
      if (next === seen.current.row) return;
      seen.current.row = next;
      seen.current.onSeen?.(next);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [viewport, follow, height, rows]);
  useEffect(() => {
    const el = viewport.current;
    if (!el || seen.current.row === current) return;
    seen.current.row = current;
    const top = PAD + current * height;
    if (top < el.scrollTop - 1 || top + height > el.scrollTop + el.clientHeight + 1) {
      if (height < el.clientHeight) jump.current(current);
      else el.scrollTo({ top });
    }
  }, [current, height, viewport]);
  const start = Math.min(v.start, rows);
  return (
    <div style={{ height: rows * height + PAD, paddingTop: PAD }}>
      <div style={{ height: start * height }} />
      {Array.from({ length: Math.max(0, v.end - start) }, (_, k) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: 第幾列就是身分
          key={start + k}
          ref={(el) => v.measure(el)}
          className="flex items-start justify-center gap-3"
          style={{ height }}
        >
          {children(start + k)}
        </div>
      ))}
    </div>
  );
}

export function Preview() {
  const { book, page, setPage, fontLoading } = useBookCtx();
  const { mode, zoom, shadow, marks: marksOn } = useBookView((s) => s.data);
  const patch = useBookView((s) => s.patch);
  const viewport = useRef<HTMLDivElement>(null);
  const size = useSize(viewport);
  useScrollFocus(viewport);
  const { geo } = book;
  const count = book.pages.length;
  const list = useMemo(() => spreads(book), [book]);
  const right = book.binding === 'right';
  const byPage = useMemo(() => {
    const m = new Map<number, Mark[]>();
    if (marksOn)
      for (const x of book.marks) {
        const l = m.get(x.page);
        if (l) l.push(x);
        else m.set(x.page, [x]);
      }
    return m;
  }, [book.marks, marksOn]);
  const spreadAt = list.findIndex((s) =>
    'single' in s ? s.single === page : s.left === page || s.right === page,
  );
  const flip = mode === 'spread' || mode === 'page';
  const firstOf = (s: Spread | undefined): number | null =>
    !s ? null : 'single' in s ? s.single : right ? (s.right ?? s.left) : (s.left ?? s.right);
  const step = (d: number) => {
    const to = mode === 'spread' ? firstOf(list[spreadAt + d]) : page + d;
    if (to !== null && to >= 0 && to < count) setPage(to);
  };
  const latest = useRef({ step, page, spreadAt, flip });
  latest.current = { step, page, spreadAt, flip };

  const w = Math.max(1, size.w - PAD * 2);
  const h = Math.max(1, size.h - PAD * 2);
  const across = mode === 'spread' ? geo.w * 2 : geo.w;
  const fit = mode === 'scroll' ? Math.min(w / geo.w, 1.4) : Math.min(w / across, h / geo.h);
  const scale = Math.max(0.05, zoom || fit);

  /* 滾輪翻頁：整頁都看得到的時候才接手，翻到頭尾就讓網頁自己捲 */
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let sum = 0;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      const now = latest.current;
      if (!now.flip || e.ctrlKey || el.scrollHeight > el.clientHeight + 1) return;
      const end = mode === 'spread' ? list.length - 1 : count - 1;
      const at = mode === 'spread' ? now.spreadAt : now.page;
      if ((e.deltaY > 0 && at >= end) || (e.deltaY < 0 && at <= 0)) return;
      e.preventDefault();
      if (e.timeStamp - last > 300) sum = 0;
      last = e.timeStamp;
      sum += e.deltaY;
      if (Math.abs(sum) < 60) return;
      now.step(Math.sign(sum));
      sum = 0;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [mode, list.length, count]);

  const view = (i: number, s = scale) => (
    <PageView key={i} index={i} scale={s} shadow={shadow} marks={byPage.get(i) ?? []} />
  );
  const slot = (i: number | null) =>
    i === null ? <div className="shrink-0" style={{ width: geo.w * scale }} /> : view(i);
  const spread = list[Math.max(0, spreadAt)];
  const columns = Math.max(2, Math.floor((w + 12) / (THUMB + 12)));
  const thumb = Math.min(THUMB, (w - 12 * (columns - 1)) / columns) / geo.w;

  let content: ReactNode = null;
  if (count && size.w) {
    if (flip)
      content = (
        <div className="flex min-h-full min-w-full p-4">
          <div className="m-auto flex">
            {mode === 'page' || !spread || 'single' in spread ? (
              view(page)
            ) : (
              <>
                {slot(spread.left)}
                {slot(spread.right)}
              </>
            )}
          </div>
        </div>
      );
    else if (mode === 'scroll')
      content = (
        <Rows
          rows={count}
          height={geo.h * scale + PAD}
          current={page}
          viewport={viewport}
          onSeen={setPage}
        >
          {(i) => view(i)}
        </Rows>
      );
    else
      content = (
        <Rows
          rows={Math.ceil(count / columns)}
          height={geo.h * thumb + 40}
          current={Math.floor(page / columns)}
          viewport={viewport}
        >
          {(r) =>
            Array.from({ length: columns }, (_, k) => {
              const i = r * columns + k;
              const style = { width: geo.w * thumb };
              if (i >= count) return <div key={i} style={style} />;
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={pageName(book, i)}
                  aria-current={i === page || undefined}
                  onClick={() => {
                    setPage(i);
                    patch({ mode: 'spread' });
                  }}
                  className="flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-muted text-xs aria-[current]:text-accent"
                  style={style}
                >
                  <span
                    className={cn('pointer-events-none', i === page && 'outline-2 outline-accent')}
                  >
                    {view(i, thumb)}
                  </span>
                  {book.pages[i].folio ?? KIND[book.pages[i].kind]}
                </button>
              );
            })
          }
        </Rows>
      );
  }

  const canStep = (d: number) =>
    mode === 'spread' ? !!list[spreadAt + d] : page + d >= 0 && page + d < count;
  /* 按鈕照書翻的方向：右翻的書往左是下一頁 */
  const arrow = (side: 'left' | 'right') => {
    const d = (side === 'left') === right ? 1 : -1;
    return (
      <IconButton
        label={d > 0 ? '下一頁' : '上一頁'}
        icon={side === 'left' ? <ArrowLeft /> : <ArrowRight />}
        disabled={!canStep(d)}
        onClick={() => step(d)}
      />
    );
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <Segmented<ViewMode>
          aria-label="怎麼看"
          value={mode}
          onValueChange={(v) => patch({ mode: v })}
          options={MODES}
        />
        <Select
          aria-label="縮放"
          size="sm"
          className="w-28"
          value={String(zoom)}
          onValueChange={(v) => patch({ zoom: Number(v) })}
          disabled={mode === 'overview'}
          options={ZOOMS.map((z) => ({
            value: z,
            label: z === '0' ? '配合畫面' : `${Number(z) * 100}%`,
          }))}
        />
        <Toggle label="書本陰影" checked={shadow} onCheckedChange={(v) => patch({ shadow: v })} />
      </div>
      {book.error ? <Notice tone="danger">{book.error}</Notice> : null}
      <div
        ref={viewport}
        className="relative h-[clamp(20rem,calc(100dvh-16rem),64rem)] min-w-0 overflow-auto rounded-lg border border-border bg-surface-2 max-lg:h-[62dvh]"
        data-testid="book-view"
      >
        {content ?? (
          <div className="flex h-full flex-col items-center justify-center gap-1 p-6 text-center">
            <SamplePicture
              src={samplePicture}
              alt="排好的直書小說，左右兩頁"
              className="mb-3 max-h-[70%] flex-initial shadow-2"
            />
            <strong>還沒有內容</strong>
            <p className="m-0 max-w-sm text-muted text-sm">
              在「原稿」貼上小說，或把 TXT 檔拖進來。想先看看樣子，按「放進範例」。
            </p>
          </div>
        )}
      </div>
      {count ? (
        <div className="flex min-w-0 items-center gap-2">
          {flip ? (
            <>
              {arrow('left')}
              {arrow('right')}
            </>
          ) : null}
          <div className="min-w-0 flex-1">
            <Slider
              aria-label="第幾張"
              min={1}
              max={Math.max(2, count)}
              value={page + 1}
              disabled={count < 2}
              valueText={(v) => pageName(book, v - 1)}
              onChange={(v) => setPage(Math.min(count, v) - 1)}
            />
          </div>
          <span className="shrink-0 text-muted text-sm tabular-nums" data-testid="page-count">
            / {count}
          </span>
        </div>
      ) : null}
      <p className="m-0 text-muted text-sm" role="status" data-testid="page-name">
        {fontLoading
          ? '正在下載字型…'
          : count
            ? `${pageName(book, page)}。在字上按兩下，跳到原稿。`
            : ''}
      </p>
    </div>
  );
}
