/**
 * 一頁：頁面的圖、分欄的標示（分界、閱讀順序、不讀的範圍）、可以點的段落與透明的文字；對照時旁邊排文字。
 * 圖只留靠近畫面的那幾頁，捲遠了就放掉，幾百頁的規則書也不會越用越重。
 */
import { memo, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PageLayout } from '@/core/pdf/reading/columns';
import type { Sheet } from '@/core/pdf/reading/runs';
import { cn, Select } from '@/ui';
import { drawPage } from './drawing';
import type { Hit, Overlay, SideText } from './overlay';
import { registerSheet, spanData } from './selection';
import { setOverride } from './store';
import { S } from './strings';

/** 離畫面這麼近就先準備（px） */
const AHEAD = 1200;
/** 透明的文字先放大再縮小：瀏覽器有最小字級 */
const TEXT_SCALE = 4;
/** 一頁最多畫到原本大小的幾倍 */
const MAX_ZOOM = 4;

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

/** 段落的標示：滑過、剛複製（data-* 由 usePageGestures 寫） */
const MARKS =
  'data-lit:bg-accent/10 data-lit:ring-1 data-lit:ring-accent/55 data-copied:bg-accent/25 data-copied:ring-2 data-copied:ring-accent';

function useNear(el: RefObject<HTMLElement | null>, root: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el.current) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), {
      root: root.current,
      rootMargin: `${AHEAD}px 0px`,
    });
    io.observe(el.current);
    return () => io.disconnect();
  }, [el, root]);
  return near;
}

function PageImage({ book, sheet }: { book: string; sheet: Sheet }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [failed, setFailed] = useState(false);

  /* 圖的大小跟著頁面在畫面上的寬度；拖滑桿、縮放視窗時等停下來再重畫 */
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let timer = 0;
    const measure = () => {
      const px = canvas.clientWidth * Math.max(1, window.devicePixelRatio);
      if (px) setWidth(Math.round(Math.min(px, sheet.width * MAX_ZOOM)));
    };
    measure();
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(measure, 200);
    });
    ro.observe(canvas);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [sheet]);

  useEffect(() => {
    if (!width) return;
    return drawPage(book, sheet.number, width, (result) => {
      const canvas = ref.current;
      if (canvas && result) {
        canvas.width = result.width;
        canvas.height = result.height;
        canvas.getContext('2d')?.drawImage(result.bitmap, 0, 0);
        canvas.dataset.drawn = '';
      }
      result?.bitmap.close();
      setFailed(!result);
    });
  }, [book, sheet, width]);

  return (
    <>
      <canvas
        ref={ref}
        role="img"
        aria-label={S.pageAlt(sheet.number)}
        className="pointer-events-none absolute inset-0 size-full"
      />
      {failed ? (
        <p className="absolute inset-x-0 top-1/3 m-0 text-center text-sm text-neutral-700">
          {S.pageFailed}
        </p>
      ) : null}
    </>
  );
}

/** 欄的分界、閱讀順序、上下不讀的範圍 */
function Guides({
  sheet,
  layout,
  top,
  bottom,
}: {
  sheet: Sheet;
  layout: PageLayout;
  top: number;
  bottom: number;
}) {
  const { width: w, height: h } = sheet;
  const filled = layout.blocks.filter((b) => b.lines.length > 0);
  const cut =
    'pointer-events-none absolute bg-[repeating-linear-gradient(135deg,rgb(0_0_0/.12)_0_6px,rgb(0_0_0/.04)_6px_12px)]';
  return (
    <div aria-hidden className="contents select-none">
      {top > 0 ? (
        <div className={cn(cut, 'inset-x-0 top-0')} style={{ height: `${top}%` }} />
      ) : null}
      {bottom > 0 ? (
        <div className={cn(cut, 'inset-x-0 bottom-0')} style={{ height: `${bottom}%` }} />
      ) : null}
      {layout.heads.map((r) => (
        <div
          key={`${r.x0} ${r.baseline}`}
          data-testid="head"
          className={cn(cut, 'rounded-sm')}
          style={{
            left: pct(r.x0 - r.size * 0.3, w),
            top: pct(r.baseline - r.size * 1.2, h),
            width: pct(r.x1 - r.x0 + r.size * 0.6, w),
            height: pct(r.size * 1.7, h),
          }}
        />
      ))}
      {layout.split === null
        ? null
        : layout.blocks
            .filter((b) => !b.wide && b.x0 > 0)
            .map((b) => (
              <div
                key={b.y0}
                data-testid="gutter"
                className="pointer-events-none absolute border-l-2 border-dashed border-[#7c5cd6]/60"
                style={{ left: pct(b.x0, w), top: pct(b.y0, h), height: pct(b.y1 - b.y0, h) }}
              />
            ))}
      {layout.split === null
        ? null
        : filled.map((b, i) => (
            <span
              key={`${b.x0} ${b.y0}`}
              data-testid="order"
              className="pointer-events-none absolute m-0.5 min-w-4.5 rounded-full bg-[#6440c4] px-1 text-center font-mono text-xs leading-4.5 font-bold text-white opacity-85"
              /* 對齊第一行，不是那一塊的最上面（頁首下面常空一大段） */
              style={{ left: pct(b.x0, w), top: pct(b.lines[0].baseline - b.lines[0].size, h) }}
            >
              {i + 1}
            </span>
          ))}
    </div>
  );
}

function HitArea({ hit, sheet, withText }: { hit: Hit; sheet: Sheet; withText: boolean }) {
  const w = hit.x1 - hit.x0;
  const h = hit.y1 - hit.y0;
  return (
    <div
      data-para={hit.para}
      className={cn(
        'absolute cursor-copy rounded-sm [-webkit-tap-highlight-color:transparent]',
        MARKS,
      )}
      style={{
        left: pct(hit.x0, sheet.width),
        top: pct(hit.y0, sheet.height),
        width: pct(w, sheet.width),
        height: pct(h, sheet.height),
      }}
    >
      {withText
        ? hit.lines.flatMap(({ line, start, end }) =>
            line.pieces.map((p) => (
              <span
                key={`${line.baseline} ${p.start}`}
                {...spanData(hit.para, start + p.start, end)}
                data-width={(p.x1 - p.x0) / sheet.width}
                className="absolute origin-top-left cursor-text overflow-clip whitespace-pre font-[sans-serif] leading-[1.2] text-transparent selection:bg-[#7c5cd6]/40 selection:text-transparent"
                style={{
                  left: pct(p.x0 - hit.x0, w),
                  top: pct(line.baseline - line.size * 0.98 - hit.y0, h),
                  fontSize: `${((line.size * TEXT_SCALE) / sheet.width) * 100}cqw`,
                }}
              >
                {p.text}
              </span>
            )),
          )
        : null}
    </div>
  );
}

/** 每段透明文字拉到和印出來的一樣寬（先全部量，再全部寫） */
function fitText(el: HTMLElement) {
  const spans = [...el.querySelectorAll<HTMLElement>('[data-width]')];
  for (const s of spans) s.style.transform = 'none';
  const full = el.getBoundingClientRect().width;
  const widths = spans.map((s) => s.getBoundingClientRect().width);
  spans.forEach((s, i) => {
    const x = widths[i] ? (Number(s.dataset.width) * full) / widths[i] : 1 / TEXT_SCALE;
    s.style.transform = `scale(${x.toFixed(5)}, ${1 / TEXT_SCALE})`;
  });
}

function SideColumn({ side }: { side: readonly SideText[] }) {
  return (
    <div
      data-side="text"
      className="mt-2.5 min-w-0 leading-[1.8] wrap-anywhere in-data-[from=page]:select-none @min-[600px]:mt-0"
    >
      {side.length ? (
        side.map((s) => (
          <p
            key={`${s.para} ${s.start}`}
            data-para={s.para}
            {...spanData(s.para, s.start, s.end)}
            className={cn(
              'm-0 cursor-copy rounded-sm px-1.5 py-px whitespace-pre-wrap',
              s.gap && 'not-first:mt-[1em]',
              MARKS,
            )}
          >
            {s.text}
          </p>
        ))
      ) : (
        <p className="m-0 text-xs text-muted">{S.pageNoText}</p>
      )}
    </div>
  );
}

export interface PageViewProps {
  book: string;
  sheet: Sheet;
  layout: PageLayout;
  overlay: Overlay;
  override: 'one' | 'two' | undefined;
  auto: boolean;
  top: number;
  bottom: number;
  /** 旁邊排文字 */
  beside: boolean;
  scroller: RefObject<HTMLElement | null>;
}

export const PageView = memo(function PageView({
  book,
  sheet,
  layout,
  overlay,
  override,
  auto,
  top,
  bottom,
  beside,
  scroller,
}: PageViewProps) {
  const ref = useRef<HTMLElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const near = useNear(ref, scroller);
  /* 文字放上去就留著：跨頁選取時，開頭那一頁捲遠了也不會斷掉 */
  const [seen, setSeen] = useState(false);
  if (near && !seen) setSeen(true);

  useLayoutEffect(() => {
    const el = paper.current;
    if (!el || !seen) return;
    fitText(el);
    const spans = el.querySelectorAll<HTMLElement>('[data-width]');
    let i = 0;
    registerSheet(el, {
      width: sheet.width,
      height: sheet.height,
      blocks: layout.blocks,
      lines: overlay.hits.flatMap((hit) =>
        hit.lines.map(({ block, line }) => ({
          block,
          baseline: line.baseline,
          size: line.size,
          spans: line.pieces.map(() => spans[i++]),
        })),
      ),
    });
  }, [seen, sheet, layout, overlay]);

  return (
    <section
      ref={ref}
      data-page={sheet.number}
      aria-label={S.pageAlt(sheet.number)}
      className={cn(
        'mx-auto mb-6',
        beside &&
          '@min-[600px]:grid @min-[600px]:grid-cols-(--beside) @min-[600px]:items-start @min-[600px]:gap-x-3.5',
      )}
    >
      <div className="mb-1.5 flex items-center gap-2 text-xs text-muted select-none @min-[600px]:col-span-full">
        <b className="font-mono text-fg">{S.pageLabel(sheet.number)}</b>
        <Select
          size="sm"
          aria-label={S.pageMode(sheet.number)}
          value={override ?? 'follow'}
          onValueChange={(v) =>
            setOverride(sheet.number, v === 'follow' ? null : (v as 'one' | 'two'))
          }
          options={[
            {
              value: 'follow',
              label: S.pageFollow(override ? null : layout.split === null ? 1 : 2, auto),
            },
            { value: 'one', label: S.pageOne },
            { value: 'two', label: S.pageTwo },
          ]}
          className="w-auto"
        />
      </div>
      <div
        ref={paper}
        data-sheet
        data-side="page"
        /* 紙一律是白的，不跟著深淺色 */
        className={cn(
          'relative w-full bg-white shadow-1 in-data-[from=text]:select-none',
          beside && '@min-[600px]:sticky @min-[600px]:top-0',
        )}
        style={{ containerType: 'inline-size', aspectRatio: `${sheet.width} / ${sheet.height}` }}
      >
        {near ? <PageImage book={book} sheet={sheet} /> : null}
        <Guides sheet={sheet} layout={layout} top={top} bottom={bottom} />
        {overlay.hits.map((hit) => (
          <HitArea
            key={`${hit.para} ${hit.lines[0].start}`}
            hit={hit}
            sheet={sheet}
            withText={seen}
          />
        ))}
      </div>
      {beside ? <SideColumn side={overlay.side} /> : null}
    </section>
  );
});
