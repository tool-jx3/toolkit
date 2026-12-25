/**
 * 「版面」分頁（規格 F10～F32）：骨架、人數、配色、背景與前景、時間帶。
 */
import { ImagePlus, Trash2 } from 'lucide-react';
import { contrastRatio } from '@/core/color';
import { formatBytes, pickFiles } from '@/core/files';
import {
  Button,
  ColorField,
  cn,
  Field,
  FieldRow,
  GestureScope,
  NumberInput,
  Section,
  Segmented,
  Toggle,
  useToast,
} from '@/ui';
import { MyPicsButton } from '@/ui/MyPicsButton';
import {
  applyHarmony,
  resetPalette,
  setField,
  setPlayers,
  setSkeleton,
  setStandbyOn,
  setTheme,
} from './actions';
import { clearPhoto, setPhoto } from './imageActions';
import { IMAGE_ACCEPT } from './images';
import {
  type BandChoice,
  HARMONY_IDS,
  PLAYER_MODE_IDS,
  SKELETON_IDS,
  THEME_IDS,
  TIME_BANDS,
} from './model';
import { ScenesSection } from './ScenesSection';
import { hasVariant, skeletonField } from './skeletons';
import { edit, gesture, useDoc } from './store';
import { S } from './strings';
import { activePalette, THEME_PALETTES } from './themes';

function SkeletonSection() {
  const skeleton = useDoc((s) => s.data.skeleton);
  const variant = useDoc((s) => s.data.variant);
  const variants = S.skeleton.variants[skeleton];
  return (
    <Section title={S.skeleton.title} persistKey="room-layout:skeleton">
      <div
        role="radiogroup"
        aria-label={S.skeleton.title}
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {SKELETON_IDS.map((id) => {
          const [w, h] = skeletonField(id, 'main');
          const on = id === skeleton;
          return (
            // biome-ignore lint/a11y/useSemanticElements: 卡片式的單選
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              data-skeleton={id}
              onClick={() => {
                if (!on) setSkeleton(id, 'main');
              }}
              className={cn(
                'flex min-w-0 flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left focus-visible:focus-ring',
                on ? 'border-accent bg-accent-soft' : 'border-border bg-surface hover:bg-surface-3',
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold text-fg">{S.skeleton.names[id]}</span>
                <span className="font-mono text-xs text-muted">
                  {w}×{h}
                </span>
              </span>
              <span className="text-xs text-muted">{S.skeleton.desc[id]}</span>
            </button>
          );
        })}
      </div>
      {variants && hasVariant(skeleton) ? (
        <Field label={S.skeleton.variant}>
          <Segmented
            fullWidth
            size="sm"
            value={variant}
            onValueChange={(v) => setSkeleton(skeleton, v)}
            options={[
              { value: 'main', label: variants.main },
              { value: 'alt', label: variants.alt },
            ]}
          />
        </Field>
      ) : null}
      <p className="text-xs text-muted">{S.skeleton.keep}</p>
    </Section>
  );
}

function PlayersSection() {
  const players = useDoc((s) => s.data.players);
  const standby = useDoc((s) => s.data.standby);
  return (
    <Section title={S.players.title} persistKey="room-layout:players">
      <Field label={S.players.title} hint={S.players.hints[players]}>
        <Segmented
          fullWidth
          columns={4}
          size="sm"
          value={players}
          onValueChange={setPlayers}
          options={PLAYER_MODE_IDS.map((m) => ({ value: m, label: S.players.names[m] }))}
        />
      </Field>
      <Field
        label={S.players.standby}
        layout="inline"
        hint={S.players.standbyHint}
        hidden={players !== 'four'}
      >
        <Toggle checked={standby} onCheckedChange={setStandbyOn} />
      </Field>
    </Section>
  );
}

function ThemeSection() {
  const theme = useDoc((s) => s.data.theme);
  const accent = useDoc((s) => s.data.accent);
  const palette = useDoc((s) => s.data.palette);
  const harmonies = useDoc((s) => s.data.harmonies);
  const hasFg = useDoc((s) => !!s.data.room.fgPhoto);
  const toast = useToast();
  const active = activePalette({ theme, palette, accent });
  return (
    <Section title={S.theme.title} persistKey="room-layout:theme">
      <div
        role="radiogroup"
        aria-label={S.theme.title}
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {THEME_IDS.map((id) => {
          const t = THEME_PALETTES[id];
          const on = id === theme && !palette;
          return (
            // biome-ignore lint/a11y/useSemanticElements: 色票卡片的單選
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              data-theme-id={id}
              title={S.theme.desc[id]}
              onClick={() => setTheme(id)}
              className={cn(
                'flex min-w-0 flex-col overflow-hidden rounded-md border text-left focus-visible:focus-ring',
                on
                  ? 'border-accent ring-1 ring-[var(--accent)]'
                  : 'border-border hover:border-border-strong',
              )}
            >
              <span className="flex h-7" aria-hidden>
                <span className="flex-[3]" style={{ background: t.panel }} />
                <span className="flex-1" style={{ background: t.text }} />
                <span className="flex-1" style={{ background: t.accent }} />
              </span>
              <span className="truncate px-2 py-1 text-xs text-fg">{S.theme.names[id]}</span>
            </button>
          );
        })}
      </div>
      <Field label={S.theme.accent} hint={S.theme.accentHint}>
        <GestureScope gesture={gesture}>
          <ColorField
            value={accent}
            onChange={(v) =>
              edit((d) => {
                d.accent = v;
              })
            }
          />
        </GestureScope>
      </Field>
      <Field label={S.theme.auto} hint={hasFg ? S.theme.autoHint : S.theme.autoEmpty}>
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-2">
            {HARMONY_IDS.map((id) => {
              const h = harmonies.find((x) => x.id === id);
              const on = !!h && !!palette && JSON.stringify(palette) === JSON.stringify(h.palette);
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!h}
                  aria-pressed={on}
                  data-harmony={id}
                  onClick={() => {
                    if (applyHarmony(id))
                      toast({
                        title: S.theme.applied(S.theme.harmonies[id]),
                        tone: 'success',
                        replace: true,
                      });
                  }}
                  className={cn(
                    'flex min-w-0 flex-col overflow-hidden rounded-md border text-left focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-50',
                    on
                      ? 'border-accent ring-1 ring-[var(--accent)]'
                      : 'border-border hover:border-border-strong',
                  )}
                >
                  <span className="flex h-6" aria-hidden>
                    <span
                      className="flex-[3]"
                      style={{ background: h?.palette.panel ?? 'var(--surface-2)' }}
                    />
                    <span
                      className="flex-1"
                      style={{ background: h?.palette.text ?? 'var(--surface-3)' }}
                    />
                    <span
                      className="flex-1"
                      style={{ background: h?.palette.accent ?? 'var(--surface-3)' }}
                    />
                  </span>
                  <span className="truncate px-2 py-1 text-xs text-fg">
                    {S.theme.harmonies[id]}
                  </span>
                </button>
              );
            })}
          </div>
          {palette ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>{S.theme.usingAuto}</span>
              <span data-testid="palette-contrast">
                {S.theme.contrast(
                  contrastRatio(active.text, active.panel),
                  contrastRatio(active.accent, active.panel),
                )}
              </span>
              <Button size="sm" variant="ghost" onClick={resetPalette}>
                {S.theme.reset}
              </Button>
            </div>
          ) : null}
        </div>
      </Field>
    </Section>
  );
}

function PhotoField({ which }: { which: 'bg' | 'fg' }) {
  const ref = useDoc((s) => (which === 'bg' ? s.data.room.bgPhoto : s.data.room.fgPhoto));
  const toast = useToast();
  /** picked：從「我的圖」選的 */
  const choose = async (picked?: File) => {
    const file = picked ?? (await pickFiles({ accept: IMAGE_ACCEPT }))[0];
    if (!file) return;
    try {
      const r = await setPhoto(which, file);
      toast({
        title: S.toast.photoSet,
        description:
          [
            r.compressed ? S.room.compressed(r.from, r.to) : null,
            r.harmonies ? S.toast.harmonyReady : null,
            r.persisted ? null : S.project.notSaved,
          ]
            .filter(Boolean)
            .join('\n') || undefined,
        tone: r.persisted ? 'success' : 'warning',
      });
    } catch {
      toast({ title: S.toast.imagesFailed(file.name), tone: 'danger' });
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" icon={<ImagePlus />} onClick={() => void choose()}>
        {ref ? S.room.replace : S.room.choose}
      </Button>
      <MyPicsButton accept={IMAGE_ACCEPT} onFile={(f) => void choose(f)} />
      {ref ? (
        <>
          <span className="min-w-0 truncate text-xs text-muted" data-testid={`${which}-photo-info`}>
            {ref.name}・{S.room.photoInfo(ref.width, ref.height, formatBytes(ref.bytes))}
          </span>
          <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => clearPhoto(which)}>
            {S.room.clear}
          </Button>
        </>
      ) : (
        <span className="text-xs text-muted">{S.room.none}</span>
      )}
    </div>
  );
}

function RoomSection() {
  const room = useDoc((s) => s.data.room);
  return (
    <Section title={S.room.title} persistKey="room-layout:room">
      <Field
        label={S.room.fgPhoto}
        hint={`${S.room.photoHint}${room.fgPhoto ? '' : S.room.fgPlaceholder}`}
      >
        <PhotoField which="fg" />
      </Field>
      <FieldRow columns={2}>
        <Field label={S.room.fieldWidth}>
          <NumberInput
            value={room.fieldWidth}
            min={1}
            max={120}
            step={1}
            unit="格"
            onChange={(v) => setField(v, room.fieldHeight)}
          />
        </Field>
        <Field label={S.room.fieldHeight}>
          <NumberInput
            value={room.fieldHeight}
            min={1}
            max={120}
            step={1}
            unit="格"
            onChange={(v) => setField(room.fieldWidth, v)}
          />
        </Field>
      </FieldRow>
      <p className="text-xs text-muted">
        {S.room.fieldHint(room.fieldWidth, room.fieldHeight)}
        {room.fieldWidth % 2 || room.fieldHeight % 2 ? ` ${S.room.oddNote}` : ''}
      </p>
      <Field label={S.room.bgMode}>
        <Segmented
          size="sm"
          value={room.bgMode}
          onValueChange={(v) =>
            edit((d) => {
              d.room.bgMode = v;
            })
          }
          options={[
            { value: 'solid', label: S.room.solid },
            { value: 'photo', label: S.room.photo },
          ]}
        />
      </Field>
      <Field label={S.room.bgColor} hidden={room.bgMode !== 'solid' && !!room.bgPhoto}>
        <GestureScope gesture={gesture}>
          <ColorField
            value={room.bgColor}
            onChange={(v) =>
              edit((d) => {
                d.room.bgColor = v;
              })
            }
          />
        </GestureScope>
      </Field>
      <Field label={S.room.bgPhoto} hidden={room.bgMode !== 'photo'} hint={S.room.photoHint}>
        <PhotoField which="bg" />
      </Field>
    </Section>
  );
}

function BandSection() {
  const band = useDoc((s) => s.data.scenePack.preview);
  return (
    <Section title={S.band.title} persistKey="room-layout:band">
      <Field label={S.band.title} hint={S.band.hint}>
        <Segmented<BandChoice>
          fullWidth
          columns={3}
          size="sm"
          value={band}
          onValueChange={(v) =>
            edit((d) => {
              d.scenePack.preview = v;
            })
          }
          options={(['none', ...TIME_BANDS] as BandChoice[]).map((b) => ({
            value: b,
            label: S.band.names[b],
          }))}
        />
      </Field>
    </Section>
  );
}

export function LayoutTab() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SkeletonSection />
      <PlayersSection />
      <ThemeSection />
      <RoomSection />
      <BandSection />
      <ScenesSection />
    </div>
  );
}
