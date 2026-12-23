/**
 * 「按鈕圖」分頁（規格 F20～F31）：範本、文字、圖示、背景與邊框、底圖、大小；套用到全部的表。
 */
import { ImageOff, Paintbrush } from 'lucide-react';
import { useMemo } from 'react';
import { addImageFile } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import {
  Button,
  ColorField,
  Field,
  FieldRow,
  FontPicker,
  GestureScope,
  IconButton,
  ImageDrop,
  Notice,
  Section,
  Segmented,
  Show,
  Slider,
  TemplateGallery,
  TextInput,
  Toggle,
  useConfirm,
  useToast,
} from '@/ui';
import { GradientField } from '@/ui/GradientField';
import { applyStylePreset, applyStyleToAll, patchStyle, updateTable } from './actions';
import { ButtonCanvas } from './ButtonCanvas';
import { ICON_IDS, ICONS, type IconId } from './icons';
import { BASE_IMAGE_MAX_SIDE, envFor, useBaseImages, useFontTick } from './images';
import { oneLine } from './lines';
import { type ButtonStyle, LIMITS, RANGES, type RollTable } from './model';
import { applyPreset, STYLE_PRESETS, type StylePreset } from './presets';
import { buttonPixelSize, drawButton } from './render';
import { assets, gesture, useCurrentTable, useDoc } from './store';
import { S } from './strings';

type NumKey = {
  [K in keyof ButtonStyle]: ButtonStyle[K] extends number ? K : never;
}[keyof ButtonStyle];

function StyleSlider({
  t,
  k,
  range,
  unit = 'px',
  step = 1,
  precision,
  scale = 1,
}: {
  t: RollTable;
  k: NumKey;
  range: readonly [number, number];
  unit?: string;
  step?: number;
  precision?: number;
  /** 顯示值＝存的值 × scale（不透明度用 %） */
  scale?: number;
}) {
  return (
    <Slider
      value={Math.round(t.style[k] * scale * 100) / 100}
      min={range[0] * scale}
      max={range[1] * scale}
      step={step}
      unit={unit}
      precision={precision}
      onChange={gesture.live((v: number) => patchStyle(t.id, { [k]: v / scale }))}
      onCommit={gesture.commit}
    />
  );
}

/** 顏色：從按下到放開（拖調色盤）算一步 */
function StyleColor({ t, k, label }: { t: RollTable; k: keyof ButtonStyle; label: string }) {
  return (
    <GestureScope gesture={gesture}>
      <ColorField
        aria-label={label}
        value={String(t.style[k])}
        onChange={(hex) => patchStyle(t.id, { [k]: hex.slice(0, 7) })}
      />
    </GestureScope>
  );
}

function PresetSection({
  t,
  bitmaps,
}: {
  t: RollTable;
  bitmaps: ReadonlyMap<string, ImageBitmap>;
}) {
  const templates = useMemo(
    () =>
      STYLE_PRESETS.map((p) => ({
        id: p.id,
        name: S.presetNames[p.id]?.name ?? p.id,
        description: S.presetNames[p.id]?.description,
        data: p,
        thumbnail: (
          <ButtonCanvas
            table={{ ...t, style: { ...applyPreset(t.style, p), w: 8, h: 3 } }}
            cellPx={16}
            bitmaps={bitmaps}
            className="mx-auto h-auto w-full max-w-36"
          />
        ),
      })),
    [t, bitmaps],
  );
  return (
    <Section
      title={S.style.presets}
      description={S.style.presetsHint}
      persistKey="table-buttons:presets"
    >
      <TemplateGallery<StylePreset>
        aria-label={S.style.presets}
        templates={templates}
        filter={false}
        size="sm"
        confirm={false}
        onApply={(tp) => applyStylePreset(t.id, tp.data)}
      />
    </Section>
  );
}

function TextSection({ t }: { t: RollTable }) {
  const tick = useFontTick((s) => s.tick);
  /* 放不下時的提示：用每格 24 px 量一次 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型載好了要重量
  const info = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const { width, height } = buttonPixelSize(t.style, 24);
    const c = document.createElement('canvas');
    c.width = Math.max(1, width);
    c.height = Math.max(1, height);
    const ctx = c.getContext('2d');
    return ctx ? drawButton(ctx, t, 24, envFor(t, new Map())) : null;
  }, [t, tick]);
  const textEdit = (key: 'label' | 'sub') => (e: React.ChangeEvent<HTMLInputElement>) =>
    updateTable(t.id, (x) => {
      x[key] = oneLine(e.target.value);
    });
  return (
    <Section title={S.style.textSection} persistKey="table-buttons:text">
      <div className="flex flex-col gap-3">
        <Field label={S.style.label}>
          <TextInput
            value={t.label}
            maxLength={LIMITS.label}
            placeholder={t.name.trim() || S.style.labelPlaceholder}
            onFocus={gesture.begin}
            onBlur={gesture.commit}
            onChange={textEdit('label')}
          />
        </Field>
        <Field label={S.style.sub}>
          <TextInput
            value={t.sub}
            maxLength={LIMITS.sub}
            placeholder={S.style.subPlaceholder}
            onFocus={gesture.begin}
            onBlur={gesture.commit}
            onChange={textEdit('sub')}
          />
        </Field>
        <Field label={S.style.showDice} layout="inline">
          <Toggle
            checked={t.showDice}
            onCheckedChange={(v) =>
              updateTable(t.id, (x) => {
                x.showDice = v;
              })
            }
          />
        </Field>
        <Field label={S.style.font}>
          <FontPicker
            value={t.style.font}
            mode="canvas"
            previewText={S.style.fontPreview}
            onChange={(v: FontValue) => patchStyle(t.id, { font: { ...v } })}
          />
        </Field>
        <Field
          label={S.style.fontSize}
          hint={
            info?.tooSmall
              ? undefined
              : info?.shrunk
                ? S.style.fontShrunk(info.fontSize)
                : undefined
          }
          error={info?.tooSmall ? S.style.tooSmall : undefined}
        >
          <StyleSlider t={t} k="fontSize" range={RANGES.fontSize} />
        </Field>
        <Field label={S.style.subScale}>
          <StyleSlider t={t} k="subScale" range={RANGES.subScale} unit="%" />
        </Field>
        <Field label={S.style.textColor}>
          <StyleColor t={t} k="textColor" label={S.style.textColor} />
        </Field>
        <Field label={S.style.outline}>
          <StyleSlider t={t} k="outline" range={RANGES.outline} />
        </Field>
        <Show when={t.style.outline > 0}>
          <Field label={S.style.outlineColor}>
            <StyleColor t={t} k="outlineColor" label={S.style.outlineColor} />
          </Field>
        </Show>
      </div>
    </Section>
  );
}

function IconSection({ t }: { t: RollTable }) {
  const pick = (id: IconId) =>
    updateTable(t.id, (x) => {
      x.icon = id;
    });
  return (
    <Section title={S.style.iconSection} persistKey="table-buttons:icon">
      <div className="flex flex-col gap-3">
        <fieldset className="m-0 grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1 border-0 p-0">
          <legend className="sr-only">{S.style.iconAria}</legend>
          {ICON_IDS.map((id) => {
            const Icon = id === 'none' ? ImageOff : ICONS[id];
            const on = t.icon === id;
            return (
              <IconButton
                key={id}
                pressed={on}
                size="sm"
                variant="ghost"
                label={S.icons[id]}
                icon={<Icon />}
                onClick={() => pick(id)}
              />
            );
          })}
        </fieldset>
        <Show when={t.icon !== 'none'}>
          <Field label={S.style.iconPos}>
            <Segmented
              value={t.style.iconPos}
              onValueChange={(v) => patchStyle(t.id, { iconPos: v })}
              options={[
                { value: 'left', label: S.style.iconLeft },
                { value: 'top', label: S.style.iconTop },
              ]}
            />
          </Field>
          <Field label={S.style.iconSize}>
            <StyleSlider t={t} k="iconSize" range={RANGES.iconSize} />
          </Field>
          <Field label={S.style.iconFollow} layout="inline">
            <Toggle
              checked={t.style.iconFollow}
              onCheckedChange={(v) => patchStyle(t.id, { iconFollow: v })}
            />
          </Field>
          <Show when={!t.style.iconFollow}>
            <Field label={S.style.iconColor}>
              <StyleColor t={t} k="iconColor" label={S.style.iconColor} />
            </Field>
          </Show>
        </Show>
      </div>
    </Section>
  );
}

function BackgroundSection({ t }: { t: RollTable }) {
  return (
    <Section title={S.style.bgSection} persistKey="table-buttons:bg">
      <div className="flex flex-col gap-3">
        <Field label={S.style.bg}>
          <Segmented
            value={t.style.bg}
            onValueChange={(v) => patchStyle(t.id, { bg: v })}
            options={[
              { value: 'solid', label: S.style.bgSolid },
              { value: 'gradient', label: S.style.bgGradient },
              { value: 'none', label: S.style.bgNone },
            ]}
          />
        </Field>
        <Show when={t.style.bg === 'solid'}>
          <Field label={S.style.bgColor}>
            <StyleColor t={t} k="bgColor" label={S.style.bgColor} />
          </Field>
        </Show>
        <Show when={t.style.bg === 'gradient'}>
          <Field label={S.style.gradient}>
            <GestureScope gesture={gesture}>
              <GradientField
                aria-label={S.style.gradient}
                value={t.style.gradient}
                onChange={(g) => patchStyle(t.id, { gradient: g })}
              />
            </GestureScope>
          </Field>
        </Show>
        <Field label={S.style.border}>
          <StyleSlider t={t} k="border" range={RANGES.border} />
        </Field>
        <Show when={t.style.border > 0}>
          <Field label={S.style.borderColor}>
            <StyleColor t={t} k="borderColor" label={S.style.borderColor} />
          </Field>
          <Field label={S.style.borderStyle}>
            <Segmented
              value={t.style.borderStyle}
              onValueChange={(v) => patchStyle(t.id, { borderStyle: v })}
              options={[
                { value: 'solid', label: S.style.borderSolid },
                { value: 'double', label: S.style.borderDouble },
                { value: 'dashed', label: S.style.borderDashed },
              ]}
            />
          </Field>
        </Show>
        <Field label={S.style.radius}>
          <StyleSlider t={t} k="radius" range={RANGES.radius} />
        </Field>
        <Field label={S.style.padding}>
          <StyleSlider t={t} k="padding" range={RANGES.padding} />
        </Field>
      </div>
    </Section>
  );
}

function ImageSection({ t, missing }: { t: RollTable; missing: boolean }) {
  const toast = useToast();
  const img = t.style.image;
  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const added = await addImageFile(assets, file, { maxSide: BASE_IMAGE_MAX_SIDE });
      patchStyle(t.id, { image: { ...added.ref } });
      if (!added.persisted) toast({ title: S.style.imageNotSaved, tone: 'warning' });
    } catch {
      toast({ title: S.style.imageFailed(file.name), tone: 'danger' });
    }
  };
  return (
    <Section title={S.style.imageSection} persistKey="table-buttons:image">
      <div className="flex flex-col gap-3">
        <ImageDrop
          library="item"
          onFiles={onFiles}
          accept="image/png,image/jpeg,image/webp,image/gif"
          label={S.style.imageDrop}
          hint={S.style.imageHint}
          compact
          paste="focus"
        />
        {img && (
          <>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate" title={img.name}>
                {img.name || '—'}（{img.width} × {img.height}）
              </span>
              <Button size="sm" variant="ghost" onClick={() => patchStyle(t.id, { image: null })}>
                {S.style.imageRemove}
              </Button>
            </div>
            {missing && <Notice tone="warning">{S.style.imageMissing}</Notice>}
            <Field label={S.style.imageFit}>
              <Segmented
                value={t.style.imageFit}
                onValueChange={(v) => patchStyle(t.id, { imageFit: v })}
                options={[
                  { value: 'cover', label: S.style.imageCover },
                  { value: 'contain', label: S.style.imageContain },
                ]}
              />
            </Field>
            <Field label={S.style.imageOpacity}>
              <StyleSlider t={t} k="imageOpacity" range={[0, 1]} unit="%" scale={100} />
            </Field>
          </>
        )}
      </div>
    </Section>
  );
}

function SizeSection({ t }: { t: RollTable }) {
  const quality = useDoc((s) => s.data.output.quality);
  const px = buttonPixelSize(t.style, quality);
  return (
    <Section
      title={S.style.sizeSection}
      description={S.style.sizeHint(px.width, px.height, quality)}
      persistKey="table-buttons:size"
    >
      <FieldRow columns={2}>
        <Field label={S.style.width}>
          <StyleSlider t={t} k="w" range={RANGES.w} unit={S.style.cells} />
        </Field>
        <Field label={S.style.height}>
          <StyleSlider t={t} k="h" range={RANGES.h} unit={S.style.cells} />
        </Field>
      </FieldRow>
    </Section>
  );
}

export function StyleTab() {
  const t = useCurrentTable();
  const tables = useDoc((s) => s.data.tables);
  const list = useMemo(() => (t ? [t] : []), [t]);
  const { bitmaps, missing } = useBaseImages(list);
  const confirm = useConfirm();
  const toast = useToast();
  if (!t) return <p className="p-2 text-sm text-muted">{S.list.empty}</p>;
  const onApplyAll = async () => {
    if (!(await confirm(S.style.applyAllConfirm))) return;
    toast({ title: S.style.applyAllDone(applyStyleToAll(t.id)), tone: 'success' });
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <PresetSection t={t} bitmaps={bitmaps} />
      <SizeSection t={t} />
      <TextSection t={t} />
      <IconSection t={t} />
      <BackgroundSection t={t} />
      <ImageSection t={t} missing={!!t.style.image && missing.includes(t.style.image.id)} />
      <Button
        variant="secondary"
        icon={<Paintbrush />}
        disabled={tables.length < 2}
        onClick={onApplyAll}
      >
        {S.style.applyAll}
      </Button>
    </div>
  );
}
