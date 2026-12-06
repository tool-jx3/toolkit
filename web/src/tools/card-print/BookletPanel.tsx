/**
 * 小冊子的設定欄：PDF、裝訂（騎馬釘／分台、每台幾張、空白頁放哪裡）、紙張與版面（頁面大小、中縫、爬移）、雙面。
 */
import { FileText, Trash2 } from 'lucide-react';
import { Field, FileDrop, IconButton, Notice, NumberInput, Section, Segmented } from '@/ui';
import { ptToMm } from './geometry';
import { visibleSize } from './impose';
import { CREEP_MAX, GUTTER_MAX, SHEETS_MAX } from './model';
import { MmField, OffsetFields, PaperFields } from './parts';
import { edit, gesture, liveBooklet, setBooklet, useDoc, useRuntime } from './store';
import { S } from './strings';

export function PdfSection({ onFiles }: { onFiles: (files: File[]) => void }) {
  const src = useDoc((s) => s.data.booklet.source);
  const rt = useRuntime();
  const first = rt.pdf?.boxes[0];
  const size = first ? visibleSize(first) : null;
  return (
    <Section title={S.pdfSection} persistKey="card-print:pdf" defaultOpen>
      <div className="flex min-w-0 flex-col gap-2">
        {src ? (
          <div className="flex min-w-0 items-start gap-2" data-testid="pdf-info">
            <FileText className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="m-0 truncate font-medium text-sm" title={src.name}>
                {src.name}
              </p>
              <p className="m-0 text-muted text-xs">
                {size
                  ? S.pdfInfo(src.pages, ptToMm(size.w), ptToMm(size.h))
                  : rt.pdfStatus === 'loading'
                    ? S.pdfLoading
                    : null}
              </p>
            </div>
            <IconButton
              label={S.pdfRemove}
              icon={<Trash2 />}
              variant="ghost"
              size="sm"
              onClick={() =>
                edit((d) => {
                  d.booklet.source = null;
                })
              }
            />
          </div>
        ) : null}
        {rt.pdfError ? <Notice tone="danger">{rt.pdfError}</Notice> : null}
        <FileDrop
          onFiles={onFiles}
          accept=".pdf,application/pdf"
          label={src ? S.pdfReplace : S.pdfDrop}
          hint={S.pdfDropHint}
          buttonLabel={S.pdfDropButton}
          icon={<FileText />}
          paste="document"
          readNow={false}
          compact={!!src}
          aria-label={S.pdfDrop}
        />
      </div>
    </Section>
  );
}

export function BindingSection() {
  const s = useDoc((st) => st.data.booklet.settings);
  return (
    <Section title={S.bindingSection} persistKey="card-print:binding" defaultOpen>
      <Field label={S.binding} hint={S.bindingHint[s.binding]}>
        <Segmented
          value={s.binding}
          onValueChange={(binding) => setBooklet({ binding })}
          options={(['saddle', 'sections'] as const).map((v) => ({
            value: v,
            label: S.bindings[v],
          }))}
        />
      </Field>
      {s.binding === 'sections' ? (
        <Field label={S.sheetsPerSection}>
          <NumberInput
            value={s.sheetsPerSection}
            min={1}
            max={SHEETS_MAX}
            step={1}
            precision={0}
            unit="張"
            onChange={gesture.live((v: number) => setBooklet({ sheetsPerSection: v }))}
            onCommit={gesture.commit}
          />
        </Field>
      ) : null}
      <Field label={S.blanks} hint={S.blanksHint}>
        <Segmented
          value={s.blanks}
          onValueChange={(blanks) => setBooklet({ blanks })}
          options={(['end', 'before-back'] as const).map((v) => ({
            value: v,
            label: S.blankPlaces[v],
          }))}
        />
      </Field>
    </Section>
  );
}

export function BookletPaperSection() {
  const s = useDoc((st) => st.data.booklet.settings);
  return (
    <Section title={S.bookletPaperSection} persistKey="card-print:booklet-paper" defaultOpen>
      <PaperFields
        value={s.paper}
        extra={['match']}
        orientation={false}
        onChange={(patch) =>
          setBooklet({ paper: { ...s.paper, ...patch, orientation: 'landscape' } })
        }
      />
      <Field label={S.scale} hint={S.scaleHint[s.scale]}>
        <Segmented
          value={s.scale}
          onValueChange={(scale) => setBooklet({ scale })}
          options={(['fit', 'actual'] as const).map((v) => ({ value: v, label: S.scales[v] }))}
        />
      </Field>
      <MmField
        label={S.gutter}
        value={s.gutter}
        min={0}
        max={GUTTER_MAX}
        hint={S.gutterHint}
        onChange={(gutter) => liveBooklet({ gutter })}
      />
      <MmField
        label={S.creep}
        value={s.creep}
        min={0}
        max={CREEP_MAX}
        step={0.1}
        hint={S.creepHint}
        onChange={(creep) => liveBooklet({ creep })}
      />
    </Section>
  );
}

export function BookletDuplexSection({ calibration }: { calibration: React.ReactNode }) {
  const s = useDoc((st) => st.data.booklet.settings);
  return (
    <Section title={S.duplexSection} persistKey="card-print:booklet-duplex" defaultOpen>
      <Field label={S.flip} hint={S.flipHint[s.flip]}>
        <Segmented
          value={s.flip}
          onValueChange={(flip) => setBooklet({ flip })}
          options={(['short', 'long'] as const).map((v) => ({ value: v, label: S.flips[v] }))}
        />
      </Field>
      <OffsetFields
        x={s.offsetX}
        y={s.offsetY}
        onChange={(p) => liveBooklet(p)}
        calibration={calibration}
      />
    </Section>
  );
}
