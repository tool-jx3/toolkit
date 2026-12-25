/** 素材庫的對話框（由 ArtLibraryButton 用到才載入）：八類素材、上色、來源；選好變成一個圖檔 */
import { Shuffle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { findArt } from '@/core/artlib/arts';
import { type ArtKind, hasClear, nextPlate } from '@/core/artlib/gallery';
import {
  type Coloring,
  drawnShapes,
  handCanvas,
  INKS,
  initialColoring,
  type LibraryPick,
  pickCanvas,
  pickFile,
  pickLabel,
  pixelCanvas,
  type ShapePick,
  type Tint,
  y2kCanvas,
} from '@/core/artlib/make';
import {
  PIECE_SETS,
  pieceName,
  piecesOf,
  STYLE_IDS,
  STYLES,
  type StyleId,
  setName,
} from '@/core/handdrawn';
import { ICON_SETS, iconName } from '@/core/pixelicon/catalog';
import { PALETTES } from '@/core/pixelicon/colors';
import { drawPicture } from '@/core/vector';
import { MOTIFS, type MotifId, motifName } from '@/core/vector/motifs';
import { PROP_GROUPS } from '@/core/vector/papercutCatalog';
import type { PropId } from '@/core/vector/papercuts';
import * as Y2k from '@/core/y2k';
import { ArtGallery } from './ArtGallery';
import type { LibraryTab } from './ArtLibraryButton';
import { Button } from './Button';
import { ColorField } from './ColorField';
import { Dialog } from './Dialog';
import { Field } from './Field';
import { Segmented } from './Segmented';
import { Select } from './Select';
import { Tabs } from './Tabs';
import { ThumbToggles } from './ThumbToggles';
import { useToast } from './Toast';
import { Toggle } from './Toggle';

export interface ArtLibraryProps {
  first: LibraryTab;
  multiple?: boolean;
  onFile: (file: File) => void;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
}

const TINT_LABEL: Record<Tint, string> = {
  gray: '黑白',
  sepia: '泛黃',
  duo: '兩個顏色',
  flat: '剪影',
};
const PREVIEW = 160;
const CUTS = PROP_GROUPS.flatMap((g) =>
  g.items.map((q) => ({ value: q.id, label: q.label, group: g.label })),
);
const CHARMS = MOTIFS.map((value) => ({ value, label: motifName(value) }));
/** 這一頁上次用的顏色：接著選下一張時不用重設 */
let lastColoring: Coloring | null = null;

/** 選中的那一張，照現在的顏色 */
function Preview({ pick, coloring }: { pick: LibraryPick; coloring: Coloring }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'wait' | 'ok' | 'failed'>('wait');
  useEffect(() => {
    let live = true;
    pickCanvas(pick, coloring, PREVIEW * 2).then(
      (img) => {
        const c = canvas.current;
        const ctx = c?.getContext('2d');
        if (!live || !c || !ctx) return;
        c.width = img.width;
        c.height = img.height;
        ctx.drawImage(img as CanvasImageSource, 0, 0);
        setState('ok');
      },
      () => live && setState('failed'),
    );
    return () => {
      live = false;
    };
  }, [pick, coloring]);
  return (
    <div className="checker relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border sm:size-32">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${pickLabel(pick)}的預覽`}
        className="max-h-full max-w-full"
        data-testid="art-library-preview"
        data-state={state}
      />
      {state === 'ok' ? null : (
        <span className="absolute inset-0 flex items-center justify-center bg-surface-2 text-xs text-muted">
          {state === 'wait' ? '準備中…' : '載入失敗'}
        </span>
      )}
    </div>
  );
}

export function ArtLibrary({ first, multiple, onFile, onClose, returnFocus }: ArtLibraryProps) {
  const toast = useToast();
  const [tab, setTab] = useState<LibraryTab>(first);
  const [pick, setPick] = useState<LibraryPick | null>(null);
  const [coloring, setColoring] = useState<Coloring>(() => ({
    ...(lastColoring ?? initialColoring()),
    /* 當照片用時天空填滿，當物品疊上去時留著透明 */
    fill: first === 'photo',
  }));
  const [busy, setBusy] = useState(false);
  const set = (next: Partial<Coloring>) =>
    setColoring((c) => {
      lastColoring = { ...c, ...next };
      return lastColoring;
    });
  const { ink, style, pixel, sticker, y2k } = coloring;
  const [icons, setIcons] = useState(ICON_SETS[0]!.id);
  const [y2kSet, setY2kSet] = useState<Y2k.SetId>('spark');
  const [group, setGroup] = useState(PIECE_SETS[0]!);
  const drawCut = useCallback(
    (ctx: CanvasRenderingContext2D, id: PropId) => thumb(ctx, { from: 'cut', id }, ink),
    [ink],
  );
  const drawMotif = useCallback(
    (ctx: CanvasRenderingContext2D, id: MotifId) => thumb(ctx, { from: 'motif', id }, ink),
    [ink],
  );
  const drawHand = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      const img = handCanvas(id, { ink, style }, THUMB * 0.86);
      ctx.fillStyle = '#cbc8d2';
      ctx.fillRect(0, 0, THUMB, THUMB);
      ctx.drawImage(img as CanvasImageSource, (THUMB - img.width) / 2, (THUMB - img.height) / 2);
    },
    [ink, style],
  );
  const drawPixel = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      const img = pixelCanvas(id, { pixel, sticker }, THUMB);
      ctx.fillStyle = '#cbc8d2';
      ctx.fillRect(0, 0, THUMB, THUMB);
      ctx.drawImage(img as CanvasImageSource, (THUMB - img.width) / 2, (THUMB - img.height) / 2);
    },
    [pixel, sticker],
  );
  const drawY2k = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      const img = y2kCanvas(id, { y2k, sticker }, THUMB * 0.86);
      ctx.fillStyle = sticker ? '#cbc8d2' : Y2k.STYLES[y2k]![1].back;
      ctx.fillRect(0, 0, THUMB, THUMB);
      ctx.drawImage(img as CanvasImageSource, (THUMB - img.width) / 2, (THUMB - img.height) / 2);
    },
    [y2k, sticker],
  );
  const art = pick?.from === 'art' ? pick.art : null;
  const clear = art !== null && hasClear(art);
  const source = art ? findArt(art) : undefined;
  const plate = art ? nextPlate(art) : null;
  /* 沒有透明的照片變成剪影只剩一塊顏色 */
  const shown: Coloring =
    art && !clear && coloring.tint === 'flat' ? { ...coloring, tint: 'duo' } : coloring;
  const photos = (kind: ArtKind) => (
    <ArtGallery kind={kind} now={art ?? ''} onPick={(v) => setPick({ from: 'art', art: v })} />
  );
  const use = async () => {
    if (!pick || busy) return;
    setBusy(true);
    try {
      onFile(await pickFile(pick, shown));
      if (multiple) toast({ title: `已加入「${pickLabel(pick)}」`, tone: 'success' });
      else onClose();
    } catch (e) {
      toast({
        title: '這張素材拿不到',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  const name = pick ? (
    <p className="m-0 min-w-0 text-sm">
      <span className="font-semibold">{pickLabel(pick)}</span>
      {source ? (
        <>
          {' '}
          <a
            href={source.page}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-muted underline"
            title={source.title}
          >
            {source.from}
          </a>
        </>
      ) : null}
    </p>
  ) : null;
  return (
    <Dialog
      title="素材庫"
      description={multiple ? '可以連續加好幾張。' : '選一張，換好顏色再放進來。'}
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      size="xl"
      returnFocus={returnFocus ?? null}
      footer={
        pick ? (
          <div
            className="flex w-full min-w-0 flex-wrap items-start gap-3"
            data-testid="art-library-bar"
          >
            <Preview key={JSON.stringify(pick)} pick={pick} coloring={shown} />
            <div className="order-last flex w-full min-w-0 flex-col gap-2 sm:order-none sm:w-auto sm:flex-1">
              <div className="hidden sm:block">{name}</div>
              {art ? (
                <>
                  <Segmented<Tint>
                    size="sm"
                    className="self-start"
                    aria-label="顏色"
                    value={shown.tint}
                    onValueChange={(tint) => set({ tint })}
                    options={(['gray', 'sepia', 'duo', 'flat'] as const)
                      .filter((v) => v !== 'flat' || clear)
                      .map((v) => ({ value: v, label: TINT_LABEL[v] }))}
                  />
                  <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
                    {shown.tint === 'duo' || shown.tint === 'flat' ? (
                      <Field label={shown.tint === 'flat' ? '顏色' : '暗的地方'}>
                        <ColorField value={coloring.dark} onChange={(dark) => set({ dark })} />
                      </Field>
                    ) : null}
                    {shown.tint === 'duo' || (shown.tint === 'flat' && coloring.fill) ? (
                      <Field label={shown.tint === 'flat' ? '底色' : '亮的地方'}>
                        <ColorField
                          value={coloring.bright}
                          onChange={(bright) => set({ bright })}
                        />
                      </Field>
                    ) : null}
                    {clear ? (
                      <Field label="透明的地方填滿" layout="inline">
                        <Toggle checked={coloring.fill} onCheckedChange={(fill) => set({ fill })} />
                      </Field>
                    ) : null}
                    {plate ? (
                      <Button
                        size="sm"
                        icon={<Shuffle />}
                        onClick={() => setPick({ from: 'art', art: plate })}
                      >
                        換一種長相
                      </Button>
                    ) : null}
                  </div>
                </>
              ) : pick.from === 'pixel' || pick.from === 'y2k' ? (
                <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
                  {pick.from === 'y2k' ? (
                    <Field label="風格">
                      <Select
                        value={String(y2k)}
                        onValueChange={(v) => set({ y2k: Number(v) })}
                        options={Y2k.STYLES.map(([label], i) => ({ value: String(i), label }))}
                      />
                    </Field>
                  ) : (
                    <Field label="配色">
                      <Select
                        value={String(pixel)}
                        onValueChange={(v) => set({ pixel: Number(v) })}
                        options={PALETTES.map(([label], i) => ({ value: String(i), label }))}
                      />
                    </Field>
                  )}
                  <Field label="加白邊" layout="inline">
                    <Toggle checked={sticker} onCheckedChange={(v) => set({ sticker: v })} />
                  </Field>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="配色">
                    <Select
                      value={String(ink)}
                      onValueChange={(v) => set({ ink: Number(v) })}
                      options={INKS.map(([label], i) => ({ value: String(i), label }))}
                    />
                  </Field>
                  {pick.from === 'drawn' ? (
                    <Field label="筆觸">
                      <Select<StyleId>
                        value={style}
                        onValueChange={(v) => set({ style: v })}
                        options={STYLE_IDS.map((value) => ({ value, label: STYLES[value] }))}
                      />
                    </Field>
                  ) : null}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 sm:hidden">{name}</div>
            <Button
              variant="primary"
              loading={busy}
              onClick={() => void use()}
              data-testid="art-library-use"
            >
              {multiple ? '加進去' : '用這張'}
            </Button>
          </div>
        ) : undefined
      }
    >
      <Tabs<LibraryTab>
        aria-label="素材的種類"
        value={tab}
        onValueChange={(v) => {
          setTab(v);
          setPick(null);
        }}
        items={[
          { value: 'item', label: '去背物品', content: photos('item') },
          { value: 'photo', label: '照片與景', content: photos('photo') },
          { value: 'print', label: '古典版畫', content: photos('print') },
          {
            value: 'cut',
            label: '剪紙',
            content: (
              <ThumbToggles
                aria-label="剪紙"
                values={pick?.from === 'cut' ? [pick.id] : []}
                onToggle={(id) => setPick({ from: 'cut', id })}
                draw={drawCut}
                dim={false}
                options={CUTS}
              />
            ),
          },
          {
            value: 'motif',
            label: '小圖案',
            content: (
              <ThumbToggles
                aria-label="小圖案"
                values={pick?.from === 'motif' ? [pick.id] : []}
                onToggle={(id) => setPick({ from: 'motif', id })}
                draw={drawMotif}
                dim={false}
                options={CHARMS}
              />
            ),
          },
          {
            value: 'drawn',
            label: '手繪',
            content: (
              <div className="flex min-w-0 flex-col gap-3">
                <Field label="種類">
                  <Select
                    value={group}
                    onValueChange={setGroup}
                    options={PIECE_SETS.map((value) => ({
                      value,
                      label: `${setName(value)}（${piecesOf(value).length}）`,
                    }))}
                  />
                </Field>
                <ThumbToggles
                  aria-label="手繪圖案"
                  values={pick?.from === 'drawn' ? [pick.id] : []}
                  onToggle={(id) => setPick({ from: 'drawn', id })}
                  draw={drawHand}
                  dim={false}
                  options={piecesOf(group).map((value) => ({ value, label: pieceName(value) }))}
                />
              </div>
            ),
          },
          {
            value: 'pixel',
            label: '像素圖示',
            content: (
              <div className="flex min-w-0 flex-col gap-3">
                <Field label="種類">
                  <Select
                    value={icons}
                    onValueChange={setIcons}
                    options={ICON_SETS.map((s) => ({
                      value: s.id,
                      label: `${s.label}（${s.ids.length}）`,
                    }))}
                  />
                </Field>
                <ThumbToggles
                  aria-label="像素圖示"
                  values={pick?.from === 'pixel' ? [pick.id] : []}
                  onToggle={(id) => setPick({ from: 'pixel', id })}
                  draw={drawPixel}
                  dim={false}
                  options={(ICON_SETS.find((s) => s.id === icons)?.ids ?? []).map((value) => ({
                    value,
                    label: iconName(value),
                  }))}
                />
              </div>
            ),
          },
          {
            value: 'y2k',
            label: 'Y2K',
            content: (
              <div className="flex min-w-0 flex-col gap-3">
                <Field label="種類">
                  <Select<Y2k.SetId>
                    value={y2kSet}
                    onValueChange={setY2kSet}
                    options={Y2k.SET_IDS.map((value) => ({
                      value,
                      label: `${Y2k.setName(value)}（${Y2k.piecesOf(value).length}）`,
                    }))}
                  />
                </Field>
                <ThumbToggles
                  aria-label="Y2K 圖案"
                  values={pick?.from === 'y2k' ? [pick.id] : []}
                  onToggle={(id) => setPick({ from: 'y2k', id })}
                  draw={drawY2k}
                  dim={false}
                  options={Y2k.piecesOf(y2kSet).map((value) => ({
                    value,
                    label: Y2k.pieceName(value),
                  }))}
                />
              </div>
            ),
          },
        ]}
      />
    </Dialog>
  );
}
const THUMB = 96;
function thumb(ctx: CanvasRenderingContext2D, pick: ShapePick, ink: number): void {
  drawPicture(
    ctx,
    {
      width: THUMB,
      height: THUMB,
      background: '#cbc8d2',
      items: [
        {
          type: 'group',
          x: THUMB / 2,
          y: THUMB / 2,
          scale: 0.74,
          items: drawnShapes(pick, ink),
        },
      ],
    },
    1,
  );
}
