/** 規則書職業頁：一個職業排成一頁，存成 PDF。規格：docs/refactor/specs/rulebook-page.md */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { drawPicture } from '@/core/vector';
import { cn, Notice, TextOutputPanel } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { pickedIndex } from '@/ui/PickList';
import { type PictureHandle, PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { BookTab } from './BookTab';
import { DetailTab } from './DetailTab';
import { EntryTab } from './EntryTab';
import { MM } from './env';
import type { Fonts } from './flow';
import { useRuleFonts } from './fonts';
import { assets, imageIds, type RuleDoc, tool } from './model';
import { PdfExport } from './PdfExport';
import { Composer, type Page, type PageCache, pagePicture, pairOf } from './page';
import { usePortraits } from './portraits';
import { SkillsTab } from './SkillsTab';
import { S } from './strings';
import { ThemeTab } from './ThemeTab';
import { entryText } from './text';
import { ThumbsProvider } from './thumbs';

/* 一整頁都是小字：預覽高一點、照螢幕大小畫 */
const STAGE = { maxViewportHeight: 'calc(100dvh - 22rem)', sharp: true };
const files = docAssets(tool, assets, imageIds);

/** 全部用到的字（不重複），字型照它下載 */
const charsOf = (d: RuleDoc): string =>
  [
    ...new Set(
      JSON.stringify([d.title, d.words, d.columns, d.entries.map((e) => ({ ...e, image: null }))]) +
        '0123456789（續）【】「」《》〔〕／：的效果●',
    ),
  ]
    .sort()
    .join('');

function PageThumb({ page, fonts }: { page: Page; fonts: Fonts }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [w, h] = [150, Math.round((150 * page.height) / page.width)];
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) drawPicture(ctx, pagePicture([page], fonts), w / page.width);
  }, [page, fonts, w]);
  return <canvas ref={ref} width={w} height={h} className="block h-auto w-full" aria-hidden />;
}
function PageStrip({
  pages,
  fonts,
  at,
  names,
  onPick,
}: {
  pages: readonly Page[];
  fonts: Fonts;
  at: number;
  names: readonly string[];
  onPick: (i: number) => void;
}) {
  return (
    <ul
      aria-label="全部的頁"
      className="m-0 grid list-none gap-2 p-0"
      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))' }}
      data-testid="rule-pages"
    >
      {pages.map((p, i) => (
        <li key={p.number}>
          <button
            type="button"
            aria-label={`第 ${p.number} 頁：${p.kind === 'blank' ? '空白' : names[p.entry] || '沒有名字'}`}
            aria-current={i === at ? 'page' : undefined}
            onClick={() => onPick(i)}
            className={cn(
              'focus-visible:focus-ring block w-full overflow-hidden rounded-sm border p-0',
              i === at ? 'border-accent ring-1 ring-accent' : 'border-border hover:border-accent',
            )}
          >
            <PageThumb page={p} fonts={fonts} />
            <span className="block py-0.5 text-center text-xs text-muted">{p.number}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function App() {
  const now = tool.use((v) => v);
  const d = useDeferredValue(now);
  useAssetCleanup(tool, assets, imageIds);
  /* 正在看哪個職業的第幾頁 */
  const [at, setAt] = useState<{ entry: string | null; page: number }>({ entry: null, page: 0 });
  const [part, setPart] = useState<string | null>(null);
  const [tab, setTab] = useState('entry');
  const index = pickedIndex(now.entries, at.entry);
  const entryId = now.entries[index]?.id ?? '';

  const chars = useMemo(() => charsOf(d), [d]);
  const { fonts, measure, loading, failed } = useRuleFonts(d.look.fonts, chars);
  const { portraits, pending, missing } = usePortraits(d.entries, d.look, entryId);

  /* 職業以外的設定變了，全部重排；只改一個職業就只排那一個 */
  const cache = useRef<{ by: readonly unknown[]; pages: PageCache }>({ by: [], pages: new Map() });
  const pages = useMemo(() => {
    const by = [
      ...Object.entries(d)
        .filter(([k]) => k !== 'entries')
        .map(([, v]) => v),
      fonts,
      measure,
    ];
    if (by.some((v, i) => v !== cache.current.by[i])) cache.current = { by, pages: new Map() };
    return new Composer(d, fonts, measure, portraits).all(cache.current.pages);
  }, [d, fonts, measure, portraits]);

  const shown = d.entries.findIndex((e) => e.id === entryId);
  const mine = pages.flatMap((p, i) => (p.entry === shown && p.kind !== 'blank' ? [i] : []));
  const current = mine[Math.min(at.page, mine.length - 1)] ?? 0;
  const page = pages[current];
  const entry = d.entries[shown];
  const pickPage = (i: number) => {
    const p = pages[i];
    const e = p && d.entries[p.entry];
    if (!p || !e) return;
    const first = pages.findIndex((x) => x.entry === p.entry && x.kind !== 'blank');
    setAt({ entry: e.id, page: Math.max(0, i - first) });
  };

  const views = useMemo(() => {
    if (!page)
      return [
        {
          value: 'page',
          label: '單頁',
          picture: () => ({ width: 1376, height: 1943, background: '#ffffff', items: [] }),
        },
      ];
    const handles = (list: readonly (Page | null)[]) => {
      const items: PictureHandle[] = [];
      list.forEach((p, k) => {
        const e = p && d.entries[p.entry];
        if (!p || !e || e.id !== entryId) return;
        for (const id of ['portrait', 'title'] as const) {
          const s = p.spots[id];
          if (s)
            items.push({
              id: `${id}:${k}`,
              label: id === 'portrait' ? '移動立繪' : '移動名字',
              ...s,
              x: s.x + k * p.width,
            });
        }
      });
      const move = (key: string, x: number, y: number) => {
        const [id, k] = key.split(':');
        const p = list[Number(k)];
        const e = p && d.entries[p.entry];
        const s = p?.spots[id as 'portrait' | 'title'];
        if (!e || !s) return;
        const [kx, ky] = id === 'title' ? (['tx', 'ty'] as const) : (['px', 'py'] as const);
        /* 沒有移動時的位置加上移了多少 */
        const to = (v: number, spot: number, was: number) =>
          Math.max(-300, Math.min(300, Math.round(((v - spot) / MM + was) * 2) / 2));
        tool.edit((v) => {
          const t = v.entries.find((o) => o.id === e.id);
          if (!t) return;
          t[kx] = to(x - Number(k) * p.width, s.x, e[kx]);
          t[ky] = to(y, s.y, e[ky]);
        });
      };
      return (
        <PictureHandles
          width={(list[0] ?? list[1])!.width * list.length}
          height={(list[0] ?? list[1])!.height}
          items={items}
          selectedId={part}
          onSelect={setPart}
          onMove={move}
          gesture={tool.gesture}
          label="頁面上可以拖曳的東西"
        />
      );
    };
    const pair = pairOf(pages, current);
    const names = d.entries[page.entry]?.name || '職業';
    return [
      {
        value: 'page',
        label: '單頁',
        name: `${d.title || S.name}-${String(page.number).padStart(3, '0')}-${names}`,
        picture: () => pagePicture([page], fonts),
        overlay: handles([page]),
      },
      {
        value: 'spread',
        label: '跨頁',
        name: `${d.title || S.name}-跨頁-${names}`,
        picture: () => pagePicture(pair, fonts),
        overlay: handles(pair),
      },
    ];
  }, [d, page, pages, current, fonts, entryId, part]);

  const small = pages.filter((p) => p.scale < 100).length;
  const names = d.entries.map((e) => e.name);
  const lost = missing.map((id) => d.entries.find((e) => e.id === id)?.name || '沒有名字');
  return (
    <ThumbsProvider doc={d} entry={entry} fontKey={measure}>
      <PictureToolShell
        pictureFonts={false}
        tool={tool}
        id="rule"
        name={S.name}
        title={d.title}
        usage={S.usage}
        files={files}
        tab={tab}
        onTab={setTab}
        tabs={[
          {
            value: 'entry',
            label: '職業',
            content: <EntryTab entryId={entryId} onEntry={(id) => setAt({ entry: id, page: 0 })} />,
          },
          { value: 'skills', label: '技能', content: <SkillsTab entryId={entryId} /> },
          { value: 'theme', label: '風格', content: <ThemeTab /> },
          { value: 'detail', label: '細節', content: <DetailTab /> },
          { value: 'book', label: '紙張', content: <BookTab /> },
        ]}
        views={views}
        stage={STAGE}
        below={
          page
            ? `頁碼 ${page.number}，一共 ${pages.length} 頁${loading ? '。字型下載中' : pending ? '。立繪處理中' : ''}${
                page.scale < 100 ? `。這一頁的技能縮到 ${page.scale}%` : ''
              }${small > 1 && page.scale === 100 ? `。有 ${small} 頁的技能縮小了` : ''}。`
            : '還沒有職業。在「職業」加一個。'
        }
        strip={
          <div className="flex min-w-0 flex-col gap-3">
            {failed.length > 0 && (
              <Notice tone="warning">
                載不到字型「{failed.join('」「')}」，先用電腦上的字型代替。
              </Notice>
            )}
            {lost.length > 0 && (
              <Notice tone="warning">讀不到「{lost.join('」「')}」的立繪，請再放一次。</Notice>
            )}
            {pages.length > 1 && (
              <PageStrip pages={pages} fonts={fonts} at={current} names={names} onPick={pickPage} />
            )}
          </div>
        }
        bundle={
          pages.length
            ? {
                label: `全部 ${pages.length} 頁的圖片（ZIP）`,
                pictures: () =>
                  pages.map((p) => ({
                    name: `${String(p.number).padStart(3, '0')}-${names[p.entry] || '職業'}`,
                    picture: pagePicture([p], fonts),
                  })),
              }
            : null
        }
        output={
          <>
            <PdfExport
              doc={d}
              pages={pages}
              current={current}
              fonts={fonts}
              measure={measure}
              busy={loading ? '字型還在下載' : pending ? '立繪還在處理' : ''}
            />
            {entry && (
              <TextOutputPanel
                title={`「${entry.name || '這個職業'}」的純文字`}
                text={entryText(d, entry)}
              />
            )}
          </>
        }
      />
    </ThumbsProvider>
  );
}
