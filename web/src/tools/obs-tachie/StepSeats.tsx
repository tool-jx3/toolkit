/**
 * ③ 的「席位（輪替）」（2026-12-06 跟進原作的「席」；規格 F89～F97）：
 * - 設定欄：席位清單（新增、選取、刪除）、席位的名稱與位置、候選人（加入、排序、換預設集、移除）、說明。
 * - 預覽欄（SeatOutput）：每位候選人可以切換在不在頻道、說不說話的預覽，輸出 CSS（複製、下載）、警告。
 */
import { ArrowDown, ArrowUp, GripVertical, UserPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { usePendingStatus } from '@/core/storage';
import {
  AnchorGrid,
  Button,
  Field,
  IconButton,
  Notice,
  NumberInput,
  Section,
  Select,
  SortableList,
  TextInput,
} from '@/ui';
import { ANCHOR_LABELS } from '@/ui/AnchorGrid';
import { CssExportPanel, type CssExportStatus } from '@/ui/CssExport';
import { ItemListEditor } from '@/ui/ItemListEditor';
import { ObsGuide } from '@/ui/ObsGuide';
import {
  appendSeat,
  dropCandidate,
  dropSeat,
  enlistCandidate,
  gesture,
  reorderCandidate,
  setCandidatePreset,
  setSeat,
} from './actions';
import { CssSizeNote } from './controls';
import {
  axesOf,
  type Combo,
  effectiveSeat,
  memoOf,
  type Seat,
  seatHasUser,
  seatsOf,
  userLabel,
} from './model';
import { PreviewNotes, SeatPreview } from './Preview';
import { imageSaves, useTachie, useView } from './store';
import { S } from './strings';
import { useSeatOutput } from './useCss';

/** 編輯中的席位：沒有選或已刪掉時用第一個 */
export function useEditingSeat(): Seat | null {
  const data = useTachie((s) => s.data);
  const seatId = useView((s) => s.data.seatId);
  return effectiveSeat(data, seatId);
}

const presetName = (name: string) => name.trim() || S.presets.unnamed;

function CandidateRow({ seat, c, index }: { seat: Seat; c: Combo; index: number }) {
  const data = useTachie((s) => s.data);
  const user = data.users.find((u) => u.id === c.userId);
  const who = user ? (memoOf(user) ?? user.id) : c.userId;
  const last = seat.candidates.length - 1;
  return (
    <div className="flex min-w-0 flex-col gap-1.5 p-2">
      <div className="flex min-w-0 items-center gap-1">
        <span
          data-drag-handle
          aria-hidden
          className="flex shrink-0 cursor-grab touch-none items-center text-muted [&_svg]:size-4"
        >
          <GripVertical />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-fg">
          {index + 1}. {who}
        </span>
        <IconButton
          size="sm"
          label={S.seats.moveUp(index + 1)}
          icon={<ArrowUp />}
          disabled={index === 0}
          onClick={() => reorderCandidate(seat.id, index, index - 1)}
        />
        <IconButton
          size="sm"
          label={S.seats.moveDown(index + 1)}
          icon={<ArrowDown />}
          disabled={index === last}
          onClick={() => reorderCandidate(seat.id, index, index + 1)}
        />
        <IconButton
          size="sm"
          label={S.seats.candidateRemove(index + 1)}
          icon={<X />}
          onClick={() => dropCandidate(seat.id, index)}
        />
      </div>
      <Select
        size="sm"
        aria-label={S.seats.candidatePreset(index + 1)}
        value={c.presetId}
        onValueChange={(presetId) => setCandidatePreset(seat.id, index, presetId)}
        options={data.presets.map((p) => ({ value: p.id, label: presetName(p.name) }))}
      />
    </div>
  );
}

function AddCandidate({ seat }: { seat: Seat }) {
  const data = useTachie((s) => s.data);
  const [userId, setUserId] = useState<string | null>(null);
  const [presetId, setPresetId] = useState<string | null>(null);
  /* 還沒選或選的已刪掉時：使用者用第一位還不是候選人的人（都是了就第一位）、預設集用第一個 */
  const user =
    data.users.find((u) => u.id === userId) ??
    data.users.find((u) => !seatHasUser(seat, u.id)) ??
    data.users[0] ??
    null;
  const preset = data.presets.find((p) => p.id === presetId) ?? data.presets[0] ?? null;
  if (!user || !preset)
    return (
      <Notice tone="info" className="text-xs">
        {S.seats.needBoth}
      </Notice>
    );
  const already = seatHasUser(seat, user.id);
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border p-3" data-testid="seat-add">
      <Field label={S.seats.addUser}>
        <Select
          value={user.id}
          onValueChange={setUserId}
          options={data.users.map((u) => ({ value: u.id, label: userLabel(u) }))}
        />
      </Field>
      <Field label={S.seats.addPreset}>
        <Select
          value={preset.id}
          onValueChange={setPresetId}
          options={data.presets.map((p) => ({ value: p.id, label: presetName(p.name) }))}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          icon={<UserPlus />}
          disabled={already}
          onClick={() => {
            enlistCandidate(seat.id, user.id, preset.id);
            setUserId(null);
          }}
        >
          {S.seats.add}
        </Button>
        {already ? <span className="text-xs text-muted">{S.seats.already}</span> : null}
      </div>
    </div>
  );
}

function SeatEditor({ seat }: { seat: Seat }) {
  const { x, y } = axesOf(seat.anchor);
  const num = (key: 'offsetX' | 'offsetY') => ({
    onChange: gesture.live((v: number) => setSeat(seat.id, { [key]: v })),
    onCommit: gesture.commit,
  });
  return (
    <div className="flex flex-col gap-3" data-testid="seat-editor">
      <Section title={S.seats.editing(seat.name.trim() || S.css.seatUnnamed)} fixed>
        <Field label={S.seats.nameLabel} hint={S.seats.nameHint}>
          <TextInput
            value={seat.name}
            placeholder={S.seats.namePlaceholder}
            onFocus={gesture.begin}
            onBlur={gesture.commit}
            onChange={(e) => setSeat(seat.id, { name: e.target.value })}
          />
        </Field>
      </Section>
      <Section title={S.seats.positionTitle} persistKey="obs-tachie:seat-position">
        <Field label={S.position.anchor} hint={S.seats.positionHint}>
          <div className="flex flex-wrap items-center gap-3">
            <AnchorGrid
              value={seat.anchor}
              onValueChange={(anchor) => setSeat(seat.id, { anchor })}
            />
            <span className="text-sm text-fg" data-testid="seat-anchor-now">
              {S.position.anchorNow(ANCHOR_LABELS[seat.anchor])}
            </span>
          </div>
        </Field>
        <Field label={S.position.x[x]}>
          <NumberInput value={seat.offsetX} {...num('offsetX')} unit="px" className="w-36" />
        </Field>
        <Field label={S.position.y[y]}>
          <NumberInput value={seat.offsetY} {...num('offsetY')} unit="px" className="w-36" />
        </Field>
      </Section>
      <Section
        title={S.listTitle(S.seats.candidatesTitle, seat.candidates.length)}
        description={S.seats.candidatesHint}
        fixed
      >
        <SortableList<Combo>
          aria-label={S.seats.candidatesLabel}
          items={seat.candidates}
          getId={(c) => c.userId}
          handleOnly
          onMove={(from, to) => reorderCandidate(seat.id, from, to)}
          onMoveStart={gesture.begin}
          onMoveEnd={gesture.commit}
          empty={S.seats.candidatesEmpty}
          renderItem={(c, st) => <CandidateRow seat={seat} c={c} index={st.index} />}
        />
        <AddCandidate seat={seat} />
      </Section>
    </div>
  );
}

export function StepSeats() {
  const data = useTachie((s) => s.data);
  const seats = seatsOf(data);
  const editing = useEditingSeat();
  return (
    <>
      <p className="m-0 px-1 text-sm text-muted" data-testid="seat-intro">
        {S.seats.intro}
      </p>
      <Section title={S.listTitle(S.seats.listTitle, seats.length)} fixed>
        <ItemListEditor<Seat>
          aria-label={S.seats.listLabel}
          items={seats}
          getId={(s) => s.id}
          getName={(s) => s.name}
          placeholder={S.css.seatUnnamed}
          selectedId={editing?.id ?? null}
          onSelect={(id) => useView.getState().patch({ seatId: id })}
          onAdd={appendSeat}
          addLabel={S.seats.newSeat}
          renderMeta={(s) => S.seats.count(s.candidates.length)}
          onRemove={dropSeat}
          confirmRemove={(s) => ({
            title: S.seats.removeTitle(s.name.trim() || S.css.seatUnnamed),
            description: S.seats.removeDescription(s.candidates.length),
            confirmLabel: S.removeConfirm,
            danger: true,
          })}
          emptyText={S.seats.empty}
        />
      </Section>
      {editing ? (
        <SeatEditor key={editing.id} seat={editing} />
      ) : (
        <p
          className="m-0 rounded-md border border-dashed border-border px-3 py-6 text-center text-sm text-muted"
          data-testid="seat-editor-empty"
        >
          {S.seats.editEmpty}
        </p>
      )}
      <Section title={S.seats.guideTitle} persistKey="obs-tachie:seat-guide">
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm text-fg">
          {S.seats.guide.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <ObsGuide
          urlLabel={S.output.obsUrlLabel}
          size={S.output.obsSize}
          login="none"
          obs={null}
          multipleSources
          localFonts
          disclaimer={S.output.disclaimer}
        />
      </Section>
    </>
  );
}

/** 席位的預覽欄：預覽＋輸出 CSS */
export function SeatOutput() {
  const seat = useEditingSeat();
  const out = useSeatOutput(seat);
  /* 剛套用的裁切還在處理：輸出先停用；等到上限（30 秒）還沒好就解除停用、提示可能不含它（2026-12-09） */
  const saving = usePendingStatus(imageSaves);
  const [status, setStatus] = useState<CssExportStatus | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  if (!seat || !out)
    return (
      <p
        className="m-0 rounded-lg border border-dashed border-border bg-surface px-4 py-10 text-center text-sm text-muted"
        data-testid="seat-output-empty"
      >
        {S.seats.noSeat}
      </p>
    );
  const title = S.seats.outputTitle(seat.name.trim() || S.css.seatUnnamed);
  return (
    <>
      <SeatPreview css={out.previewCss} rows={out.previewRows} testId="seat-preview" />
      <PreviewNotes />
      <section
        aria-label={S.output.cssTitle}
        className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      >
        <h2 className="m-0 text-base font-semibold text-fg" data-testid="seat-output-title">
          {title}
        </h2>
        <p className="m-0 text-xs text-muted">{S.seats.cssNote}</p>
        <CssSizeNote bytes={out.bytes} seat />
        {out.rows.length === 0 ? (
          <Notice tone="info" className="text-xs">
            {S.seats.noCandidates}
          </Notice>
        ) : null}
        {out.rows.map((r) =>
          r.noImage || r.mouthLost || r.alignLost ? (
            <Notice key={r.user.id} tone="warning" className="text-xs">
              <span data-testid="seat-warning">
                {[
                  r.noImage ? S.seats.noImageWarn(r.label) : null,
                  r.mouthLost ? S.seats.mouthLostWarn(r.label) : null,
                  r.alignLost ? S.seats.alignWarn(r.label) : null,
                ]
                  .filter(Boolean)
                  .join(' ')}
              </span>
            </Notice>
          ) : null,
        )}
        {saving === 'stalled' ? (
          <Notice tone="warning" className="text-xs">
            <span data-testid="images-stalled">{S.output.imagesStalled}</span>
          </Notice>
        ) : null}
        <CssExportPanel
          css={out.css}
          fileName={out.fileName.replace(/\.css$/, '')}
          fallbackFileName="streamkit"
          disabledReason={
            out.loading
              ? S.output.imagesLoading
              : saving === 'busy'
                ? S.output.imagesSaving
                : undefined
          }
          defaultViewerOpen
          status={status}
          onCopy={(ok) => {
            if (timer.current) clearTimeout(timer.current);
            if (ok) {
              setStatus({ tone: 'success', text: S.output.copied });
              timer.current = setTimeout(() => setStatus(null), 1500);
            } else setStatus({ tone: 'danger', text: S.output.copyFailed });
          }}
          onSave={(name) => {
            if (timer.current) clearTimeout(timer.current);
            setStatus({ tone: 'success', text: S.output.savedFile(name) });
          }}
        />
      </section>
    </>
  );
}
