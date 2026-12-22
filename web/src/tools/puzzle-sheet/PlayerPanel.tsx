/** 設定欄的「玩家與 GM」：解開後的文字、在新視窗試玩、GM 說明 */
import { ClipboardCopy, ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';
import { copyText } from '@/core/files';
import { openHtmlWindow } from '@/core/interactive';
import { canSeal } from '@/core/interactive/seal';
import { Button, Field, Notice, Section, useToast } from '@/ui';
import { playerHtml } from './exporting';
import { TextField } from './fields';
import { gmText } from './gm';
import type { Puzzle } from './make';
import { type Doc, TEXT_MAX } from './model';
import { docNow, edit, useDoc } from './store';
import { S } from './strings';

/** shown＝和畫面上的題目一致的作業（題目重做中時是上一張的設定）；pending＝重做中，先不給複製 */
export function PlayerPanel({
  puzzle,
  doc: shown,
  pending,
}: {
  puzzle: Puzzle | null;
  doc: Doc;
  pending: boolean;
}) {
  const d = useDoc((s) => s.data);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const text = useMemo(() => (puzzle ? gmText(shown, puzzle) : ''), [shown, puzzle]);
  const open = async () => {
    setBusy(true);
    try {
      if (!openHtmlWindow(await playerHtml(docNow())))
        toast({ title: S.player.popup, tone: 'warning' });
    } catch (e) {
      toast({
        title: `${S.player.failed}${e instanceof Error ? e.message : String(e)}`,
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Section title={S.player.htmlTitle} persistKey="puzzle-sheet:html">
        <Field label={S.player.ending} hint={S.player.endingHint}>
          <TextField
            value={d.ending}
            max={TEXT_MAX}
            rows={3}
            placeholder={S.player.endingPlaceholder}
            onChange={(v) =>
              edit((x) => {
                x.ending = v;
              })
            }
            data-testid="ending"
          />
        </Field>
        {d.ending.trim() && !canSeal() ? <Notice tone="warning">{S.player.noCrypto}</Notice> : null}
        <Button
          className="self-start"
          icon={<ExternalLink />}
          loading={busy}
          disabled={!puzzle}
          onClick={() => void open()}
          data-testid="open-html"
        >
          {S.player.open}
        </Button>
      </Section>
      <Section title={S.player.gmTitle} persistKey="puzzle-sheet:gm">
        {text ? (
          <>
            <Button
              size="sm"
              className="self-start"
              icon={<ClipboardCopy />}
              loading={pending}
              data-testid="copy-gm"
              onClick={async () =>
                toast(
                  (await copyText(text))
                    ? { title: S.player.copied, tone: 'success' }
                    : { title: S.player.copyFailed, tone: 'warning' },
                )
              }
            >
              {S.player.copy}
            </Button>
            <pre
              className="m-0 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-surface-2 p-2 text-xs text-fg"
              data-testid="gm-text"
            >
              {text}
            </pre>
          </>
        ) : (
          <p className="m-0 text-sm text-muted">{S.player.empty}</p>
        )}
      </Section>
    </>
  );
}
