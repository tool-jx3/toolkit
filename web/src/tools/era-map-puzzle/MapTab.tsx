/**
 * 「地圖」分頁（規格 F30～F46、F55、F56、F110～F114）：內建平面圖、自己的圖（1～2 張、只換一邊、拿掉、對調、回到內建、疊色）、
 * 地點牌（大小、連動或各自移動、吸附、原位、配合圖片排列、重設）、紙的配色與對調、
 * 紙質與老化（每張紙分開：紙質、日曬、污漬、摺痕、換一種）、跨時代的記號（方向、每個地點的種類、便利貼的字）。
 */
import {
  ArrowLeftRight,
  Home,
  ImageMinus,
  ImagePlus,
  LayoutGrid,
  MapPinned,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useAssetImage } from '@/core/assets';
import { pickFiles } from '@/core/files';
import {
  Button,
  Field,
  FileDrop,
  Section,
  Segmented,
  Select,
  Slider,
  type ToastOptions,
  Toggle,
  useChoice,
  useToast,
} from '@/ui';
import {
  applyImages,
  arrangePins,
  backHome,
  clearImages,
  keySlider,
  linkPins,
  removeImage,
  reseedFinish,
  resetPins,
  separatePins,
  setFinish,
  setHomes,
  setMarkFrom,
  setMarkKind,
  setMarkText,
  setPlan,
  setSize,
  setTheme,
  setTint,
  swapImages,
  swapPaper,
} from './actions';
import { TextField } from './fields';
import { type AddResult, IMAGE_ACCEPT, loadMapImages, mapAssets } from './images';
import {
  LIMITS,
  MARK_KINDS,
  type MapImage,
  type MarkKind,
  otherSide,
  PLACE_INDEXES,
  PLAN_KINDS,
  type PlanKind,
  SHEET_FOLDS,
  SHEET_TEXTURES,
  type SheetFold,
  type SheetTexture,
  SIDES,
  SIZE_MAX,
  SIZE_MIN,
  type Side,
  sideLetter,
  THEME_COUNT,
  TINT_MAX,
} from './model';
import { FIELD_IDS, sameLayouts } from './puzzle';
import { gesture, patchView, useDoc, useView } from './store';
import { S } from './strings';
import { themePair } from './themes';

/** 滑桿上算「鍵盤調整」的鍵（同 Radix 滑桿與數字欄會改值的鍵；Enter 確定打的數字不算） */
const STEP_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

/**
 * 地點牌大小、疊色的滑桿（規格 F06）：拖曳照舊放開才記一步；鍵盤調整記下按鍵的時間，交給 keySlider 併成一步。
 * 按鍵在捕捉階段記時間、改值時用掉，冒泡回來時清掉（沒有改值的那一下，例如已經在邊上）。
 */
function UndoSlider({
  name,
  value,
  min,
  max,
  apply,
  unit = '%',
  label,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  apply: (v: number) => void;
  unit?: string;
  label?: string;
}) {
  const keyAt = useRef<number | null>(null);
  const live = gesture.live(apply);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 只記下滑桿與數字欄上按鍵的時間（鍵盤操作在裡面的控制項）
    <div
      className="min-w-0"
      onKeyDownCapture={(e) => {
        keyAt.current = STEP_KEYS.has(e.key) ? e.timeStamp : null;
      }}
      onKeyDown={() => {
        keyAt.current = null;
      }}
      onPointerDownCapture={() => {
        keyAt.current = null;
        useDoc.endRepeat();
      }}
    >
      <Slider
        value={value}
        min={min}
        max={max}
        unit={unit}
        aria-label={label}
        onChange={(v) => {
          const at = keyAt.current;
          keyAt.current = null;
          if (at === null) live(v);
          else keySlider(name, apply, v, at);
        }}
        onCommit={gesture.commit}
      />
    </div>
  );
}

/** 讀圖的結果整理成一則通知 */
export function imagesNotice(r: AddResult, target: 'both' | Side): ToastOptions {
  const n = r.images.filter(Boolean).length;
  const notes = [
    r.failed.length ? S.images.failedNames(r.failed) : null,
    r.tooMany ? S.images.tooMany(r.tooMany, target === 'both' ? 2 : 1) : null,
    r.notPersisted ? S.images.notSaved : null,
  ].filter(Boolean) as string[];
  if (!n) return { title: S.images.failed, description: notes.join('\n'), tone: 'danger' };
  const title =
    target === 'both'
      ? S.images.added(r.images[0] && r.images[1] && r.images[0] !== r.images[1] ? 2 : 1)
      : S.images.addedSide(sideLetter(target));
  return {
    title,
    description: notes.join('\n') || undefined,
    tone: notes.length ? 'warning' : 'success',
  };
}

/** 讀圖並放上（選檔、拖放、拖進視窗都走這裡） */
export function addImages(files: readonly File[], target: 'both' | Side) {
  return loadMapImages(files, target, (r) => {
    applyImages(r.images);
    return r;
  });
}

function ImageRow({
  side,
  image,
  shared,
}: {
  side: Side;
  image: MapImage | null;
  shared: boolean;
}) {
  const toast = useToast();
  const preview = useAssetImage(mapAssets, image?.id);
  const pick = async () => {
    const files = await pickFiles({ accept: IMAGE_ACCEPT });
    if (!files.length) return;
    const r = await addImages(files, side);
    toast(imagesNotice(r, side));
  };
  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-2"
      data-testid={`image-${sideLetter(side)}`}
    >
      <span className="w-5 shrink-0 text-center text-sm font-semibold text-accent">
        {sideLetter(side)}
      </span>
      <span className="checker flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border">
        {preview.bitmap && image ? (
          <canvas
            aria-hidden
            className="max-h-full max-w-full"
            width={Math.max(
              1,
              Math.round((40 * image.width) / Math.max(image.width, image.height)),
            )}
            height={Math.max(
              1,
              Math.round((40 * image.height) / Math.max(image.width, image.height)),
            )}
            ref={(c) => {
              const bmp = preview.bitmap;
              if (!c || !bmp) return;
              c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height);
            }}
          />
        ) : (
          <MapPinned aria-hidden className="size-5 text-muted" />
        )}
      </span>
      <span className="min-w-0 flex-1 truncate text-xs text-muted" title={image?.name}>
        {image ? `${image.name || '—'}${shared ? `（${S.map.shared}）` : ''}` : S.map.none}
      </span>
      <Button size="sm" icon={<ImagePlus />} onClick={() => void pick()}>
        {image ? S.map.replace(sideLetter(side)) : S.map.add(sideLetter(side))}
      </Button>
      {image ? (
        <Button size="sm" variant="ghost" icon={<ImageMinus />} onClick={() => removeImage(side)}>
          {S.map.remove(sideLetter(side))}
        </Button>
      ) : null}
    </div>
  );
}

function ImagesSection() {
  const d = useDoc((s) => s.data);
  const toast = useToast();
  const [a, b] = d.map.images;
  const any = !!(a || b);
  return (
    <Section
      title={S.map.imageTitle}
      persistKey="era-map-puzzle:images"
      description={S.map.imageHint}
    >
      <FileDrop
        accept={IMAGE_ACCEPT}
        multiple
        paste="focus"
        compact
        icon={<ImagePlus />}
        label={S.map.imageDrop}
        buttonLabel={S.map.pick}
        onReject={() => toast({ title: S.images.rejected, tone: 'warning' })}
        onFiles={async (files) => {
          const r = await addImages(files, 'both');
          toast(imagesNotice(r, 'both'));
        }}
      />
      <div className="flex flex-col gap-2">
        {SIDES.map((s) => (
          <ImageRow key={s} side={s} image={d.map.images[s]} shared={!!a && !!b && a.id === b.id} />
        ))}
      </div>
      {any ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<ArrowLeftRight />} onClick={swapImages}>
              {S.map.swapImages}
            </Button>
            <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={clearImages}>
              {S.map.clearImages}
            </Button>
          </div>
          <Field label={S.map.tint} hint={S.map.tintHint}>
            <UndoSlider name="tint" value={d.map.tint} min={0} max={TINT_MAX} apply={setTint} />
          </Field>
        </>
      ) : null}
    </Section>
  );
}

function PinsSection() {
  const d = useDoc((s) => s.data);
  const snap = useView((s) => s.data.snap);
  const selected = useView((s) => s.data.selected);
  const selSide = useView((s) => s.data.selSide);
  const toast = useToast();
  const ask = useChoice();
  const linked = !d.pins.b;
  const askRelink = async () => {
    if (sameLayouts(useDoc.getState().data)) {
      linkPins(0);
      return;
    }
    const side = await ask<'0' | '1'>({
      title: S.map.chooseLink,
      description: S.map.chooseLinkDesc,
      choices: SIDES.map((s) => ({
        value: String(s) as '0' | '1',
        label: S.map.keepSide(sideLetter(s)),
      })),
    });
    if (side) linkPins(Number(side) as Side);
  };
  return (
    <Section title={S.map.pinsTitle} persistKey="era-map-puzzle:pins">
      <Field label={S.map.size}>
        <UndoSlider name="size" value={d.pins.size} min={SIZE_MIN} max={SIZE_MAX} apply={setSize} />
      </Field>
      <Field
        label={S.map.movement}
        hint={d.clue === 'position' ? S.map.positionLinked : S.map.movementHint}
      >
        <Segmented<'linked' | 'separate'>
          value={linked ? 'linked' : 'separate'}
          onValueChange={(v) => {
            if (v === 'separate') separatePins();
            else void askRelink();
          }}
          options={[
            { value: 'linked', label: S.map.linked },
            { value: 'separate', label: S.map.separate, disabled: d.clue === 'position' },
          ]}
          fullWidth
        />
      </Field>
      <Field label={S.map.snap} layout="inline" hint={S.map.snapHint}>
        <Toggle checked={snap} onCheckedChange={(v) => patchView({ snap: v })} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => {
            setHomes();
            toast({ title: S.toast.homesSet, tone: 'success', replace: true });
          }}
        >
          {S.map.setHomes}
        </Button>
        <Button
          size="sm"
          icon={<Home />}
          disabled={selected < 0}
          title={selected < 0 ? S.map.backHomeNone : undefined}
          onClick={() => backHome(selSide, selected)}
        >
          {S.map.backHome}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {d.map.images.some(Boolean) ? (
          <Button
            size="sm"
            icon={<LayoutGrid />}
            title={S.map.arrangeHint}
            onClick={() => {
              arrangePins();
              toast({ title: S.toast.arranged, tone: 'success', replace: true });
            }}
          >
            {S.map.arrange}
          </Button>
        ) : null}
        <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={resetPins}>
          {S.map.resetPins}
        </Button>
      </div>
    </Section>
  );
}

function Swatch({ theme }: { theme: number }) {
  const [a, b] = themePair(theme);
  return (
    <span aria-hidden className="inline-flex overflow-hidden rounded-sm border border-border">
      <span className="block size-3.5" style={{ background: a.bg }} />
      <span className="block size-3.5" style={{ background: a.accent }} />
      <span className="block size-3.5" style={{ background: b.bg }} />
      <span className="block size-3.5" style={{ background: b.accent }} />
    </span>
  );
}

function PaperSection() {
  const d = useDoc((s) => s.data);
  return (
    <Section
      title={S.map.paperTitle}
      persistKey="era-map-puzzle:paper"
      description={S.map.paperHint}
    >
      <Segmented<string>
        aria-label={S.map.paperTitle}
        value={String(d.paper.theme)}
        onValueChange={(v) => setTheme(Number(v))}
        options={Array.from({ length: THEME_COUNT }, (_, t) => ({
          value: String(t),
          label: S.themes[t],
          icon: <Swatch theme={t} />,
        }))}
        columns={1}
      />
      <div>
        <Button
          size="sm"
          icon={<ArrowLeftRight />}
          onClick={swapPaper}
          aria-pressed={d.paper.swapped}
        >
          {S.map.swapPaper}
        </Button>
      </div>
    </Section>
  );
}

/** 紙質與老化（規格 F110～F113）：每張紙分開，上面先選要設定哪一張 */
function FinishSection() {
  const d = useDoc((s) => s.data);
  const [side, setSide] = useState<Side>(0);
  const f = d.paper.finish[side];
  const L = sideLetter(side);
  return (
    <Section
      title={S.map.finishTitle}
      persistKey="era-map-puzzle:finish"
      description={S.map.finishHint}
    >
      <Segmented<'0' | '1'>
        aria-label={S.map.finishSide}
        value={String(side) as '0' | '1'}
        onValueChange={(v) => setSide(Number(v) as Side)}
        options={SIDES.map((s) => ({
          value: String(s) as '0' | '1',
          label: S.map.finishSideOption(sideLetter(s), d.eras[s].trim()),
        }))}
        fullWidth
      />
      <Field label={S.map.texture}>
        <Select<SheetTexture>
          value={f.texture}
          onValueChange={(v) => setFinish(side, { texture: v })}
          options={SHEET_TEXTURES.map((t) => ({ value: t, label: S.textures[t] }))}
          data-testid="finish-texture"
        />
      </Field>
      <Field label={S.map.sun} hint={S.map.sunHint}>
        <UndoSlider
          key={`sun-${side}`}
          name={`sun-${side}`}
          value={f.sun}
          min={0}
          max={100}
          unit=""
          label={`${S.map.sun}（${L}）`}
          apply={(v) => setFinish(side, { sun: v })}
        />
      </Field>
      <Field label={S.map.stain} hint={S.map.stainHint}>
        <UndoSlider
          key={`stain-${side}`}
          name={`stain-${side}`}
          value={f.stain}
          min={0}
          max={100}
          unit=""
          label={`${S.map.stain}（${L}）`}
          apply={(v) => setFinish(side, { stain: v })}
        />
      </Field>
      <Field label={S.map.fold}>
        <Segmented<SheetFold>
          value={f.fold}
          onValueChange={(v) => setFinish(side, { fold: v })}
          options={SHEET_FOLDS.map((k) => ({ value: k, label: S.folds[k] }))}
          fullWidth
        />
      </Field>
      <div>
        <Button
          size="sm"
          icon={<Shuffle />}
          onClick={() => reseedFinish(side)}
          title={S.map.reseedHint}
          data-testid="finish-reseed"
        >
          {S.map.reseed}
        </Button>
      </div>
    </Section>
  );
}

/** 跨時代的記號（規格 F114）：方向、每個地點一種、便利貼的字 */
function MarksSection() {
  const d = useDoc((s) => s.data);
  const from = d.marks.from;
  return (
    <Section
      title={S.map.marksTitle}
      persistKey="era-map-puzzle:marks"
      description={S.map.marksHint}
    >
      <Field label={S.map.marksFrom}>
        <Segmented<'0' | '1'>
          value={String(from) as '0' | '1'}
          onValueChange={(v) => setMarkFrom(Number(v) as Side)}
          options={([1, 0] as Side[]).map((s) => ({
            value: String(s) as '0' | '1',
            label: S.map.marksFromOption(sideLetter(s), sideLetter(otherSide(s))),
          }))}
          columns={1}
        />
      </Field>
      <div className="flex flex-col gap-2">
        {PLACE_INDEXES.map((i) => {
          const m = d.marks.list[i];
          return (
            <div key={i} className="flex min-w-0 flex-col gap-1.5" data-testid={`mark-${i}`}>
              <Field
                label={S.map.markRow(i + 1, d.rooms[0][i].trim(), d.rooms[1][i].trim())}
                id={FIELD_IDS.markKind(i)}
              >
                <Select<MarkKind>
                  size="sm"
                  value={m.kind}
                  onValueChange={(v) => setMarkKind(i, v)}
                  options={MARK_KINDS.map((k) => ({
                    value: k,
                    label: S.marks.names[k],
                    description: S.marks.desc[k],
                  }))}
                  aria-label={S.map.markKind(i + 1)}
                />
              </Field>
              {m.kind === 'note' ? (
                <Field label={S.map.noteText} hint={S.map.noteTextHint}>
                  <TextField
                    id={FIELD_IDS.markText(i)}
                    value={m.text}
                    max={LIMITS.note}
                    onChange={(v) => setMarkText(i, v.replace(/[\r\n\t]+/g, ' '))}
                    aria-label={S.map.noteAria(i + 1)}
                  />
                </Field>
              ) : null}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

export function MapTab() {
  const d = useDoc((s) => s.data);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section
        title={S.map.planTitle}
        persistKey="era-map-puzzle:plan"
        description={S.map.planHint}
      >
        <Segmented<PlanKind>
          aria-label={S.map.planTitle}
          value={d.map.plan}
          onValueChange={setPlan}
          options={PLAN_KINDS.map((k) => ({ value: k, label: S.plans[k] }))}
          fullWidth
        />
        <p className="m-0 text-xs text-muted">{S.planDesc[d.map.plan]}</p>
      </Section>
      <ImagesSection />
      <PinsSection />
      <PaperSection />
      <FinishSection />
      <MarksSection />
    </div>
  );
}
