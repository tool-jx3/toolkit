/** Y2K 裝飾素材：千禧年風格的圖案、自己調的形狀與版面。規格：docs/refactor/specs/y2k-kit.md */
import { Dices, RotateCcw } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { drawPicture } from '@/core/vector';
import {
  CORNERS,
  FAMILIES,
  FAMILY_IDS,
  type FamilyId,
  FINISH_IDS,
  FINISHES,
  type FinishId,
  isVector,
  type Look,
  lookFrom,
  PLAIN,
  pieceName,
  piecesOf,
  REPEATS,
  SET_IDS,
  type SetId,
  setName,
  setOf,
  TONES,
} from '@/core/y2k';
import { Button, Field, FontPicker, Notice, Section, Select, ThumbChoice } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH } from '@/ui/Polish';
import { useOutlines } from '@/ui/useOutlines';
import { type Assets, docItems, docPicture, type Glyphs, sizeOf } from './art';
import { LAYOUT_DRAW } from './layouts';
import {
  ARTS,
  applyLayout,
  applyStyle,
  assets,
  BACKS,
  HOLDS_IMAGE,
  imageIds,
  initialDoc,
  LAYOUT_IDS,
  LAYOUTS,
  type LayoutId,
  MODES,
  MOTIONS,
  type Mode,
  PACKS,
  reroll,
  reseed,
  SMALLS,
  STYLE_NAMES,
  shuffle,
  smallFont,
  styleOf,
  TEXT_KEYS,
  TEXTS,
  tool,
  USES,
  WORDS,
  type Y2kDoc,
} from './model';
import { MANY_SIDE, motionClip, packPictures } from './output';
import { S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((value) => ({ value, label: m[value] }));
const named = <V extends string>(ids: readonly V[], name: (id: V) => string) =>
  ids.map((value) => ({ value, label: name(value) }));
/** 質感、變形裡的一個欄位 */
const look = <K extends keyof Look>(key: K) => ({
  get: (d: Y2kDoc): Look[K] => d.look[key],
  set: (d: Y2kDoc, v: Look[K]): void => {
    d.look = { ...d.look, [key]: v };
  },
});
const shape = <K extends keyof Y2kDoc['arrange']>(key: K) => ({
  get: (d: Y2kDoc): Y2kDoc['arrange'][K] => d.arrange[key],
  set: (d: Y2kDoc, v: Y2kDoc['arrange'][K]): void => {
    d.arrange = { ...d.arrange, [key]: v };
  },
});

/* ---------- 縮圖 ---------- */

const NONE: Glyphs = new Map();
/** 縮圖用的底：質感本來就淺的（發光、白字）要看得見 */
function thumb(
  ctx: CanvasRenderingContext2D,
  d: Y2kDoc,
  more: Assets = { big: NONE, small: NONE },
): void {
  const { width, height } = sizeOf(d);
  const side = ctx.canvas.width - 10;
  const k = side / Math.max(width, height);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(width * k));
  c.height = Math.max(1, Math.round(height * k));
  const g = c.getContext('2d');
  if (!g) return;
  drawPicture(g, { width, height, items: docItems({ d, k, ...more }, LAYOUT_DRAW) }, k);
  ctx.drawImage(c, (ctx.canvas.width - c.width) / 2, (ctx.canvas.height - c.height) / 2);
}
const STILL = { frames: 1, fps: 1, stillTime: 0 } as const;
/** 縮圖跟著現在的質感與顏色 */
function useLook(): Pick<Y2kDoc, 'look' | 'back' | 'back2' | 'ink'> {
  const d = useDeferredValue(tool.use((v) => v));
  const { look: l, back, back2, ink } = d;
  return useMemo(() => ({ look: l, back, back2, ink }), [l, back, back2, ink]);
}
/** 墊在縮圖後面的顏色 */
const fillBack = (ctx: CanvasRenderingContext2D, color: string) => {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
};

function PiecePick({ field, label }: { field: 'piece' | 'deco'; label: string }) {
  const piece = tool.use((d) => d[field]);
  const [set, setSet] = useState<SetId>(() => setOf(tool.now()[field]));
  /* 復原、隨機、開專案檔換到別類時，清單跟著換 */
  const [last, setLast] = useState(piece);
  if (last !== piece) {
    setLast(piece);
    setSet(setOf(piece));
  }
  const now = useLook();
  const options = useMemo(() => named(piecesOf(set), pieceName), [set]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      fillBack(ctx, now.back);
      thumb(ctx, { ...initialDoc(), ...now, piece: id, side: 200 });
    },
    [now],
  );
  return (
    <>
      <Field label={field === 'deco' ? '點綴的種類' : '種類'}>
        <Select
          value={set}
          onValueChange={(v) => setSet(v as SetId)}
          options={SET_IDS.map((v) => ({
            value: v,
            label: `${setName(v)}（${piecesOf(v).length}）`,
          }))}
        />
      </Field>
      <Field label={label}>
        <ThumbChoice
          aria-label={label}
          options={options}
          value={piece}
          onValueChange={(v) => tool.edit((d) => void Object.assign(d, { [field]: v }))}
          draw={draw}
          thumbWidth={130}
          thumbHeight={130}
          minItemWidth={76}
          {...STILL}
        />
      </Field>
    </>
  );
}

const FAMILY_OPTIONS = named(FAMILY_IDS, (id) => FAMILIES[id].name);
function ShapeFields() {
  const family = tool.use((d) => d.family);
  const now = useLook();
  const { knobs, random } = FAMILIES[family];
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: FamilyId) => {
      fillBack(ctx, now.back);
      thumb(ctx, { ...initialDoc(), ...now, mode: 'shape', family: id, side: 200 });
    },
    [now],
  );
  return (
    <>
      <Field label="形狀">
        <ThumbChoice
          aria-label="形狀"
          options={FAMILY_OPTIONS}
          value={family}
          onValueChange={(v) => tool.edit((d) => void Object.assign(d, { family: v }))}
          draw={draw}
          thumbWidth={130}
          thumbHeight={130}
          minItemWidth={84}
          {...STILL}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button icon={<Dices />} data-testid="y2k-roll" onClick={() => tool.edit(reroll)}>
          隨機調一個
        </Button>
        {random && (
          <Button data-testid="y2k-again" onClick={() => tool.edit(reseed)}>
            換一種長相
          </Button>
        )}
        <Button
          icon={<RotateCcw />}
          onClick={() =>
            tool.edit((d) => {
              d.knobs[d.family] = knobs.map((k) => k[3]);
            })
          }
        >
          回到預設
        </Button>
      </div>
      {knobs.map(([label, min, max, , unit], i) => (
        <F.Slide
          key={`${family}-${label}`}
          label={label}
          min={min}
          max={max}
          unit={unit || undefined}
          get={(d) => d.knobs[family][i]!}
          set={(d, v) => {
            d.knobs[family][i] = v;
          }}
        />
      ))}
    </>
  );
}

function ArrangeFields() {
  const repeat = tool.use((d) => d.arrange.repeat);
  return (
    <Section title="變形與排列" persistKey="y2k-kit:arrange" defaultOpen={false}>
      <F.Slide label="寬" min={20} max={300} unit="%" {...shape('wide')} />
      <F.Slide label="高" min={20} max={300} unit="%" {...shape('tall')} />
      <F.Slide label="傾斜" min={-50} max={50} unit="°" {...shape('skew')} />
      <F.Slide label="旋轉" min={-180} max={180} unit="°" {...shape('turn')} />
      <F.Seg label="排列" columns={3} {...shape('repeat')} options={opts(REPEATS)} />
      {repeat !== 'none' && repeat !== 'mirror' && (
        <F.Slide label="幾個" min={2} max={16} {...shape('count')} />
      )}
      {repeat !== 'none' && (
        <F.Slide
          label="間隔"
          hint="調到負的會疊在一起。"
          min={-60}
          max={100}
          unit="%"
          {...shape('gap')}
        />
      )}
      <Button
        icon={<RotateCcw />}
        onClick={() =>
          tool.edit((d) => {
            d.arrange = { ...PLAIN };
          })
        }
      >
        回到原本的樣子
      </Button>
    </Section>
  );
}

const LAYOUT_OPTIONS = named(LAYOUT_IDS, (id) => LAYOUTS[id][0]);
function LayoutPick({ glyphs }: { glyphs: Pick<Assets, 'big' | 'small'> }) {
  const layout = tool.use((d) => d.layout);
  const now = useDeferredValue(tool.use((d) => d));
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: LayoutId) => {
      const d: Y2kDoc = { ...now, mode: 'layout', image: null };
      if (id !== d.layout) applyLayout(d, id);
      thumb(ctx, d, glyphs);
    },
    [now, glyphs],
  );
  return (
    <Field label="版面">
      <ThumbChoice
        aria-label="版面"
        options={LAYOUT_OPTIONS}
        value={layout}
        onValueChange={(v) => tool.edit((d) => applyLayout(d, v))}
        draw={draw}
        thumbWidth={170}
        thumbHeight={170}
        minItemWidth={92}
        {...STILL}
      />
    </Field>
  );
}

/* ---------- 分頁 ---------- */

function PictureTab({ glyphs, note }: { glyphs: Pick<Assets, 'big' | 'small'>; note: string }) {
  const mode = tool.use((d) => d.mode);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="做什麼" persistKey="y2k-kit:what">
        <F.Seg<Mode> label="種類" {...F.on('mode')} options={opts(MODES)} />
        <Button icon={<Dices />} data-testid="y2k-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機配一個
        </Button>
        {mode === 'layout' && <LayoutPick glyphs={glyphs} />}
      </Section>
      {mode === 'piece' && (
        <Section title="圖案" persistKey="y2k-kit:piece">
          <PiecePick field="piece" label="圖案" />
        </Section>
      )}
      {mode === 'shape' && (
        <Section title="自己調" persistKey="y2k-kit:shape">
          <ShapeFields />
        </Section>
      )}
      {mode === 'layout' ? <LayoutFields note={note} /> : <ArrangeFields />}
    </div>
  );
}

const SMALL_OPTIONS = named(Object.keys(SMALLS) as (keyof typeof SMALLS)[], (id) => SMALLS[id][0]);
/** 標題有套質感、可以選字型的版面 */
const BIG_TITLE = new Set<LayoutId>(['title', 'poster', 'frame', 'plate', 'disc', 'sheet']);
/** 看得到點綴的版面 */
const NO_DECO = new Set<LayoutId>(['sheet']);
function LayoutFields({ note }: { note: string }) {
  const layout = tool.use((d) => d.layout);
  const art = tool.use((d) => d.art);
  const image = tool.use((d) => d.image);
  const font = tool.use((d) => d.font);
  const text = tool.use((d) => d.title);
  const some = tool.use((d) => d.decoAmount > 0);
  const words = WORDS[layout];
  const any = TEXT_KEYS.some((k) => words[k]);
  return (
    <>
      {any && (
        <Section title="文字" persistKey="y2k-kit:text">
          {TEXT_KEYS.filter((k) => words[k]).map((k) => (
            <F.Text
              key={k}
              label={words[k]!}
              hint={k === 'title' && BIG_TITLE.has(layout) ? '換行就會排成兩行。' : undefined}
              maxLength={k === 'body' ? 300 : k === 'number' ? 6 : k === 'sub' ? 60 : 40}
              rows={k === 'body' ? 4 : k === 'title' && BIG_TITLE.has(layout) ? 2 : undefined}
              testId={`y2k-${k}`}
              {...F.on(k)}
            />
          ))}
          {BIG_TITLE.has(layout) && (
            <>
              <Field label="標題的字型">
                <FontPicker
                  value={font}
                  previewText={text.replace(/\n/g, '')}
                  onChange={(v) =>
                    tool.edit((d) => {
                      d.font = v;
                    })
                  }
                />
              </Field>
              {note && <Notice tone="warning">{note}</Notice>}
              <F.Slide label="字寬" min={60} max={200} unit="%" {...F.on('wide')} />
              <F.Slide label="傾斜" min={-30} max={30} unit="°" {...F.on('skew')} />
              <F.Slide label="字距" min={-20} max={60} unit="%" {...F.on('gap')} />
            </>
          )}
          <F.Seg label="小字的字型" columns={4} {...F.on('small')} options={SMALL_OPTIONS} />
          {layout === 'title' && <F.Switch label="標題外面繞一圈" {...F.on('ring')} />}
        </Section>
      )}
      {HOLDS_IMAGE.has(layout) && (
        <Section title="自己的圖" persistKey="y2k-kit:image">
          <DocImage
            assets={assets}
            value={image}
            maxSide={2400}
            label="拖放或貼上立繪、照片"
            library="item"
            cutout
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        </Section>
      )}
      <Section title="圖案" persistKey="y2k-kit:art">
        {layout === 'sheet' ? (
          <p className="m-0 text-sm text-muted">素材表會排出這一類的每一個圖案。</p>
        ) : (
          <F.Seg label="主角" {...F.on('art')} options={opts(ARTS)} />
        )}
        {art === 'shape' && layout !== 'sheet' ? (
          <ShapeFields />
        ) : (
          <PiecePick field="piece" label="圖案" />
        )}
      </Section>
      {!NO_DECO.has(layout) && (
        <Section title="點綴" persistKey="y2k-kit:deco">
          <F.Slide label="多少" min={0} max={100} unit="%" {...F.on('decoAmount')} />
          {some && (
            <>
              <F.Pick
                label="點綴的質感"
                {...F.on('decoFinish')}
                options={[
                  { value: 'same', label: '和主角一樣' },
                  ...named(FINISH_IDS, (id) => FINISHES[id]),
                ]}
              />
              <PiecePick field="deco" label="點綴的圖案" />
            </>
          )}
        </Section>
      )}
    </>
  );
}

const STYLE_OPTIONS = named(STYLE_NAMES, (v) => v);
const FINISH_OPTIONS = named(FINISH_IDS, (id) => FINISHES[id]);
/** 縮圖用現在的圖案（版面用主角） */
function useSubject(): Partial<Y2kDoc> {
  const d = useDeferredValue(tool.use((v) => v));
  const own = d.mode === 'shape' || (d.mode === 'layout' && d.art === 'shape');
  const { piece, family, knobs, seed } = d;
  return useMemo(
    () => ({ piece, family, knobs, seed, mode: own ? 'shape' : 'piece', side: 200 }) as const,
    [piece, family, knobs, seed, own],
  );
}
function LookTab() {
  const mode = tool.use((d) => d.mode);
  const finish = tool.use((d) => d.look.finish);
  const style = tool.use(styleOf);
  const border = tool.use((d) => d.look.border);
  const bg = tool.use((d) => d.bg);
  const backed = tool.use((d) => d.backed);
  const subject = useSubject();
  const now = useLook();
  const drawStyle = useCallback(
    (ctx: CanvasRenderingContext2D, name: string) => {
      const d: Y2kDoc = { ...initialDoc(), ...subject };
      applyStyle(d, name);
      fillBack(ctx, d.back);
      thumb(ctx, d);
    },
    [subject],
  );
  const drawFinish = useCallback(
    (ctx: CanvasRenderingContext2D, id: FinishId) => {
      fillBack(ctx, now.back);
      const l = {
        ...lookFrom(id, now.look.main, now.look.sub, now.look.accent),
        tone: now.look.tone,
      };
      thumb(ctx, { ...initialDoc(), ...subject, look: id === now.look.finish ? now.look : l });
    },
    [subject, now],
  );
  const u = USES[finish];
  const COLOR = { main: '主色', sub: '第二色', accent: '第三色' } as const;
  const layout = mode === 'layout';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="現成風格" persistKey="y2k-kit:style">
        <ThumbChoice
          aria-label="現成風格"
          options={STYLE_OPTIONS}
          value={style}
          onValueChange={(v) => tool.edit((d) => applyStyle(d, v))}
          draw={drawStyle}
          thumbWidth={140}
          thumbHeight={140}
          minItemWidth={84}
          {...STILL}
        />
      </Section>
      <Section title="質感" persistKey="y2k-kit:finish">
        <ThumbChoice
          aria-label="質感"
          options={FINISH_OPTIONS}
          value={finish}
          onValueChange={(v) =>
            tool.edit((d) => {
              const { main, sub, accent, tone, corner, border: b, borderColor } = d.look;
              d.look = { ...lookFrom(v, main, sub, accent), tone, corner, border: b, borderColor };
            })
          }
          draw={drawFinish}
          thumbWidth={130}
          thumbHeight={130}
          minItemWidth={76}
          {...STILL}
        />
        {u.tone && <F.Seg label="金屬的顏色" columns={3} {...look('tone')} options={opts(TONES)} />}
        {u.amount && <F.Slide label={u.amount} min={0} max={100} unit="%" {...look('amount')} />}
        {u.line && <F.Slide label="線的粗細" min={1} max={20} {...look('line')} />}
        {u.angle && (
          <F.Slide label={u.angle} min={-180} max={180} step={5} unit="°" {...look('angle')} />
        )}
        {u.corner && <F.Seg label="轉角" {...look('corner')} options={opts(CORNERS)} />}
        <F.Slide
          label="外圍的邊"
          hint="像貼紙一樣多一圈，疊在花的背景上比較清楚。"
          min={0}
          max={20}
          {...look('border')}
        />
        {border > 0 && <F.Color label="邊的顏色" {...look('borderColor')} />}
      </Section>
      <Section title="顏色" persistKey="y2k-kit:color">
        {u.colors.map((c) => (
          <F.Color key={c} label={COLOR[c]} {...look(c)} />
        ))}
        {!u.colors.length && (
          <p className="m-0 text-sm text-muted">金屬的顏色在上面的「質感」選。</p>
        )}
        {!layout && <F.Switch label="鋪底色" {...F.on('backed')} />}
        {(layout || backed) && (
          <>
            <F.Pick label="底" {...F.on('bg')} options={opts(BACKS)} />
            {bg !== 'none' && <F.Color label="底色" {...F.on('back')} />}
            {bg !== 'none' && bg !== 'plain' && <F.Color label="底的第二色" {...F.on('back2')} />}
          </>
        )}
        {layout && <F.Color label="小字與線" {...F.on('ink')} />}
      </Section>
      <Section title="動態、大小與檔名" persistKey="y2k-kit:size">
        <F.Pick label="會動的方式" {...F.on('motion')} options={opts(MOTIONS)} />
        <F.Slide label="一輪幾秒" min={1} max={6} step={0.5} unit="秒" {...F.on('loop')} />
        {!layout && <F.Num label="長邊" min={200} max={3000} unit="px" {...F.on('side')} />}
        <F.Text label="檔名" maxLength={30} testId="y2k-name" {...F.on('name')} />
      </Section>
    </div>
  );
}

const nameFor = (d: Y2kDoc): string =>
  d.name.trim() ||
  (d.mode === 'piece'
    ? pieceName(d.piece)
    : d.mode === 'shape'
      ? FAMILIES[d.family].name
      : `${d.title.split('\n')[0]!.trim()}${d.title.trim() ? '-' : ''}${LAYOUTS[d.layout][0]}`);

/** 每一種版面的範例字也先載好，換版面時不用等 */
const SAMPLES = Object.values(TEXTS);
const uniq = (t: string) => [...new Set(t)].join('');

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const bitmap = d.image ? bitmaps.get(d.image.id) : undefined;
  const image = useMemo(
    () => bitmap && { source: bitmap, width: bitmap.width, height: bitmap.height },
    [bitmap],
  );
  const layout = d.mode === 'layout';
  const bigText = layout ? uniq(`${d.title}${SAMPLES.map((v) => v.title).join('')}`) : '';
  /* 素材表上的圖案名字 */
  const set = setOf(d.piece);
  const names = `${setName(set)}${piecesOf(set).map(pieceName).join('')}`;
  const smallText = layout
    ? uniq(
        `${d.title}${d.sub}${d.body}${d.number}${SAMPLES.map((v) => v.title + v.sub + v.body + v.number).join('')}NO.0123456789${names}`,
      )
    : '';
  const small = useMemo(() => smallFont(d.small), [d.small]);
  const bigBook = useOutlines(d.font, bigText);
  const smallBook = useOutlines(small, smallText);
  const glyphs = useMemo(
    () => ({ big: bigBook.book?.glyphs ?? NONE, small: smallBook.book?.glyphs ?? NONE }),
    [bigBook.book, smallBook.book],
  );
  const more = useMemo<Assets>(() => ({ ...glyphs, image }), [glyphs, image]);
  const made = useMemo(() => docPicture(d, LAYOUT_DRAW, more), [d, more]);
  const views = useMemo(
    () => [{ value: 'still', label: '圖', picture: () => made.picture, finish: made.finish }],
    [made],
  );
  const clip = useMemo(() => motionClip(d, more), [d, more]);
  const { width, height } = made.picture;
  const inTitle = (chars: string) => [...chars].filter((c) => d.title.includes(c)).join('');
  const note = !bigBook.book
    ? ''
    : bigBook.book.failed
      ? bigBook.book.glyphs.size
        ? S.failed
        : S.offline
      : [
          inTitle(bigBook.book.borrowed) && S.borrowed(inTitle(bigBook.book.borrowed)),
          inTitle(bigBook.book.missing) && S.missing(inTitle(bigBook.book.missing)),
        ]
          .filter(Boolean)
          .join('');
  const clear = layout ? d.bg === 'none' : !d.backed || d.bg === 'none';
  return (
    <PictureToolShell
      tool={tool}
      id="y2k"
      name={S.name}
      title={nameFor(d)}
      usage={S.usage}
      files={files}
      start="still"
      polish={POLISH}
      waiting={layout && (bigBook.loading || smallBook.loading)}
      motion={{ label: '會動的', clip, fps: 20, scaleOptions: [0.25, 0.5, 0.75, 1] }}
      tabs={[
        { value: 'picture', label: '做什麼', content: <PictureTab glyphs={glyphs} note={note} /> },
        { value: 'look', label: '質感與顏色', content: <LookTab /> },
      ]}
      views={views}
      below={`${nameFor(d)}，${width} × ${height} px${clear ? '，背景是透明的' : ''}${isVector(d.look.finish) ? '，可以存 SVG' : ''}。`}
      options={
        <F.Pick
          label="要打包什麼"
          hint={d.pack === 'all' ? `一次打包全部時，長邊最多 ${MANY_SIDE} px。` : undefined}
          {...F.on('pack')}
          options={opts(PACKS)}
        />
      }
      bundle={{ label: `打包${PACKS[d.pack]}（ZIP）`, pictures: () => packPictures(d, more) }}
    />
  );
}
