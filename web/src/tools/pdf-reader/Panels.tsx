/** 設定欄（PDF、分欄、文字、顯示、使用前請注意）與頁首「說明」的內容 */
import { FolderOpen } from 'lucide-react';
import { pickFiles } from '@/core/files';
import type { ColumnMode } from '@/core/pdf/reading/columns';
import { Button, Field, Notice, Section, Segmented, Slider, Toggle } from '@/ui';
import { openFile } from './actions';
import { PDF_ACCEPT } from './Reader';
import { MODES, RANGES, type Settings, useSettings } from './store';
import { S } from './strings';
import type { Reading } from './useReading';

const patch = (p: Partial<Settings>) => useSettings.getState().patch(p);

async function openAnother() {
  const [file] = await pickFiles({ accept: PDF_ACCEPT });
  if (file) await openFile(file);
}

function FileSection({ reading }: { reading: Reading | null }) {
  if (!reading) {
    return (
      <Section title={S.sectionFile} fixed>
        <p className="m-0 text-sm text-muted">{S.noFile}</p>
      </Section>
    );
  }
  const { book, layouts } = reading;
  const pages = book.sheets.length;
  const vertical = layouts.filter((l) => l.mostlyVertical).length;
  const empty = book.sheets.every((s) => !s.runs.length);
  return (
    <Section title={S.sectionFile} fixed>
      <p className="m-0 text-sm font-medium wrap-anywhere" data-testid="file-name">
        {book.name}
      </p>
      <p className="m-0 text-xs text-muted" data-testid="file-info">
        {S.fileInfo(pages, layouts.filter((l) => l.split !== null).length)}
      </p>
      {empty ? <Notice tone="warning">{S.noText}</Notice> : null}
      {vertical > pages / 2 ? <Notice tone="warning">{S.mostlyVertical}</Notice> : null}
      <Button size="sm" icon={<FolderOpen />} onClick={() => void openAnother()}>
        {S.openAnother}
      </Button>
    </Section>
  );
}

export function SettingsPanel({ reading }: { reading: Reading | null }) {
  const s = useSettings((st) => st.data);
  return (
    <>
      <FileSection reading={reading} />
      <Section title={S.sectionColumns} fixed>
        <Field label={S.mode} hint={S.modeHints[s.mode]}>
          <Segmented<ColumnMode>
            value={s.mode}
            onValueChange={(mode) => patch({ mode })}
            fullWidth
            size="sm"
            options={MODES.map((v) => ({ value: v, label: S.modes[v] }))}
          />
        </Field>
        <Field label={S.split} hidden={s.mode !== 'two'}>
          <Slider
            value={s.split}
            onChange={(split) => patch({ split })}
            {...RANGES.split}
            unit="%"
          />
        </Field>
      </Section>
      <Section title={S.sectionHeads} fixed>
        <Field label={S.dropHeads} layout="inline" hint={S.dropHeadsHint}>
          <Toggle checked={s.dropHeads} onCheckedChange={(dropHeads) => patch({ dropHeads })} />
        </Field>
        <Field label={S.top}>
          <Slider value={s.top} onChange={(top) => patch({ top })} {...RANGES.margin} unit="%" />
        </Field>
        <Field label={S.bottom} hint={S.marginHint}>
          <Slider
            value={s.bottom}
            onChange={(bottom) => patch({ bottom })}
            {...RANGES.margin}
            unit="%"
          />
        </Field>
      </Section>
      <Section title={S.sectionText} fixed>
        <Field label={S.joinLines} layout="inline">
          <Toggle checked={s.joinLines} onCheckedChange={(joinLines) => patch({ joinLines })} />
        </Field>
        <Field label={S.dropRuby} layout="inline" hint={S.dropRubyHint}>
          <Toggle checked={s.dropRuby} onCheckedChange={(dropRuby) => patch({ dropRuby })} />
        </Field>
        <Field label={S.pageMarks} layout="inline">
          <Toggle checked={s.pageMarks} onCheckedChange={(pageMarks) => patch({ pageMarks })} />
        </Field>
      </Section>
      <Section title={S.sectionDisplay} fixed>
        <Field label={S.pageWidth} hint={S.pageWidthHint}>
          <Slider
            value={s.pageWidth}
            onChange={(pageWidth) => patch({ pageWidth })}
            {...RANGES.pageWidth}
            unit="%"
          />
        </Field>
        <Field label={S.fontSize}>
          <Slider
            value={s.fontSize}
            onChange={(fontSize) => patch({ fontSize })}
            {...RANGES.fontSize}
            unit="px"
          />
        </Field>
      </Section>
      <Section title={S.sectionRules} fixed>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-muted">
          {S.rules.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Section>
    </>
  );
}

export function Usage() {
  return (
    <>
      <p>{S.usageIntro}</p>
      <ol className="mt-2">
        {S.usageSteps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <p className="mt-2 font-semibold">{S.usageNotesTitle}</p>
      <ul>
        {S.usageNotes.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </>
  );
}
