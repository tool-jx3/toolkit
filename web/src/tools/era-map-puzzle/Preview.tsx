/**
 * 預覽欄：編輯用的預覽、檢算、試玩、匯出（共用匯出面板）、GM 台本。
 */
import { ClipboardCopy, Download, Gamepad2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { copyText, downloadText } from '@/core/files';
import { Button, ExportPanel, type ExportSettings, Notice, Section, useToast } from '@/ui';
import { Board } from './Board';
import { CheckPanel } from './CheckPanel';
import { exportBundle, exportPair } from './exporting';
import { mapAssets } from './images';
import { docImageIds, SHEET_H, SHEET_W } from './model';
import { checkPuzzle, fileCodeOf } from './puzzle';
import { scriptText } from './script';
import { docNow, type ExportFormatId, patchView, useDoc, useView } from './store';
import { S } from './strings';
import { TrialDialog } from './TrialDialog';

function ScriptSection({ blocked }: { blocked: boolean }) {
  const d = useDoc((s) => s.data);
  const toast = useToast();
  const text = useMemo(() => (blocked ? '' : scriptText(d)), [d, blocked]);
  return (
    <Section
      title={S.script.title}
      persistKey="era-map-puzzle:script"
      description={S.script.lead}
      defaultOpen={false}
    >
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<Download />}
          disabled={blocked}
          onClick={() => {
            const cur = docNow();
            const name = S.files.script(fileCodeOf(cur));
            downloadText(scriptText(cur), name);
            toast({ title: S.script.downloaded(name), tone: 'success', replace: true });
          }}
          data-testid="script-download"
        >
          {S.script.download}
        </Button>
        <Button
          icon={<ClipboardCopy />}
          disabled={blocked}
          onClick={async () => {
            const ok = await copyText(scriptText(docNow()));
            toast(
              ok
                ? { title: S.script.copied, tone: 'success' }
                : { title: S.script.copyFailed, tone: 'warning' },
            );
          }}
        >
          {S.script.copy}
        </Button>
      </div>
      {/* 有錯誤時台本對不上答案：不顯示內容，只說明原因（規格 F73） */}
      {blocked ? (
        <p className="m-0 text-xs text-danger" data-testid="script-blocked">
          {S.script.previewBlocked}
        </p>
      ) : (
        <section aria-label={S.script.preview} className="min-w-0">
          <pre
            className="m-0 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-surface-2 p-2 text-xs text-fg"
            data-testid="script-preview"
          >
            {text}
          </pre>
        </section>
      )}
    </Section>
  );
}

function ExportArea({ blocked }: { blocked: boolean }) {
  const d = useDoc((s) => s.data);
  const format = useView((s) => s.data.exportFormat);
  const scale = useView((s) => s.data.exportScale);
  const formats = useMemo(
    () =>
      (
        [
          ['sheets', S.formats.sheets, S.formats.sheetsDesc],
          ['answer', S.formats.answer, S.formats.answerDesc],
          ['bundle', S.formats.bundle, S.formats.bundleDesc],
        ] as const
      ).map(([id, label, description]) => ({
        id,
        label,
        description,
        disabled: blocked,
        disabledReason: blocked ? S.check.blocked : undefined,
      })),
    [blocked],
  );
  const settings: ExportSettings = { format, fps: 10, plays: 0, scale, quantize: false };
  return (
    <ExportPanel
      title={S.exportTitle}
      formats={formats}
      baseSize={{ width: SHEET_W, height: SHEET_H }}
      scaleOptions={[0.5, 1]}
      settings={settings}
      onSettingsChange={(n) =>
        patchView({
          exportFormat: n.format as ExportFormatId,
          exportScale: n.scale === 0.5 ? 0.5 : 1,
        })
      }
      resetKey={d}
      onExport={(s, ctx) => {
        const cur = docNow();
        const k = s.scale === 0.5 ? 0.5 : 1;
        if (s.format === 'bundle') return exportBundle(cur, k, ctx);
        return exportPair(cur, s.format === 'answer', k, ctx);
      }}
    />
  );
}

export function Preview() {
  const d = useDoc((s) => s.data);
  const [trial, setTrial] = useState(false);
  const blocked = useMemo(() => checkPuzzle(d).errors > 0, [d]);
  const ids = useMemo(() => docImageIds(d), [d]);
  const { missing } = useAssetBitmaps(mapAssets, ids);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Board
        toolbarExtra={
          <Button
            size="sm"
            variant="primary"
            icon={<Gamepad2 />}
            className="ml-auto"
            disabled={blocked}
            title={blocked ? S.trial.blocked : undefined}
            onClick={() => setTrial(true)}
            data-testid="trial-open"
          >
            {S.trial.button}
          </Button>
        }
      />
      {missing.length ? <Notice tone="warning">{S.images.missing}</Notice> : null}
      <CheckPanel />
      <ExportArea blocked={blocked} />
      <ScriptSection blocked={blocked} />
      <TrialDialog open={trial} onOpenChange={setTrial} doc={d} />
    </div>
  );
}
