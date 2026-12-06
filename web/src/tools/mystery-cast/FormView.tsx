/**
 * 填寫頁（規格 F35～F38）：玩家打開填寫連結（#f=…）看到的畫面。名字、排希望、給 GM 的話 → 回覆（看得懂的內容＋回覆碼）。
 * 填的內容只存在這個瀏覽器（依填寫連結的識別碼），不會傳到任何地方；也不會改到這個瀏覽器裡 GM 自己的配役。
 */
import { ArrowLeft, Eraser } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { Button, Field, Notice, TextArea, TextInput, TextOutputPanel, useConfirm } from '@/ui';
import { LIMITS, multiLine, normalizePrefs, oneLine, randomId } from './model';
import { RankEditor } from './RankEditor';
import type { FormData } from './share';
import { DRAFT_MAX, type FormDraft, useDrafts } from './store';
import { S } from './strings';
import { replyText } from './text';

/** 存在瀏覽器的草稿也是任何人都能改的輸入：用的時候整理 */
function cleanDraft(d: FormDraft | undefined, roleIds: Set<string>): Omit<FormDraft, 'at'> {
  const { prefs, ng } = normalizePrefs(d?.prefs, d?.ng, roleIds);
  return {
    name: oneLine(d?.name, LIMITS.playerName),
    prefs,
    ng,
    message: multiLine(d?.message, LIMITS.message, LIMITS.messageLines),
    replyId: typeof d?.replyId === 'string' && /^[a-z0-9]{4,16}$/.test(d.replyId) ? d.replyId : '',
  };
}

export function FormView({ form, onExit }: { form: FormData; onExit: () => void }) {
  const confirm = useConfirm();
  const stored = useDrafts((s) => s.data.drafts[form.formId]);
  const patchDrafts = useDrafts((s) => s.patch);
  const roleIds = useMemo(() => new Set(form.roles.map((r) => r.id)), [form]);
  const draft = cleanDraft(stored, roleIds);
  const freshId = useRef(randomId(8));
  const replyId = draft.replyId || freshId.current;

  const save = (patch: Partial<Omit<FormDraft, 'at' | 'replyId'>>) => {
    const all = { ...useDrafts.getState().data.drafts };
    all[form.formId] = { ...draft, ...patch, replyId, at: Date.now() };
    /* 只留最近的 DRAFT_MAX 份 */
    const keep = Object.entries(all)
      .sort((a, b) => (b[1]?.at ?? 0) - (a[1]?.at ?? 0))
      .slice(0, DRAFT_MAX);
    patchDrafts({ drafts: Object.fromEntries(keep) });
  };
  const clear = async () => {
    if (
      !(await confirm({
        title: S.form.clearTitle,
        description: S.form.clearDesc,
        confirmLabel: S.form.clear,
        danger: true,
      }))
    )
      return;
    const all = { ...useDrafts.getState().data.drafts };
    delete all[form.formId];
    patchDrafts({ drafts: all });
  };

  const name = draft.name.trim();
  const text = name
    ? replyText(form, {
        formId: form.formId,
        replyId,
        name,
        prefs: draft.prefs,
        ng: draft.ng,
        message: draft.message.trim(),
      })
    : '';
  const title = form.title.trim() || S.form.titleFallback;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4" data-testid="form-view">
      <Notice tone="info">
        <span>
          <strong className="mr-1.5">{S.form.badge}</strong>
          {S.form.lead}
        </span>
      </Notice>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="m-0 min-w-0 text-xl font-bold text-fg [overflow-wrap:anywhere]">{title}</h2>
        <span className="text-sm text-muted">{S.form.roleCount(form.roles.length)}</span>
      </div>
      {form.note.trim() ? (
        <section
          aria-label={S.form.gmNote}
          className="rounded-md border-l-4 border-accent bg-surface-2 px-3 py-2 text-sm text-fg whitespace-pre-line [overflow-wrap:anywhere]"
        >
          <span className="mb-0.5 block text-xs font-semibold text-muted">{S.form.gmNote}</span>
          {form.note}
        </section>
      ) : null}
      <Field label={S.form.name} hint={S.form.nameHint}>
        <TextInput
          value={draft.name}
          maxLength={LIMITS.playerName * 2}
          autoComplete="nickname"
          onChange={(e) => save({ name: oneLine(e.target.value, LIMITS.playerName) })}
          className="max-w-sm"
        />
      </Field>
      <RankEditor
        who={S.form.you}
        roles={form.roles}
        prefs={draft.prefs}
        ng={draft.ng}
        onChange={(prefs, ng) => save({ prefs, ng })}
        className="rounded-lg border border-border bg-surface p-3"
      />
      <Field label={S.form.message}>
        <TextArea
          rows={2}
          value={draft.message}
          placeholder={S.form.messagePlaceholder}
          maxLength={LIMITS.message * 2}
          onChange={(e) =>
            save({ message: multiLine(e.target.value, LIMITS.message, LIMITS.messageLines) })
          }
        />
      </Field>
      <section aria-label={S.form.reply} className="flex flex-col gap-2" data-testid="form-reply">
        {name ? (
          <>
            <p className="m-0 text-sm text-fg">{S.form.replyHint}</p>
            <TextOutputPanel
              text={text}
              title={S.form.reply}
              copyLabel={S.form.copy}
              count={(t) => S.output.chars(Array.from(t).length)}
              messages={{ copied: S.form.copied }}
            />
          </>
        ) : (
          <Notice tone="warning">{S.form.replyNeedName}</Notice>
        )}
      </section>
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <p className="m-0 mr-auto text-xs text-muted">{S.form.draftNote}</p>
        <Button size="sm" variant="ghost" icon={<Eraser />} onClick={() => void clear()}>
          {S.form.clear}
        </Button>
        <Button size="sm" variant="ghost" icon={<ArrowLeft />} onClick={onExit}>
          {S.form.exit}
        </Button>
      </div>
    </div>
  );
}
