/** 風格、版面、名字、技能表、紙面的縮圖：用正在看的職業畫 */
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { DrawableImage } from '@/core/image';
import { drawPicture, type Shape } from '@/core/vector';
import { rect } from '@/core/vector/kit';
import { Field, ThumbChoice } from '@/ui';
import { backdrop } from './backdrop';
import { type Env, envOf, type Ink, MM } from './env';
import { runShape } from './flow';
import { canvasMeasure, fontsOf } from './fonts';
import { type Entry, type Look, makeEntry, paperSize, type RuleDoc } from './model';
import { Composer, pagePicture } from './page';
import {
  BACKDROPS,
  type BackdropId,
  keysOf,
  LAYOUTS,
  type LayoutId,
  TABLES,
  type TableId,
  TITLES,
  type TitleId,
  tableLook,
} from './parts';
import { makePortrait, type Portrait, portraitKey } from './portrait';
import { loadSource, smallImage, sourceOf } from './portraits';
import { THEMES, type ThemeId } from './presets';
import { skillBlock } from './skills';
import { title } from './title';

type Ctx = CanvasRenderingContext2D;

/** 停下來一下子才換成新的值（拖曳滑桿時不要一直重畫縮圖） */
function useSettled<T>(value: T, ms: number): T {
  const [v, set] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => set(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

interface Thumbs {
  doc: RuleDoc;
  entry: Entry;
  /** 換一套風格，畫出這個職業的第一頁 */
  page: (ctx: Ctx, look: Look) => void;
  env: (look: Look) => Env;
}
const ThumbsContext = createContext<Thumbs | null>(null);

export function ThumbsProvider({
  doc,
  entry: current,
  fontKey,
  children,
}: {
  doc: RuleDoc;
  entry: Entry | undefined;
  /** 字型載好時會變 */
  fontKey: unknown;
  children: ReactNode;
}) {
  const d = useSettled(doc, 350);
  const e = useSettled(current, 350);
  const source = e ? sourceOf(e) : '';
  const [small, setSmall] = useState<{ source: string; img: DrawableImage } | null>(null);
  useEffect(() => {
    let live = true;
    if (!source) return;
    void loadSource(source)
      .then((img) => {
        if (live && img) setSmall({ source, img: smallImage(img) });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [source]);
  const made = useRef(new Map<string, Portrait>());
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fontKey）要重畫
  const value = useMemo((): Thumbs => {
    const entry: Entry = { ...(e ?? makeEntry()), layout: '', px: 0, py: 0, tx: 0, ty: 0 };
    const portrait = (look: Look): Portrait | undefined => {
      if (!small || small.source !== source) return undefined;
      const key = portraitKey(source, look);
      let p = made.current.get(key);
      if (!p) {
        if (made.current.size > 80) made.current.clear();
        p = makePortrait(small.img, look);
        made.current.set(key, p);
      }
      return p;
    };
    const env = (look: Look): Env => {
      const fonts = fontsOf(look.fonts);
      return envOf({ ...d, look }, fonts, canvasMeasure(fonts));
    };
    return {
      doc: d,
      entry,
      env,
      page: (ctx, look) => {
        const fonts = fontsOf(look.fonts);
        const p = portrait(look);
        const c = new Composer(
          { ...d, look, entries: [entry] },
          fonts,
          canvasMeasure(fonts),
          new Map(p ? [[entry.id, p]] : []),
        );
        const pic = pagePicture(c.entry(entry, 0, 0).slice(0, 1), fonts);
        drawPicture(ctx, pic, ctx.canvas.width / pic.width);
      },
    };
  }, [d, e, small, source, fontKey]);
  return <ThumbsContext.Provider value={value}>{children}</ThumbsContext.Provider>;
}
const useThumbs = (): Thumbs => {
  const t = useContext(ThumbsContext);
  if (!t) throw new Error('缺少 ThumbsProvider');
  return t;
};
/** 縮圖的寬高（照紙的比例） */
const pageThumb = (d: RuleDoc) => {
  const { w, h } = paperSize(d);
  return { thumbWidth: 240, thumbHeight: Math.round((240 * h) / w) };
};
const paint = (ctx: Ctx, env: Env, w: number, h: number, under: readonly Shape[], ink: Ink) =>
  drawPicture(
    ctx,
    {
      width: w,
      height: h,
      background: '#ffffff',
      items: [...under, ...ink.under, ...ink.runs.map((r) => runShape(r, env.fonts))],
    },
    ctx.canvas.width / w,
  );

interface Pick<V, Empty = never> {
  value: V | Empty;
  onChange: (v: V) => void;
}
const THEME_OPTIONS = keysOf(THEMES).map((value) => ({ value, label: THEMES[value].name }));
export function ThemePick({ value, onChange }: Pick<ThemeId, ''>) {
  const { doc, page } = useThumbs();
  const draw = useMemo(
    () => (ctx: Ctx, id: string) => page(ctx, THEMES[id as ThemeId].look),
    [page],
  );
  return (
    <ThumbChoice<string>
      aria-label="整套風格"
      options={THEME_OPTIONS}
      value={value}
      onValueChange={(v) => onChange(v as ThemeId)}
      draw={draw}
      {...pageThumb(doc)}
      minItemWidth={100}
    />
  );
}
const LAYOUT_OPTIONS = keysOf(LAYOUTS).map((value) => ({ value, label: LAYOUTS[value] }));
export function LayoutPick({ value, onChange }: Pick<LayoutId>) {
  const { doc, page } = useThumbs();
  const draw = useMemo(
    () => (ctx: Ctx, layout: LayoutId) => page(ctx, { ...doc.look, layout }),
    [page, doc],
  );
  return (
    <Field label="版面">
      <ThumbChoice
        aria-label="版面"
        options={LAYOUT_OPTIONS}
        value={value}
        onValueChange={onChange}
        draw={draw}
        {...pageThumb(doc)}
        minItemWidth={84}
      />
    </Field>
  );
}
const TITLE_OPTIONS = keysOf(TITLES).map((value) => ({ value, label: TITLES[value] }));
export function TitlePick({ value, onChange }: Pick<TitleId>) {
  const { doc, entry, env } = useThumbs();
  const draw = useMemo(
    () => (ctx: Ctx, id: TitleId) => {
      const v = env({ ...doc.look, title: id, titleSize: 100 });
      const t = title(
        v,
        [...(entry.name || '名字')].slice(0, 3).join(''),
        { x: 30, y: 30, w: 240, h: 90, dir: 'h', align: 'center' },
        0,
      );
      paint(ctx, v, 300, 150, [rect(0, 0, 300, 150, { fill: v.c.paper })], t);
    },
    [doc, entry, env],
  );
  return (
    <Field label="名字的畫法">
      <ThumbChoice
        aria-label="名字的畫法"
        options={TITLE_OPTIONS}
        value={value}
        onValueChange={onChange}
        draw={draw}
        thumbWidth={300}
        thumbHeight={150}
        minItemWidth={100}
      />
    </Field>
  );
}
const TABLE_OPTIONS = keysOf(TABLES).map((value) => ({ value, label: TABLES[value][0] }));
export function TablePick({ value, onChange }: Pick<TableId, ''>) {
  const { doc, entry, env } = useThumbs();
  const draw = useMemo(
    () => (ctx: Ctx, id: string) => {
      const v = env({ ...doc.look, table: tableLook(id as TableId) });
      const skill = entry.skills[0] ?? {
        id: 'x',
        name: '技能名稱',
        kind: '',
        values: Object.fromEntries(doc.columns.map((c) => [c.id, '1'])),
        effect: '效果寫在這裡。',
        flavor: '一句話。',
      };
      const w = v.em * 26;
      const h = w * 0.62;
      const m = v.em * 1.2;
      const b = skillBlock(v, skill, w - m * 2, 1);
      const k = Math.min(1, (h - m) / b.height);
      paint(
        ctx,
        v,
        w,
        h,
        [rect(0, 0, w, h, { fill: v.c.paper })],
        b.draw(m, Math.max(m * 0.5, (h - b.height * k) / 2), b.height, false),
      );
    },
    [doc, entry, env],
  );
  return (
    <Field label="現成的技能表">
      <ThumbChoice<string>
        aria-label="現成的技能表"
        options={TABLE_OPTIONS}
        value={value}
        onValueChange={(v) => onChange(v as TableId)}
        draw={draw}
        thumbWidth={300}
        thumbHeight={186}
        minItemWidth={120}
      />
    </Field>
  );
}
const BACKDROP_OPTIONS = keysOf(BACKDROPS).map((value) => ({ value, label: BACKDROPS[value] }));
export function BackdropPick({ value, onChange }: Pick<BackdropId>) {
  const { doc, env } = useThumbs();
  const draw = useMemo(
    () => (ctx: Ctx, id: BackdropId) => {
      const v = env({ ...doc.look, backdrop: id });
      const s = paperSize(doc);
      const [w, h] = [s.w * MM, s.h * MM];
      paint(ctx, v, w, h, backdrop(v, { w, h, side: 'r' }), { under: [], runs: [] });
    },
    [doc, env],
  );
  return (
    <Field label="圖樣">
      <ThumbChoice
        aria-label="紙面的圖樣"
        options={BACKDROP_OPTIONS}
        value={value}
        onValueChange={onChange}
        draw={draw}
        {...pageThumb(doc)}
        minItemWidth={76}
      />
    </Field>
  );
}
