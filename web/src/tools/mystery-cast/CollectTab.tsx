/**
 * 「收集希望」分頁（規格 F30～F34）：填寫說明、產生填寫連結（只有公開的資訊）、貼上回覆碼加進玩家清單。
 */
import { ClipboardCheck, Link2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { shareHashLength, shareTooLong } from '@/core/share';
import { Button, Field, Notice, Section, TextArea } from '@/ui';
import { ShareLinkDialog } from '@/ui/InteractiveHtmlDialog';
import { type ApplyRepliesResult, applyReplies, setFormNote } from './actions';
import { LIMITS, PLAYER_MAX } from './model';
import { DISCORD_MESSAGE_MAX, FORM_MAX_LENGTH, formOf, formUrl, REPLY_MAX_CODES } from './share';
import { gesture, useCast } from './store';
import { S } from './strings';

/** 讀入回覆碼的結果（一則通知＋清單） */
export function mergeMessages(r: ApplyRepliesResult): {
  lines: string[];
  tone: 'success' | 'warning' | 'danger';
} {
  const { parsed, outcome } = r;
  const nameList = (names: string[]) => names.map((n) => n || S.merge.noName);
  const good: string[] = [];
  const bad: string[] = [];
  if (outcome.added.length) good.push(S.merge.added(nameList(outcome.added)));
  if (outcome.updated.length) good.push(S.merge.updated(nameList(outcome.updated)));
  if (outcome.unchanged.length) good.push(S.merge.unchanged(nameList(outcome.unchanged)));
  if (outcome.otherForm) bad.push(S.merge.otherForm(outcome.otherForm));
  if (parsed.broken) bad.push(S.merge.broken(parsed.broken));
  if (outcome.full.length) bad.push(S.merge.full(nameList(outcome.full), PLAYER_MAX));
  if (outcome.droppedRoles) bad.push(S.merge.dropped(outcome.droppedRoles));
  if (parsed.skipped) bad.push(S.merge.skipped(REPLY_MAX_CODES));
  if (!good.length && !bad.length) bad.push(S.merge.nothing);
  const ok = outcome.added.length + outcome.updated.length + outcome.unchanged.length > 0;
  return { lines: [...good, ...bad], tone: !ok ? 'danger' : bad.length ? 'warning' : 'success' };
}

function FormLinkDialog({
  open,
  onOpenChange,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  returnFocus: HTMLElement | null;
}) {
  const d = useCast((s) => s.data);
  const url = useMemo(() => {
    if (!open) return null;
    return formUrl(formOf(d), `${location.origin}${location.pathname}${location.search}`);
  }, [open, d]);
  const hash = url ? new URL(url).hash : '';
  const tooLong = url !== null && shareTooLong(hash, FORM_MAX_LENGTH);
  return (
    <>
      <ShareLinkDialog
        open={open}
        onOpenChange={onOpenChange}
        strings={{
          title: S.share.title,
          lead: S.share.lead,
          note:
            url && !tooLong && url.length > DISCORD_MESSAGE_MAX
              ? `${S.share.note}${S.share.discord(url.length, DISCORD_MESSAGE_MAX)}`
              : S.share.note,
          generating: S.share.generating,
          tooLong: S.share.tooLong,
          link: S.share.link,
          copy: S.share.copy,
          copied: S.share.copied,
          count: S.share.count,
          open: S.share.open,
        }}
        url={url}
        tooLong={tooLong}
        maxLength={FORM_MAX_LENGTH}
        returnFocus={returnFocus}
        data-testid="form-link-dialog"
      />
      {url ? (
        <span hidden data-testid="form-hash-length">
          {shareHashLength(hash)}
        </span>
      ) : null}
    </>
  );
}

export function CollectTab() {
  const formNote = useCast((s) => s.data.formNote);
  const roleCount = useCast((s) => s.data.roles.length);
  const [open, setOpen] = useState(false);
  const [paste, setPaste] = useState('');
  const [report, setReport] = useState<ReturnType<typeof mergeMessages> | null>(null);
  const linkBtn = useRef<HTMLButtonElement>(null);

  const apply = () => {
    const r = applyReplies(paste);
    if (!r.parsed.found) {
      setReport({ lines: [S.collect.none], tone: 'danger' });
      return;
    }
    const msg = mergeMessages(r);
    setReport(msg);
    if (msg.tone !== 'danger') setPaste('');
  };

  return (
    <div className="flex flex-col gap-3">
      <Section title={S.collect.linkSection} fixed>
        <ol className="m-0 flex list-decimal flex-col gap-1 pl-5 text-sm text-fg">
          {S.collect.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <Field label={S.collect.formNote} hint={S.collect.formNoteHint}>
          <TextArea
            rows={2}
            value={formNote}
            maxLength={LIMITS.formNote * 2}
            onFocus={gesture.begin}
            onBlur={gesture.commit}
            onChange={(e) => setFormNote(e.target.value)}
          />
        </Field>
        <div className="flex flex-col gap-1.5">
          <Button
            ref={linkBtn}
            variant="primary"
            icon={<Link2 />}
            onClick={() => setOpen(true)}
            disabled={!roleCount}
            className="self-start"
          >
            {S.collect.make}
          </Button>
          {!roleCount ? <p className="m-0 text-xs text-muted">{S.collect.needRoles}</p> : null}
          <p className="m-0 text-xs text-muted">{S.collect.contains}</p>
          <p className="m-0 text-xs text-muted">{S.collect.changed}</p>
        </div>
        <FormLinkDialog open={open} onOpenChange={setOpen} returnFocus={linkBtn.current} />
      </Section>
      <Section title={S.collect.pasteSection} fixed>
        <Field label={S.collect.pasteLabel} hint={S.collect.pasteHint}>
          <TextArea
            rows={5}
            value={paste}
            placeholder={S.collect.pastePlaceholder}
            onChange={(e) => setPaste(e.target.value)}
            data-testid="reply-paste"
          />
        </Field>
        <Button
          icon={<ClipboardCheck />}
          onClick={apply}
          disabled={!paste.trim()}
          className="self-start"
        >
          {S.collect.apply}
        </Button>
        {report ? (
          <Notice tone={report.tone}>
            <div data-testid="merge-report" className="flex flex-col gap-0.5">
              {report.lines.map((l) => (
                <span key={l} className="[overflow-wrap:anywhere]">
                  {l}
                </span>
              ))}
            </div>
          </Notice>
        ) : null}
      </Section>
    </div>
  );
}
