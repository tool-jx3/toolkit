/** 手繪素材組：手繪筆觸的圖案、花束與版面。規格：docs/refactor/specs/hand-drawn.md */
import { Brush, Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { downloadBlob, safeFileName } from '@/core/files';
import {
  BLOOM_SHAPES,
  FILLERS,
  FLOWER_IDS,
  FLOWERS,
  type FlowerId,
  GREENS,
  PIECE_SETS,
  pieceName,
  piecesOf,
  STYLE_IDS,
  STYLES,
  type StyleId,
  setName,
  setOf,
} from '@/core/handdrawn';
import { Button, Field, Section, Select, ThumbChoice, useToast } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { docPicture, paintDoc, sizeOf } from './art';
import { LAYOUT_DRAW } from './layouts';
import {
  ARTS,
  applyLayout,
  applyPalette,
  assets,
  canTie,
  type DrawnDoc,
  FONTS,
  imageIds,
  initialDoc,
  LAYOUT_IDS,
  LAYOUTS,
  type LayoutId,
  MODES,
  type Mode,
  PACKS,
  PALETTE_NAMES,
  PATTERNS,
  paletteOf,
  reseed,
  shuffle,
  TEXTS,
  TOKENS,
  tool,
  WINDOWS,
} from './model';
import { MANY_SIDE, packPictures, roomZip, WIGGLES, wiggleClip } from './output';
import { S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((value) => ({ value, label: m[value] }));
const named = <V extends string>(ids: readonly V[], name: (id: V) => string) =>
  ids.map((value) => ({ value, label: name(value) }));

/* ---------- 縮圖 ---------- */

/** 縮圖跟著現在的筆觸與顏色；滑鼠移過去會抖 */
function useLook(): Partial<DrawnDoc> {
  const d = useDeferredValue(tool.use((v) => v));
  const { style, under, hue1, hue2, hue3, accent, leaf, ink, paper, back } = d;
  return useMemo(
    () => ({ style, under, hue1, hue2, hue3, accent, leaf, ink, paper, back }),
    [style, under, hue1, hue2, hue3, accent, leaf, ink, paper, back],
  );
}
/** 畫進正方形的縮圖（置中） */
function thumb(ctx: CanvasRenderingContext2D, d: DrawnDoc, t: number): void {
  const { width, height } = sizeOf(d);
  const side = ctx.canvas.width - 8;
  const k = side / Math.max(width, height);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(width * k));
  c.height = Math.max(1, Math.round(height * k));
  const g = c.getContext('2d');
  if (!g) return;
  paintDoc(g, d, LAYOUT_DRAW, undefined, Math.floor(t * WIGGLES));
  ctx.drawImage(c, (ctx.canvas.width - c.width) / 2, (ctx.canvas.height - c.height) / 2);
}
const THUMB = { frames: WIGGLES, fps: 6, stillTime: 0 } as const;

function PiecePick() {
  const piece = tool.use((d) => d.piece);
  const [set, setSet] = useState(() => setOf(tool.now().piece));
  /* 復原、隨機、開專案檔換到別類時，清單跟著換 */
  const [last, setLast] = useState(piece);
  if (last !== piece) {
    setLast(piece);
    setSet(setOf(piece));
  }
  const look = useLook();
  const options = useMemo(() => named(piecesOf(set), pieceName), [set]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string, t: number) =>
      thumb(ctx, { ...initialDoc(), ...look, piece: id, side: 200 }, t),
    [look],
  );
  return (
    <>
      <SetPick set={set} onSet={setSet} />
      <Field label="圖案">
        <ThumbChoice
          aria-label="圖案"
          options={options}
          value={piece}
          onValueChange={(v) => tool.edit((d) => void Object.assign(d, { piece: v }))}
          draw={draw}
          thumbWidth={130}
          thumbHeight={130}
          minItemWidth={76}
          {...THUMB}
        />
      </Field>
    </>
  );
}
function SetPick({ set, onSet }: { set: string; onSet: (v: string) => void }) {
  return (
    <Field label="種類">
      <Select
        value={set}
        onValueChange={onSet}
        options={PIECE_SETS.map((v) => ({
          value: v,
          label: `${setName(v)}（${piecesOf(v).length}）`,
        }))}
      />
    </Field>
  );
}

const FLOWER_OPTIONS = named(FLOWER_IDS, (id) => FLOWERS[id].name);
const NONE = { value: 'none' as const, label: '不放' };
function BloomFields() {
  const tie = tool.use((d) => canTie(d.shape));
  const layout = tool.use((d) => d.mode === 'layout' && d.layout === 'frame');
  return (
    <>
      <F.Seg label="排法" columns={3} {...F.on('shape')} options={opts(BLOOM_SHAPES)} />
      <F.Pick<FlowerId> label="主要的花" {...F.on('flower1')} options={FLOWER_OPTIONS} />
      <F.Pick label="第二種花" {...F.on('flower2')} options={[NONE, ...FLOWER_OPTIONS]} />
      <F.Pick label="第三種花" {...F.on('flower3')} options={[NONE, ...FLOWER_OPTIONS]} />
      <F.Pick
        label="配的葉子"
        {...F.on('filler')}
        options={[NONE, ...named(FILLERS, (id) => GREENS[id]!.name)]}
      />
      <F.Slide label="花的數量" min={20} max={100} unit="%" {...F.on('amount')} />
      <F.Slide label="花的大小" min={60} max={150} unit="%" {...F.on('bloomSize')} />
      {(tie || layout) && <F.Switch label="綁蝴蝶結" {...F.on('bow')} />}
    </>
  );
}

const LAYOUT_OPTIONS = named(LAYOUT_IDS, (id) => LAYOUTS[id][0]);
function LayoutPick() {
  const layout = tool.use((d) => d.layout);
  const look = useLook();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: LayoutId) =>
      thumb(
        ctx,
        { ...initialDoc(), ...look, mode: 'layout', layout: id, ...TEXTS[id], amount: 35 },
        0,
      ),
    [look],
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
        frames={1}
        fps={1}
        stillTime={0}
      />
    </Field>
  );
}

/* ---------- 分頁 ---------- */

function PictureTab() {
  const mode = tool.use((d) => d.mode);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫什麼" persistKey="hand-drawn:what">
        <F.Seg<Mode> label="種類" {...F.on('mode')} options={opts(MODES)} />
        <Button icon={<Dices />} data-testid="drawn-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機配一個
        </Button>
        {mode === 'layout' && <LayoutPick />}
      </Section>
      {mode === 'piece' && (
        <Section title="圖案" persistKey="hand-drawn:piece">
          <PiecePick />
        </Section>
      )}
      {mode === 'bloom' && (
        <Section title="花束" persistKey="hand-drawn:bloom">
          <BloomFields />
        </Section>
      )}
      {mode === 'layout' && <LayoutFields />}
    </div>
  );
}

type TextKey = 'title' | 'script' | 'body' | 'small' | 'number';
/** 每一種版面用到哪些字，叫什麼名字 */
const WORDS: Record<LayoutId, Partial<Record<TextKey, string>>> = {
  ticket: { title: '標題', script: '手寫字', body: '票種', small: '時間地點', number: '號碼' },
  record: { title: '標題', script: '手寫字', body: '房規（一行一條）', small: '左下的小字' },
  player: { title: '曲名', script: '手寫字', body: '時間（現在／全部）', small: '上面的小字' },
  number: { number: '數字' },
  stamp: {
    title: '標題',
    script: '手寫字',
    body: '左上的字',
    small: '最下面的小字',
    number: '面額',
  },
  badge: { title: '緞帶上的字', script: '手寫字', body: '繞一圈的字' },
  frame: { title: '名字', script: '手寫字', small: '最下面的字' },
  mesh: {
    title: '名字',
    script: '手寫字',
    body: '數值（一行一格）',
    small: '名字下面的字',
    number: '編號',
  },
  room: {
    title: '標題',
    script: '手寫字',
    body: '選單（一行一個）',
    small: '票與曲名',
    number: '號碼',
  },
};
const TEXT_KEYS: readonly TextKey[] = ['title', 'script', 'body', 'small', 'number'];
const LONG = new Set<LayoutId>(['record', 'mesh', 'room']);

function LayoutFields() {
  const layout = tool.use((d) => d.layout);
  const art = tool.use((d) => d.art);
  const image = tool.use((d) => d.image);
  const words = WORDS[layout];
  return (
    <>
      <Section title="主圖" persistKey="hand-drawn:art">
        <F.Seg label="放什麼" {...F.on('art')} options={opts(ARTS)} />
        {art === 'piece' && <PiecePick />}
        {art === 'image' && (
          <DocImage
            assets={assets}
            value={image}
            maxSide={2400}
            label="拖放或貼上立繪、照片"
            library="item"
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        )}
        {art === 'image' && layout === 'room' && (
          <p className="m-0 text-sm text-muted">房間樣板裡只有入場券會放自己的圖。</p>
        )}
        {(art === 'bloom' || layout === 'frame' || layout === 'room') && <BloomFields />}
      </Section>
      <Section title="文字" persistKey="hand-drawn:text">
        {TEXT_KEYS.filter((k) => words[k]).map((k) => (
          <F.Text
            key={k}
            label={words[k]!}
            maxLength={k === 'body' ? 300 : k === 'number' ? 4 : k === 'small' ? 60 : 40}
            rows={k === 'body' && LONG.has(layout) ? 4 : undefined}
            testId={`drawn-${k}`}
            {...F.on(k)}
          />
        ))}
        <F.Pick label="字型" {...F.on('font')} options={named(FONT_IDS, (id) => FONTS[id][0])} />
      </Section>
      <Section title="紙與花紋" persistKey="hand-drawn:sheet">
        <F.Switch label="深色的紙" {...F.on('dark')} />
        {(layout === 'ticket' || layout === 'frame' || layout === 'room') && (
          <F.Seg label="窗的形狀" columns={3} {...F.on('window')} options={opts(WINDOWS)} />
        )}
        {layout === 'number' && (
          <F.Seg label="棋子的形狀" columns={3} {...F.on('token')} options={opts(TOKENS)} />
        )}
        {(layout === 'number' ||
          layout === 'record' ||
          layout === 'player' ||
          layout === 'frame' ||
          layout === 'room') && (
          <F.Seg label="花紋" columns={3} {...F.on('pattern')} options={opts(PATTERNS)} />
        )}
      </Section>
    </>
  );
}
const FONT_IDS = Object.keys(FONTS) as (keyof typeof FONTS)[];

const STYLE_OPTIONS = named(STYLE_IDS, (id) => STYLES[id]);
function StylePick() {
  const style = tool.use((d) => d.style);
  const piece = tool.use((d) => d.piece);
  const look = useLook();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: StyleId, t: number) =>
      thumb(ctx, { ...initialDoc(), ...look, style: id, piece, side: 200 }, t),
    [look, piece],
  );
  return (
    <Field label="筆觸">
      <ThumbChoice
        aria-label="筆觸"
        options={STYLE_OPTIONS}
        value={style}
        onValueChange={(v) => tool.edit((d) => void Object.assign(d, { style: v }))}
        draw={draw}
        thumbWidth={150}
        thumbHeight={150}
        minItemWidth={84}
        {...THUMB}
      />
    </Field>
  );
}
function LookTab() {
  const mode = tool.use((d) => d.mode);
  const style = tool.use((d) => d.style);
  const under = tool.use((d) => d.under);
  /* 每種筆觸只露出真的有作用的設定 */
  const dense = style === 'watercolor' || style === 'pencil';
  const grainy = dense || style === 'charcoal';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="筆觸" persistKey="hand-drawn:style">
        <StylePick />
        <Button icon={<Brush />} data-testid="drawn-again" onClick={() => tool.edit(reseed)}>
          重新畫一次
        </Button>
        <F.Slide
          label="手抖"
          hint="線有多歪；0 是最整齊的。"
          min={0}
          max={250}
          step={5}
          unit="%"
          {...F.on('rough')}
        />
        {grainy && (
          <F.Slide label="顏料的顆粒" min={0} max={160} step={5} unit="%" {...F.on('grain')} />
        )}
        {dense && <F.Slide label="顏色的濃度" min={20} max={100} unit="%" {...F.on('density')} />}
        {style !== 'neon' && (
          <>
            <F.Switch
              label="底下墊一層白"
              hint="疊在深色背景上顏色才不會變暗；墨線關掉就只剩線。"
              {...F.on('under')}
            />
            {under && <F.Slide label="白邊的粗細" min={0} max={12} {...F.on('border')} />}
          </>
        )}
      </Section>
      <Section title="顏色" persistKey="hand-drawn:color">
        <F.Pick<string>
          label="現成的配色"
          get={paletteOf}
          set={applyPalette}
          options={[
            ...PALETTE_NAMES.map((v) => ({ value: v, label: v })),
            { value: 'custom', label: '自訂' },
          ]}
        />
        <F.Color label="主色" {...F.on('hue1')} />
        <F.Color label="第二色" hint="花束的第二種花。" {...F.on('hue2')} />
        <F.Color label="第三色" hint="第三種花、緞帶。" {...F.on('hue3')} />
        <F.Color label="金屬與花心" {...F.on('accent')} />
        <F.Color label="葉子" {...F.on('leaf')} />
        <F.Color label="線與墨" {...F.on('ink')} />
        <F.Color label="紙" {...F.on('paper')} />
        {mode === 'layout' && <F.Color label="版面的底色" {...F.on('back')} />}
      </Section>
      <Section title="大小與檔名" persistKey="hand-drawn:size">
        {mode !== 'layout' && (
          <F.Num label="長邊" min={200} max={3000} unit="px" {...F.on('side')} />
        )}
        <F.Text label="檔名" maxLength={30} testId="drawn-name" {...F.on('name')} />
      </Section>
    </div>
  );
}
function RoomExport() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <Section title="CCFOLIA 房間" persistKey="hand-drawn:room">
      <p className="m-0 text-sm text-muted">
        底板是背景，標題、入場券、唱片、選單、播放列與花各是一塊可以搬動的面板。
      </p>
      <Button
        wrap
        loading={busy}
        disabled={busy}
        data-testid="drawn-room"
        onClick={async () => {
          setBusy(true);
          try {
            const d = tool.now();
            const name = `${safeFileName(d.name.trim() || d.title.trim() || S.name)}-房間.zip`;
            downloadBlob(
              new Blob([(await roomZip(d)) as BlobPart], { type: 'application/zip' }),
              name,
            );
            toast({ title: `已下載 ${name}`, tone: 'success' });
          } catch (e) {
            toast({
              title: '房間做不出來',
              description: e instanceof Error ? e.message : undefined,
              tone: 'danger',
            });
          } finally {
            setBusy(false);
          }
        }}
      >
        下載房間 ZIP
      </Button>
    </Section>
  );
}

const nameFor = (d: DrawnDoc): string =>
  d.name.trim() ||
  (d.mode === 'piece'
    ? pieceName(d.piece)
    : d.mode === 'bloom'
      ? `${FLOWERS[d.flower1].name}${BLOOM_SHAPES[d.shape]}`
      : LAYOUTS[d.layout][0]);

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
  const text = `${TEXT_KEYS.map((k) => d[k]).join('')}0123456789入場券房規播放第一幕`;
  const fonts = usePictureFonts(
    layout
      ? [
          ...FONTS[d.font][2].map(
            (f) => [f, d.font === 'serif' || d.font === 'roman' ? 700 : 400] as const,
          ),
          ['Caveat', 700],
          ['LXGW WenKai TC', 700],
          ['Noto Sans TC', 500],
        ]
      : [],
    text,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const made = useMemo(() => docPicture(d, LAYOUT_DRAW, image), [d, image, fonts]);
  const views = useMemo(
    () => [{ value: 'still', label: '圖', picture: () => made.picture, finish: made.finish }],
    [made],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const clip = useMemo(() => wiggleClip(d, image), [d, image, fonts]);
  const { width, height } = made.picture;
  return (
    <PictureToolShell
      tool={tool}
      id="drawn"
      name={S.name}
      title={nameFor(d)}
      usage={S.usage}
      files={files}
      start="still"
      motion={{ label: '會動的', clip, fps: 10, scaleOptions: [0.25, 0.5, 0.75, 1] }}
      tabs={[
        { value: 'picture', label: '畫什麼', content: <PictureTab /> },
        { value: 'look', label: '筆觸與顏色', content: <LookTab /> },
      ]}
      views={views}
      below={`${nameFor(d)}，${width} × ${height} px${layout ? '' : '，背景是透明的'}。`}
      options={
        <F.Pick
          label="要打包什麼"
          hint={
            d.pack === 'all'
              ? `一次打包全部時，長邊最多 ${MANY_SIDE} px，大約要等一分鐘。`
              : undefined
          }
          {...F.on('pack')}
          options={opts(PACKS)}
        />
      }
      bundle={{ label: `打包${PACKS[d.pack]}（ZIP）`, pictures: () => packPictures(d, image) }}
      output={layout && d.layout === 'room' ? <RoomExport /> : undefined}
    />
  );
}
