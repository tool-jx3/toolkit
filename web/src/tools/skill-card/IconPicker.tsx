/**
 * 選圖示（規格 F33、F52、F70）：內建圖形、上傳、我的圖示、素材包。欄位上顯示目前的圖示，按「選擇…」開對話框。
 */
import { X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { addImageFile } from '@/core/assets';
import { Button, Dialog, Field, IconButton, ImageDrop, Segmented, TextInput, useToast } from '@/ui';
import type { IconRef } from './model';
import { type PackDir, packFilesIn } from './pack';
import { RefIcon, ShapeSvg } from './parts';
import { KEYWORD_SHAPE_IDS } from './shapes';
import { assets, useLibrary } from './store';
import { S } from './strings';

export type IconSource = 'shape' | 'upload' | 'mine' | 'pack';

const GRID_MAX = 240;

function Grid({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一組圖示按鈕
    <div
      role="group"
      aria-label={label}
      className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5"
    >
      {children}
    </div>
  );
}

function Choice({
  label,
  selected,
  onPick,
  children,
}: {
  label: string;
  selected: boolean;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={onPick}
      className={`flex min-w-0 flex-col items-center gap-1 rounded-md border p-1.5 text-xs focus-visible:focus-ring ${
        selected ? 'border-accent bg-accent-soft' : 'border-border bg-surface-2 hover:bg-surface-3'
      }`}
    >
      <span className="flex size-8 items-center justify-center">{children}</span>
      <span className="w-full truncate text-center text-muted">{label}</span>
    </button>
  );
}

export function IconPicker({
  label,
  value,
  onChange,
  color = '#e0d6c2',
  sources,
  packDirs = [],
  hint,
}: {
  label: string;
  value: IconRef;
  onChange: (v: IconRef) => void;
  color?: string;
  sources: readonly IconSource[];
  packDirs?: readonly PackDir[];
  hint?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const chooser = useRef<HTMLButtonElement>(null);
  const [source, setSource] = useState<IconSource>(sources[0]);
  const [query, setQuery] = useState('');
  const lib = useLibrary((l) => l.data);
  const toast = useToast();
  const pick = (v: IconRef) => {
    onChange(v);
    setOpen(false);
  };
  const q = query.trim().toLowerCase();
  const packList = useMemo(
    () => packDirs.flatMap((d) => packFilesIn(lib.pack, d)),
    [lib.pack, packDirs],
  );
  const packShown = packList.filter((f) => !q || f.name.toLowerCase().includes(q));
  const mineShown = lib.mine.filter((m) => !q || m.name.toLowerCase().includes(q));
  const avail = sources.filter((s) => s !== 'pack' || packDirs.length);

  return (
    <Field label={label} hint={hint}>
      <div className="flex min-w-0 items-center gap-2">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2"
          data-testid="icon-current"
        >
          <RefIcon
            value={value}
            color={color}
            size={28}
            fallback={<span className="text-xs text-muted">—</span>}
          />
        </span>
        <Button
          ref={chooser}
          size="sm"
          variant="secondary"
          onClick={() => {
            setQuery('');
            setSource(avail.includes(source) ? source : avail[0]);
            setOpen(true);
          }}
          aria-label={`${label}：${S.icon.choose}`}
        >
          {S.icon.choose}
        </Button>
        {value ? (
          <IconButton
            label={`${label}：${S.icon.none}`}
            icon={<X />}
            size="sm"
            variant="ghost"
            onClick={() => onChange('')}
          />
        ) : null}
      </div>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={`${S.icon.dialogTitle}：${label}`}
        returnFocus={chooser.current}
        size="lg"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<IconSource>
            aria-label={S.icon.dialogTitle}
            value={source}
            onValueChange={(v) => {
              setSource(v);
              setQuery('');
            }}
            options={avail.map((s) => ({ value: s, label: S.icon.sources[s] }))}
            fullWidth
          />
          {source === 'mine' || source === 'pack' ? (
            <TextInput
              type="search"
              aria-label={S.icon.search}
              placeholder={S.icon.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          ) : null}
          {source === 'shape' ? (
            <Grid label={S.icon.sources.shape}>
              {KEYWORD_SHAPE_IDS.map((id) => (
                <Choice
                  key={id}
                  label={S.icon.shapeNames[id] ?? id}
                  selected={value === `shape:${id}`}
                  onPick={() => pick(`shape:${id}`)}
                >
                  <ShapeSvg id={id} color={color} size={28} />
                </Choice>
              ))}
            </Grid>
          ) : null}
          {source === 'upload' ? (
            <ImageDrop
              library="item"
              label={S.icon.uploadDrop}
              hint={S.icon.uploadHint}
              paste="focus"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onFiles={async (files) => {
                const f = files[0];
                if (!f) return;
                try {
                  const r = await addImageFile(assets, f, { maxSide: 1024 });
                  pick(`asset:${r.ref.id}`);
                } catch {
                  toast({ title: S.assets.errors.unknown, description: f.name, tone: 'danger' });
                }
              }}
            />
          ) : null}
          {source === 'mine' ? (
            lib.mine.length ? (
              <Grid label={S.icon.sources.mine}>
                {mineShown.slice(0, GRID_MAX).map((m) => (
                  <Choice
                    key={m.id}
                    label={m.name}
                    selected={value === `mine:${m.id}`}
                    onPick={() => pick(`mine:${m.id}`)}
                  >
                    <RefIcon value={`mine:${m.id}`} size={30} />
                  </Choice>
                ))}
              </Grid>
            ) : (
              <p className="m-0 text-sm text-muted">{S.icon.mineEmpty}</p>
            )
          ) : null}
          {source === 'pack' ? (
            packList.length ? (
              <>
                <Grid label={S.icon.sources.pack}>
                  {packShown.slice(0, GRID_MAX).map((f) => (
                    <Choice
                      key={f.key}
                      label={f.name}
                      selected={value === `pack:${f.key}`}
                      onPick={() => pick(`pack:${f.key}`)}
                    >
                      <RefIcon value={`pack:${f.key}`} size={30} />
                    </Choice>
                  ))}
                </Grid>
                {packShown.length > GRID_MAX ? (
                  <p className="m-0 text-xs text-muted">
                    {S.icon.more(GRID_MAX, packShown.length)}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="m-0 text-sm text-muted">{S.icon.packEmpty}</p>
            )
          ) : null}
        </div>
      </Dialog>
    </Field>
  );
}
