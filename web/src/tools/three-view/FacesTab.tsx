/** 「圖案」分頁：選一面 → 放文字、符號、圖片或手繪，調大小與加粗。 */
import { Grid2x2, ImageMinus, ImagePlus, Pencil, Shapes, Type } from 'lucide-react';
import { RadioGroup } from 'radix-ui';
import { type ReactNode, useEffect, useState } from 'react';
import { addImageFile, ImageLoadError } from '@/core/assets';
import {
  Button,
  cn,
  Field,
  FileDrop,
  FontPicker,
  IconButton,
  LIFT_ON_HOVER,
  Section,
  Segmented,
  Slider,
  Toggle,
} from '@/ui';
import { DrawPad } from './DrawPad';
import { resizeDrawing, writeBits } from './drawing';
import { WordsField } from './fields';
import { GLYPHS } from './glyphs';
import { MaskThumb } from './MaskThumb';
import { type FaceSource, LIMIT, type SourceKind, usedFaces } from './model';
import { faceMask, IMAGE_ACCEPT, IMAGE_MAX_SIDE, images, suggestFor } from './raster';
import { notify } from './session';
import { patchView, step, tweak, useDoc, useView } from './store';
import { S } from './strings';
import { FACE_IDS, type FaceId } from './views';

const T = S.faces;

/** 這一面目前的剪影（畫小圖用） */
export function useFaceMask(face: FaceId): Uint8Array | null {
  const f = useDoc((s) => s.data.faces[face]);
  const n = useDoc((s) => s.data.size);
  const [mask, setMask] = useState<Uint8Array | null>(null);
  useEffect(() => {
    let alive = true;
    void faceMask(f, n).then((r) => alive && setMask(r.mask));
    return () => {
      alive = false;
    };
  }, [f, n]);
  return mask;
}

function FaceCard({ face }: { face: FaceId }) {
  const mask = useFaceMask(face);
  const on = useDoc((s) => s.data.faces[face].on);
  return (
    <RadioGroup.Item
      value={face}
      className={cn(
        'focus-visible:focus-ring flex min-w-0 flex-col gap-1.5 rounded-md border border-border bg-surface-2 p-2 text-left text-fg text-sm',
        'data-[state=checked]:border-accent data-[state=checked]:font-bold data-[state=checked]:text-accent data-[state=checked]:ring-1 data-[state=checked]:ring-accent',
        LIFT_ON_HOVER,
      )}
    >
      <span className="block w-full overflow-hidden rounded-sm bg-surface p-1.5">
        <MaskThumb mask={on ? mask : null} />
      </span>
      <span className="truncate">
        {S.face[face]}
        {on ? null : <span className="font-normal text-muted">（{T.off}）</span>}
      </span>
    </RadioGroup.Item>
  );
}

function FacePicker() {
  const face = useView((s) => s.data.face);
  return (
    <RadioGroup.Root
      aria-label={T.pick}
      value={face}
      onValueChange={(v) => patchView({ face: v as FaceId })}
      className="grid grid-cols-3 gap-2"
    >
      {FACE_IDS.map((f) => (
        <FaceCard key={f} face={f} />
      ))}
    </RadioGroup.Root>
  );
}

const KIND_ICONS: Record<SourceKind, ReactNode> = {
  text: <Type />,
  glyph: <Shapes />,
  image: <ImagePlus />,
  draw: <Pencil />,
};

/** 放進一張圖：存進資產庫、換成圖片、建議怎麼切（同一步復原） */
export async function putImage(face: FaceId, file: File): Promise<void> {
  try {
    const { ref, persisted } = await addImageFile(images, file, { maxSide: IMAGE_MAX_SIDE });
    const cut = await suggestFor(ref.id);
    step((d) => {
      const f = d.faces[face];
      f.on = true;
      f.kind = 'image';
      f.image = ref.id;
      f.imageName = [...file.name].slice(0, 120).join('');
      if (cut) f.cut = cut;
    });
    if (!persisted) notify({ title: S.project.notSaved, tone: 'warning' });
  } catch (e) {
    if (!(e instanceof ImageLoadError)) throw e;
    notify({ title: T.imageBad(file.name || T.imageUnnamed), tone: 'danger' });
  }
}

export const rejectImage = ([file]: File[]): void => {
  if (file) notify({ title: T.imageBad(file.name || T.imageUnnamed), tone: 'danger' });
};

function TextSource({ face, f }: { face: FaceId; f: FaceSource }) {
  return (
    <>
      <Field label={T.text} hint={T.textHint}>
        <WordsField
          value={f.text}
          max={LIMIT.text}
          testId="face-text"
          onChange={(d, v) => {
            d.faces[face].text = v;
          }}
        />
      </Field>
      <Field label={T.layout}>
        <Segmented
          value={f.stacked ? 'column' : 'row'}
          onValueChange={(v) =>
            step((d) => {
              d.faces[face].stacked = v === 'column';
            })
          }
          options={[
            { value: 'row', label: T.layouts.row },
            { value: 'column', label: T.layouts.column },
          ]}
        />
      </Field>
      <Field label={T.font}>
        <FontPicker
          value={f.font}
          previewText={f.text || undefined}
          onChange={(v) =>
            step((d) => {
              d.faces[face].font = v;
            })
          }
        />
      </Field>
    </>
  );
}

function GlyphSource({ face, f }: { face: FaceId; f: FaceSource }) {
  return (
    <Field label={T.glyph}>
      <fieldset
        aria-label={T.glyph}
        className="m-0 grid min-w-0 grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5 border-0 p-0"
      >
        {GLYPHS.map((g) => (
          <button
            key={g.id}
            type="button"
            title={g.name}
            aria-label={g.name}
            aria-pressed={f.glyph === g.id}
            onClick={() =>
              step((d) => {
                d.faces[face].glyph = g.id;
              })
            }
            className={cn(
              'focus-visible:focus-ring aspect-square rounded-md border p-2 hover:border-accent',
              f.glyph === g.id
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-border bg-surface-2 text-fg',
            )}
          >
            <svg viewBox="0 0 100 100" aria-hidden className="block size-full fill-current">
              <path d={g.d} fillRule="evenodd" />
            </svg>
          </button>
        ))}
      </fieldset>
    </Field>
  );
}

function ImageSource({ face, f }: { face: FaceId; f: FaceSource }) {
  const cut = f.cut;
  const change =
    (part: Partial<FaceSource['cut']>) => (d: { faces: Record<FaceId, FaceSource> }) => {
      Object.assign(d.faces[face].cut, part);
    };
  return (
    <>
      <Field label={T.image}>
        <div className="flex min-w-0 flex-col gap-2">
          {f.image ? (
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate" data-testid="image-name">
                {f.imageName || T.imageUnnamed}
              </span>
              <IconButton
                size="sm"
                variant="ghost"
                label={T.imageRemove}
                icon={<ImageMinus />}
                onClick={() =>
                  step((d) => {
                    d.faces[face].image = '';
                    d.faces[face].imageName = '';
                  })
                }
              />
            </div>
          ) : null}
          <FileDrop
            compact
            accept={IMAGE_ACCEPT}
            label={T.imageDrop}
            hint={T.imageHint}
            buttonLabel={f.image ? T.imageSwap : T.imagePick}
            aria-label={T.image}
            onFiles={([file]) => (file ? putImage(face, file) : undefined)}
            onReject={rejectImage}
          />
        </div>
      </Field>
      {f.image ? (
        <>
          <Field label={T.channel}>
            <Segmented
              value={cut.channel}
              onValueChange={(channel) => step(change({ channel }))}
              options={[
                { value: 'alpha', label: T.channels.alpha },
                { value: 'tone', label: T.channels.tone },
              ]}
            />
          </Field>
          <Field label={T.level} hint={T.levelHint[cut.channel]}>
            <Slider
              value={cut.level}
              min={1}
              max={255}
              onChange={(level) => tweak(change({ level }))}
            />
          </Field>
          <Field label={T.invert} layout="inline">
            <Toggle checked={cut.invert} onCheckedChange={(invert) => step(change({ invert }))} />
          </Field>
        </>
      ) : null}
    </>
  );
}

function DrawSource({ face, f }: { face: FaceId; f: FaceSource }) {
  /* 換成手繪之前是哪一種：可以把它的剪影帶進格子 */
  const [from, setFrom] = useState<Exclude<SourceKind, 'draw'>>('text');
  const kinds = (['text', 'glyph', 'image'] as const).filter((k) => k !== 'image' || f.image);
  return (
    <Field label={T.kinds.draw}>
      <div className="flex min-w-0 flex-col gap-3">
        <DrawPad
          value={f.drawing}
          onChange={(drawing) =>
            step((d) => {
              d.faces[face].drawing = drawing;
            })
          }
        />
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            size="sm"
            aria-label={T.draw.take}
            value={kinds.includes(from) ? from : 'text'}
            onValueChange={setFrom}
            options={kinds.map((k) => ({ value: k, label: T.kinds[k] }))}
          />
          <Button
            size="sm"
            icon={<Grid2x2 />}
            title={T.draw.takeFrom(T.kinds[from])}
            onClick={async () => {
              const { size } = f.drawing;
              const { mask, empty } = await faceMask({ ...f, kind: from }, size);
              if (!mask) {
                notify({ title: S.trouble.empty[empty ?? 'blank'], tone: 'warning' });
                return;
              }
              step((d) => {
                d.faces[face].drawing = resizeDrawing(writeBits(mask, size), size);
              });
            }}
          >
            {T.draw.take}
          </Button>
        </div>
      </div>
    </Field>
  );
}

export function FacesTab() {
  const face = useView((s) => s.data.face);
  const f = useDoc((s) => s.data.faces[face]);
  const count = useDoc((s) => usedFaces(s.data).length);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <FacePicker />
      <Section title={S.face[face]} fixed key={face}>
        <Field label={T.use} hint={T.useHint} layout="inline">
          <Toggle
            checked={f.on}
            disabled={f.on && count <= 2}
            onCheckedChange={(on) =>
              step((d) => {
                d.faces[face].on = on;
              })
            }
          />
        </Field>
        {f.on ? (
          <>
            <Field label={T.kind}>
              <Segmented
                fullWidth
                value={f.kind}
                onValueChange={(kind) =>
                  step((d) => {
                    d.faces[face].kind = kind;
                  })
                }
                options={(['text', 'glyph', 'image', 'draw'] as const).map((k) => ({
                  value: k,
                  label: T.kinds[k],
                  icon: KIND_ICONS[k],
                }))}
              />
            </Field>
            {f.kind === 'text' ? <TextSource face={face} f={f} /> : null}
            {f.kind === 'glyph' ? <GlyphSource face={face} f={f} /> : null}
            {f.kind === 'image' ? <ImageSource face={face} f={f} /> : null}
            {f.kind === 'draw' ? <DrawSource face={face} f={f} /> : null}
            {f.kind === 'draw' ? null : (
              <>
                <Field label={T.fit} hint={T.fitHint}>
                  <Segmented
                    value={f.fit}
                    onValueChange={(fit) =>
                      step((d) => {
                        d.faces[face].fit = fit;
                      })
                    }
                    options={[
                      { value: 'fill', label: T.fits.fill },
                      { value: 'contain', label: T.fits.contain },
                    ]}
                  />
                </Field>
                <Field label={T.bold}>
                  <Slider
                    value={f.bold}
                    min={LIMIT.bold[0]}
                    max={LIMIT.bold[1]}
                    step={0.5}
                    unit="%"
                    onChange={(v) =>
                      tweak((d) => {
                        d.faces[face].bold = v;
                      })
                    }
                  />
                </Field>
              </>
            )}
          </>
        ) : null}
      </Section>
    </div>
  );
}
