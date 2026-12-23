/** 「風格」分頁：樣子（十種）、主色、字型、動態、自己的背景圖、鏡頭框裡放頭像 */
import { RotateCcw, Trash2 } from 'lucide-react';
import { RadioGroup } from 'radix-ui';
import { useMemo } from 'react';
import {
  Button,
  ColorField,
  cn,
  Field,
  FontPicker,
  GestureScope,
  ImageDrop,
  LIFT_ON_HOVER,
  Section,
  Show,
  Slider,
  Toggle,
} from '@/ui';
import { useImageResult } from './fields';
import { IMAGE_ACCEPT, storeImage, useImageUrls } from './images';
import { type Pack, PHOTO_MAX_SIDE, specOf } from './model';
import { SceneThumb } from './SceneThumb';
import { LOOKS } from './scene/looks';
import { LOOK_IDS, type LookId } from './scene/spec';
import { edit, gesture, usePack } from './store';
import { S } from './strings';

/** 縮圖的內容固定（只看風格；不跟著打字重畫） */
function thumbSpec(d: Pack, look: LookId) {
  const spec = specOf({ ...d, look, accent: '', name: '' }, 'opening');
  return {
    ...spec,
    title: S.look.names[look],
    line: '',
    cast: [],
    links: [],
    scenario: '',
    system: '',
  };
}

function LookPicker() {
  const look = usePack((s) => s.data.look);
  const font = usePack((s) => s.data.font);
  const cards = useMemo(
    () =>
      LOOK_IDS.map((id) => ({
        id,
        spec: thumbSpec({ ...usePack.getState().data, font }, id),
      })),
    [font],
  );
  return (
    <RadioGroup.Root
      aria-label={S.look.style}
      value={look}
      onValueChange={(v) =>
        edit((d) => {
          d.look = v as LookId;
        })
      }
      className="grid grid-cols-3 gap-2"
    >
      {cards.map((c) => (
        <RadioGroup.Item
          key={c.id}
          value={c.id}
          aria-label={S.look.names[c.id]}
          className={cn(
            'flex min-w-0 flex-col gap-1 rounded-md border p-1 text-xs focus-visible:focus-ring',
            LIFT_ON_HOVER,
            look === c.id
              ? 'border-accent bg-accent-soft font-semibold text-accent'
              : 'border-border bg-surface text-fg',
          )}
        >
          <SceneThumb spec={c.spec} />
          <span className="truncate">{S.look.names[c.id]}</span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

function PhotoSection() {
  const photo = usePack((s) => s.data.photo);
  const shade = usePack((s) => s.data.shade);
  const facesInFrames = usePack((s) => s.data.facesInFrames);
  const placed = useImageResult();
  const { urlOf } = useImageUrls(photo ? [photo.id] : []);
  const url = photo ? urlOf(photo.id) : undefined;
  return (
    <Section
      title={S.look.photo}
      persistKey="stream-pack:photo"
      description={S.look.photoHint}
      defaultOpen={false}
      summary={photo?.name}
    >
      {photo && url ? (
        <img
          src={url}
          alt={photo.name}
          className="aspect-video w-full rounded-md border border-border object-cover"
        />
      ) : null}
      <ImageDrop
        library="photo"
        compact
        paste="off"
        accept={IMAGE_ACCEPT}
        label={S.look.photoDrop}
        onFiles={(files) =>
          files[0]
            ? storeImage(
                files[0],
                PHOTO_MAX_SIDE,
                placed((ref) =>
                  edit((d) => {
                    d.photo = ref;
                  }),
                ),
              )
            : undefined
        }
      />
      <Show when={!!photo}>
        <Field label={S.look.shade}>
          <Slider
            value={shade}
            min={0}
            max={90}
            step={5}
            unit="%"
            onChange={gesture.live((v: number) =>
              edit((d) => {
                d.shade = v;
              }),
            )}
            onCommit={gesture.commit}
          />
        </Field>
        <div>
          <Button
            icon={<Trash2 />}
            onClick={() =>
              edit((d) => {
                d.photo = null;
              })
            }
          >
            {S.look.photoRemove}
          </Button>
        </div>
      </Show>
      <Field label={S.look.facesInFrames} layout="inline" hint={S.look.facesHint}>
        <Toggle
          checked={facesInFrames}
          onCheckedChange={(v) =>
            edit((d) => {
              d.facesInFrames = v;
            })
          }
        />
      </Field>
    </Section>
  );
}

export function LookTab() {
  const look = usePack((s) => s.data.look);
  const accent = usePack((s) => s.data.accent);
  const font = usePack((s) => s.data.font);
  const motion = usePack((s) => s.data.motion);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={S.look.style} persistKey="stream-pack:look" summary={S.look.names[look]}>
        <LookPicker />
      </Section>
      <Section title={S.look.color} persistKey="stream-pack:color">
        <GestureScope gesture={gesture}>
          <Field label={S.look.accent}>
            <div className="flex flex-wrap items-center gap-2">
              <ColorField
                value={accent || LOOKS[look].main}
                onChange={(v) =>
                  edit((d) => {
                    d.accent = v.slice(0, 7).toLowerCase();
                  })
                }
              />
              <Button
                size="sm"
                icon={<RotateCcw />}
                disabled={!accent}
                onClick={() =>
                  edit((d) => {
                    d.accent = '';
                  })
                }
              >
                {S.look.accentReset}
              </Button>
            </div>
          </Field>
        </GestureScope>
        <Field label={S.look.font} hint={S.look.fontHint}>
          <FontPicker
            mode="css"
            value={font}
            onChange={(v) =>
              edit((d) => {
                d.font = v;
              })
            }
            showWeight={!!font.family}
            previewText={S.scenes.opening}
            inherit={{ label: S.look.fontInherit, description: S.look.fontInheritHint }}
            localFontNote={S.look.fontLocal}
          />
        </Field>
        <Field label={S.look.motion} layout="inline" hint={S.look.motionHint}>
          <Toggle
            checked={motion}
            onCheckedChange={(v) =>
              edit((d) => {
                d.motion = v;
              })
            }
          />
        </Field>
      </Section>
      <PhotoSection />
    </div>
  );
}
